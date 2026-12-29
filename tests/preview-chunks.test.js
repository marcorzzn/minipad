'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { env } = require('./helpers/env.js');

const F = '```';
const filler = (n) => Array.from({ length: n }, (_, i) =>
  `Paragrafo ${i} con **grassetto**, $x_{${i}}^2 + 1$ e \`codice $ ${i}\`. ` + 'testo '.repeat(20)).join('\n\n');
const flat = (html) => html.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
const joined = (P, md) => P.splitChunks(md).map(c => P.renderToHTML(c.text)).join('');

const cases = {
  'testo e titoli': `# Uno\n\n${filler(20)}\n\n## Due\n${filler(20)}`,
  'codice con righe vuote, # e $$': `${filler(8)}\n\n${F}python\n# non è un titolo\n\n${'x = "$$"\n\n'.repeat(300)}${F}\n\n${filler(8)}`,
  'formula con righe vuote': `${filler(8)}\n\n$$\na = b\n\n+ c\n$$\n\n${filler(8)}`,
  'div centrato con testo Markdown dentro': `${filler(8)}\n\n<div align="center">\n\n${filler(12)}\n\n</div>\n\n${filler(8)}`,
  'elenco con paragrafi e codice': `${filler(8)}\n\n1. uno\n\n   ${'continua '.repeat(200)}\n\n   ${F}\n   # x\n   ${F}\n\n2. due\n\n${'3. voce\n'.repeat(5)}\n${filler(8)}`,
  'tabella e citazione': `${filler(8)}\n\n| a | b |\n|---|---|\n${'| 1 | $x$ |\n'.repeat(100)}\n> cita\n>\n> ancora\n\n${filler(8)}`,
  'riferimenti definiti in fondo': `Vedi [sito][rif] e ![foto][img1].\n\n${filler(20)}\n\n[rif]: https://example.org\n[img1]: data:image/png;base64,AAAA`,
  'escape da riparare in tutta la nota': `\\# Uno\n\n${filler(10)}\n\n\\*\\*due\\*\\*\n\n${filler(10)}\n\n\\- tre\n\n\\#\\# Quattro`
};

for (const [name, md] of Object.entries(cases)) {
  test(`anteprima a blocchi uguale a quella intera: ${name}`, () => {
    const P = env().MiniPadPreview;
    assert.ok(P.splitChunks(md).length > 1, 'il testo viene davvero diviso');
    assert.equal(flat(joined(P, md)), flat(P.renderToHTML(md)));
  });
}

test('una modifica in cima lascia uguali quasi tutti i blocchi', () => {
  const P = env().MiniPadPreview;
  const md = filler(400);
  const before = new Set(P.splitChunks(md).map(c => c.text));
  const after = P.splitChunks('Riga nuova.\n\n' + md);
  assert.ok(after.filter(c => !before.has(c.text)).length <= 3);
});

test('i blocchi coprono tutte le righe, senza buchi', () => {
  const P = env().MiniPadPreview;
  const md = Object.values(cases).slice(0, 6).join('\n\n');
  const chunks = P.splitChunks(md);
  assert.equal(chunks.map(c => c.text).join('\n'), md);
  chunks.reduce((line, c) => { assert.equal(c.line, line); return line + c.lines; }, 0);
});

test('$$ appena aperto: il resto della nota resta diviso in blocchi', () => {
  const P = env().MiniPadPreview;
  const chunks = P.splitChunks(`${filler(5)}\n\n$$\n\n${filler(400)}`);
  assert.ok(chunks.every(c => c.text.length < 20000));
});

test('foto da 12 MB: anteprima intatta, codice e immagini piccole compresi', () => {
  const P = env().MiniPadPreview;
  const data = 'data:image/jpeg;base64,' + 'Qk1+/'.repeat(2400000) + '==';
  const html = P.renderToHTML(`prima $x^2$ ![a](${data}) dopo\n\n![b](data:image/png;base64,AAAA)`);
  assert.ok(html.includes(`<img src="${data}" alt="a">`) || html.includes(`src="${data}"`));
  assert.ok(html.includes('data:image/png;base64,AAAA') && html.includes('katex') && html.includes('dopo'));
});
