'use strict';
// Il filtro di sicurezza: niente di eseguibile dalle note, e la libreria della pagina è quella provata qui.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { env } = require('./helpers/env');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f));
const w = env();

const nested = (tag, n, inner) => `<${tag}>`.repeat(n) + inner + `</${tag}>`.repeat(n);
const BAD = '<img src=x onerror=alert(1)>';
const HOSTILE = [
  '<script>alert(1)</script>',
  BAD,
  '<svg onload=alert(1)><script>alert(1)</script><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>',
  '<svg><style><img src=x onerror=alert(1)></style></svg>',
  '<svg><foreignObject><iframe src="javascript:alert(1)"></iframe></foreignObject></svg>',
  '<svg><use href="data:image/svg+xml;base64,PHN2Zz4="></use><animate attributeName="href" values="javascript:alert(1)"/></svg>',
  '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">',
  '<form><math><mtext></form><form><mglyph><svg><mtext><textarea><path id="</textarea><img onerror=alert(1) src=1>">',
  '<iframe srcdoc="<script>alert(1)</script>"></iframe><object data="x"></object><embed src="x">',
  '<a href="jav&#x09;ascript:alert(1)">x</a> <a href=" javascript:alert(1)">y</a> <a href="vbscript:x">z</a>',
  '[x](javascript:alert(1)) ![x](javascript:alert(1)) <javascript:alert(1)>',
  '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
  '<template><img src=x onerror=alert(1)></template><xmp><p title="</xmp><img src=x onerror=alert(1)>">',
  '<select><template><style><!--</style><a rel="--></style></template></select><img src=x onerror=alert(1)>">',
  '<base href="https://evil.test/"><meta http-equiv="refresh" content="0;url=javascript:alert(1)"><link rel=stylesheet href=x>',
  nested('div', 600, `<svg><style><!--</style>${BAD}-->`),
  nested('b', 260, `<table><caption><svg><title><style>${BAD}</style></title></svg></caption></table>`)
];

test('dai testi ostili non esce niente di eseguibile, nemmeno rileggendo il risultato', () => {
  for (const md of HOSTILE) {
    let html = w.MiniPadPreview.renderToHTML(md);
    for (let pass = 0; pass < 3; pass++) { // il browser può interpretare diversamente la seconda volta
      const box = new w.DOMParser().parseFromString(html, 'text/html').body;
      const name = md.slice(0, 90);
      assert.equal(box.querySelectorAll('script, iframe, object, embed, base, meta, link, foreignObject').length, 0, name);
      const all = [...box.querySelectorAll('*')];
      for (const el of all) { // cresce anche con il contenuto dei <template>
        if (el.content) all.push(...el.content.querySelectorAll('*'));
        assert.doesNotMatch(el.localName, /^(?:script|iframe|object|embed)$/, name);
        for (const a of el.attributes) {
          assert.doesNotMatch(a.name, /^on|^srcdoc$/i, name);
          assert.doesNotMatch(a.value.replace(/[\s\u0000-\u001f]/g, ''), /^(?:javascript|vbscript):/i, name);
        }
      }
      html = box.innerHTML;
    }
  }
});

test('ciò che serve alle note resta', () => {
  const box = w.document.createElement('div');
  box.innerHTML = w.MiniPadPreview.renderToHTML('<u>a</u> <span style="color:#ff0000">r</span> <span style="background-color:#ffff00">g</span> ' +
    '![f](data:image/png;base64,AAAA) [l](https://a.it) <sup>1</sup>\n\n<div style="text-align:center">c</div>\n\n<div class="page-break"></div>\n\n- [x] fatto');
  for (const s of ['u', 'span[style*="color:"]', 'span[style*="background-color"]', 'img[src^="data:image/png"]', 'a[href="https://a.it"]', 'sup', 'div[style*="center"]', '.page-break', 'input[checked]']) {
    assert.ok(box.querySelector(s), s);
  }
});

test('la pagina usa la stessa versione di DOMPurify, con l\'impronta giusta, anche offline', () => {
  const version = JSON.parse(read('node_modules/dompurify/package.json')).version;
  const url = `https://cdn.jsdelivr.net/npm/dompurify@${version}/dist/purify.min.js`;
  const hash = 'sha384-' + crypto.createHash('sha384').update(read('node_modules/dompurify/dist/purify.min.js')).digest('base64');
  assert.ok(read('index.html').toString().includes(`src="${url}" integrity="${hash}"`));
  assert.ok(read('sw.js').toString().includes(`'${url}'`));
  assert.equal(w.DOMPurify.version, version);
});

test('Mermaid: stessa versione e stessa impronta nella pagina, offline e nelle pagine esportate', () => {
  const index = read('index.html').toString();
  const [tag, url] = index.match(/src="(https:[^"]*\/mermaid@[\d.]+\/[^"]*)" integrity="sha384-[^"]+" crossorigin="anonymous"/);
  assert.ok(read('js/export.js').toString().includes(tag));
  assert.ok(read('sw.js').toString().includes(`'${url}'`));
  const all = ['index.html', 'sw.js', 'js/export.js'].map((f) => read(f).toString()).join('');
  assert.equal(new Set(all.match(/mermaid@[\d.]+/g)).size, 1);
});
