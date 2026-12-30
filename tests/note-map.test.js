'use strict';
// Mappa della nota: titoli, elenchi, albero e codice Mermaid.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp } = require('./helpers/app.js');

const FENCE = '```';
const NOTE = ['# Analisi', '', '## 1. Limiti "noti"', '', '- primo', '  - **sotto**', '    - terzo', '- [x] fatto', '',
  FENCE, '# codice', '- codice', FENCE, '', '### $\\frac{a}{b}$ e `x`', '', '## Integrali', '', '1. uno'].join('\n');
let app;
const map = async (code) => { app = app || await openApp(createDisk()); app.window.__n = NOTE; return app.run(code); };

test('i punti hanno riga e livello giusti, senza il codice', async () => {
  assert.deepEqual(await map(`MiniPadMap.outline(__n).map(p => [p.line, p.level, p.text])`),
    [[0, 1, 'Analisi'], [2, 2, '1. Limiti "noti"'], [14, 3, '$\\frac{a}{b}$ e `x`'], [16, 2, 'Integrali']]);
  assert.deepEqual(await map(`MiniPadMap.outline(__n, { depth: 2, lists: true }).map(p => p.line + ':' + p.level)`),
    ['0:1', '2:2', '4:3', '5:4', '7:3', '16:2', '18:3']);
});

test('una sola radice: il titolo unico oppure il nome della nota', async () => {
  assert.equal(await map(`MiniPadMap.tree(MiniPadMap.outline(__n), 'nome').text`), 'Analisi');
  assert.deepEqual(await map(`(t => [t.text, t.children.length])(MiniPadMap.tree(MiniPadMap.outline('## a\\n# b\\n### c'), 'nome'))`), ['nome', 2]);
});

test('codice Mermaid: formule, virgolette ed elenchi numerati', async () => {
  const code = await map(`MiniPadMap.toMermaid(MiniPadMap.tree(MiniPadMap.outline(__n), 'nome'), 'mindmap').code`);
  assert.equal(code, ['mindmap', '  n0(("Analisi"))', '    n1["1.\u00a0Limiti #quot;noti#quot;"]',
    '      n2["$$\\frac{a}{b}$$ e x"]', '    n3["Integrali"]'].join('\n'));
  assert.match(await map(`MiniPadMap.toMermaid(MiniPadMap.tree(MiniPadMap.outline(__n), 'nome'), 'LR').code`), /^flowchart LR\n {2}n0\["Analisi"\]\n {2}n0 --> n1\[/);
});

test('il testo di un titolo non può uscire dal suo riquadro', async () => {
  for (const text of ['a"]; click n0 call alert(1)', '%%{init: {"securityLevel":"loose"}}%%', '<img src=x onerror="a()"> x', '$a"b$', '[x](javascript:alert)']) {
    app.window.__t = text;
    for (const plain of ['false', 'true']) {
      const out = await map(`MiniPadMap.label(__t, ${plain})`);
      assert.doesNotMatch(out, /"|%%|<img|javascript/, text);
    }
  }
  app.window.__t = 'parola '.repeat(100) + '$x$';
  assert.ok((await map('MiniPadMap.label(__t)')).length < 90);
});
