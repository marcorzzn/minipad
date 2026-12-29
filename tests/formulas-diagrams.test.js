'use strict';
// Formule complete nell'anteprima senza allentare il filtro di sicurezza, copia in LaTeX, diagrammi in stampa.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { env } = require('./helpers/env');

const w = env();
const P = w.MiniPadPreview;
const dom = (md, opts) => { const d = w.document.createElement('div'); d.innerHTML = P.renderToHTML(md, opts); return d; };

test('ogni formula ha la versione per i lettori di schermo e il sorgente LaTeX', () => {
  const box = dom('Se $x^2 < 3$ allora\n\n$$\n\\int_0^1 f\n$$\n\n| a |\n|---|\n| $y_1$ |');
  const tex = [...box.querySelectorAll('.katex-mathml math annotation')].map((a) => a.textContent);
  assert.equal(tex.join('|'), 'x^2 < 3|\\int_0^1 f|y_1');
  assert.equal(box.querySelectorAll('.katex').length, 3);
  assert.ok(box.querySelector('math msup'));
});

test('niente di eseguibile passa dal testo della nota, nemmeno vicino alle formule', () => {
  const hostile = [
    '<span class="katex-mathml"><math><mtext><img src=x onerror=alert(1)></mtext></math></span> $x$',
    '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">',
    '<math><annotation-xml encoding="text/html"><script>alert(1)</script></annotation-xml></math> $a$',
    '$\\text{<img src=x onerror=alert(1)>}$',
    '$\\text{"><img src=x onerror=alert(1)>}$',
    '$\\href{javascript:alert(1)}{x}$',
    '![$x$" onerror="alert(1)](a.png)',
    '![$\\text{" onerror="alert(1)}$](a.png "$y$")',
    '<img title="$z$" src=x onerror=alert(1)>',
    '[$x$](javascript:alert(1))'
  ];
  for (const md of hostile) {
    for (const opts of [{}, { anchors: true }]) {
      const box = dom(md, opts);
      assert.equal(box.querySelectorAll('script, iframe, object, embed, annotation-xml').length, 0, md);
      for (const el of box.querySelectorAll('*')) {
        for (const a of el.attributes) {
          assert.doesNotMatch(a.name, /^on/i, md);
          assert.doesNotMatch(a.value, /^\s*javascript:/i, md);
        }
      }
    }
  }
});

test('nessun segnaposto resta nel testo', () => {
  const md = '# Titolo $x$\n\n$a$ `$b$` <b>$c$</b> ![$d$](a.png) [$e$](https://a.it) $\\frac{$';
  assert.doesNotMatch(P.renderToHTML(md), /mpmath/);
  assert.equal(dom('# Titolo $x$').querySelectorAll('annotation').length, 1);
});

function copyFrom(box, from, to) {
  w.document.body.appendChild(box);
  const range = w.document.createRange();
  range.setStart(...from); range.setEnd(...to);
  const sel = w.getSelection();
  sel.removeAllRanges(); sel.addRange(range);
  const data = {};
  let stopped = false;
  P.copyWithTex({ target: box, clipboardData: { setData: (k, v) => { data[k] = v; } }, preventDefault() { stopped = true; } });
  box.remove();
  return { data, stopped };
}

test('copiando dall\'anteprima le formule diventano LaTeX, e tornano uguali in minipad', () => {
  const box = dom('Se $x^2$ vale\n\n$$\n\\frac{a}{b}\n$$\n\nfine');
  const { data, stopped } = copyFrom(box, [box, 0], [box, box.childNodes.length]);
  assert.ok(stopped);
  assert.match(data['text/plain'], /Se \$x\^2\$ vale\s+\$\$\\frac\{a\}\{b\}\$\$\s+fine/);
  const md = w.MiniPadSmartPaste.clipboardToMarkdown(data['text/html'], data['text/plain']).markdown;
  assert.match(md, /Se \$x\^2\$ vale\s+\$\$\s*\\frac\{a\}\{b\}\s*\$\$\s+fine/);
});

test('selezionando solo un pezzo di formula si copia la formula intera; senza formule la copia resta normale', () => {
  const box = dom('Se $x^2$ vale');
  const inner = box.querySelector('.katex-html .mathnormal').firstChild;
  assert.equal(copyFrom(box, [inner, 0], [inner, 1]).data['text/plain'], '$x^2$');
  const plain = dom('solo testo');
  assert.equal(copyFrom(plain, [plain, 0], [plain, 1]).stopped, false);
});

test('mermaid usa sempre le regole di sicurezza strette', () => {
  const dir = path.join(__dirname, '../js');
  const code = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const levels = [...code.matchAll(/securityLevel: '(\w+)'/g)].map((m) => m[1]);
  assert.ok(levels.length >= 4);
  assert.deepEqual([...new Set(levels)], ['strict']);
});

test('in stampa un diagramma piccolo non viene ingrandito', () => {
  // Mermaid scrive la larghezza giusta sull'elemento: un "max-width ... !important" la annullerebbe
  for (const f of ['css/classic.css', 'js/export.js']) {
    const code = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.doesNotMatch(code, /\.mermaid svg \{[^}]*max-width:[^;}]*!important/, f);
  }
});
