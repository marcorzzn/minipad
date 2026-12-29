'use strict';
// Strumenti dell'editor: Ctrl+U, Sostituisci, Indice, titolo in stampa e nomi delle note da chat.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp } = require('./helpers/app.js');
const { env } = require('./helpers/env');

const FENCE = '```';
async function appWith(text) {
  const app = await openApp(createDisk());
  app.window.__text = text;
  app.run('easyMDE.value(__text), 1');
  return app;
}
const value = (app) => app.run('easyMDE.value()');
function replaceAll(app, find, by) {
  app.window.document.getElementById('find-input').value = find;
  app.window.document.getElementById('replace-input').value = by;
  app.run('findAndReplace(), 1');
}

test('Ctrl+U sottolinea la selezione', async () => {
  const app = await appWith('parola');
  app.run(`easyMDE.codemirror.getDoc = () => ({
    getSelection: () => 'parola', replaceSelection: (t) => easyMDE.codemirror.set(t, '+input') }), 1`);
  app.run(`easyMDE.codemirror.keys['Ctrl-U'](), 1`);
  assert.equal(value(app), '<u>parola</u>');
});

test('Sostituisci scrive esattamente il testo richiesto, anche con $', async () => {
  const app = await appWith('A e A');
  replaceAll(app, 'A', '$$x$$ $& $1');
  assert.equal(value(app), '$$x$$ $& $1 e $$x$$ $& $1');
});

test('Cerca e Sostituisci non toccano i dati delle foto', async () => {
  const photo = 'data:image/png;base64,' + 'abc1'.repeat(400);
  const app = await appWith(`abc ![x](${photo}) abc1`);
  app.window.document.getElementById('find-input').value = 'abc';
  app.run('highlightFind(), 1');
  assert.match(app.window.document.getElementById('find-count').textContent, /^2 /);
  replaceAll(app, 'abc', 'Z');
  assert.equal(value(app), `Z ![x](${photo}) Z1`);
});

test('Indice: ignora il codice, distingue i titoli uguali, tiene accenti e livelli', async () => {
  const app = await appWith(`# Perché no?\n\n### Prova\n\n${FENCE}\n# commento\n${FENCE}\n\n## Prova\n\n#### [Link](https://a.it) #`);
  app.run(`easyMDE.codemirror.getDoc = () => ({ getCursor: () => ({}), replaceRange: (t) => { window.__toc = t; } }), generateTOC(), 1`);
  assert.equal(app.window.__toc.trim(), '## Indice\n\n- [Perché no?](#perché-no)\n  - [Prova](#prova)\n  - [Prova](#prova-1)\n    - [Link](#link)');
});

test('i collegamenti dell\'indice trovano un titolo nella pagina esportata', () => {
  const P = env().MiniPadPreview;
  const md = '# Perché $x^2$?\n\n## Uno & due\n\n## Uno & due\n\n## `a_b` **x**\n\n## Sidebar';
  const links = P.headings(md).map((h) => `- [t](#${h.slug})`).join('\n');
  const box = env().document.createElement('div');
  box.innerHTML = P.renderToHTML(md + '\n\n' + links, { anchors: true });
  const ids = [...box.querySelectorAll('h1,h2')].map((h) => h.id);
  const hrefs = [...box.querySelectorAll('a')].map((a) => decodeURIComponent(a.getAttribute('href').slice(1)));
  assert.equal(ids.length, 5);
  assert.deepEqual(ids, hrefs);
  // Dentro minipad niente id: un titolo "Sidebar" non deve confondersi con i pannelli
  assert.doesNotMatch(P.renderToHTML(md), /<h\d[^>]* id=/);
});

test('le righe dei titoli sono quelle della nota', () => {
  const md = `a\n\n${FENCE}\n# no\n${FENCE}\n# Uno\ntesto\n## Due`;
  assert.equal([...env().MiniPadPreview.headings(md)].map((h) => h.line).join(), '5,7');
});

test('clic su un collegamento interno: niente cambio pagina, anche con i vecchi indici', async () => {
  const app = await appWith('# Perché no');
  assert.equal(app.run(`MiniPadPreview.openAnchor('#perch%C3%A9-no')`), true);
  assert.equal(app.run(`MiniPadPreview.openAnchor('#perch-no')`), true);
  assert.equal(app.run(`MiniPadPreview.openAnchor('#altro')`), false);
});

test('le note create dalle chat prendono il nome della domanda', async () => {
  const app = await appWith('## 💬 Turno 1 — Cos\'è un limite?\n\ntesto');
  const name = () => app.run('tabs.find(t => t.id === activeTabId).name');
  app.run('handleInput(), 1');
  assert.equal(name(), 'Cos\'è un limite?');
  app.run(`easyMDE.value('## 💬 Turn 2 — What?'), 1`);
  assert.equal(name(), 'What?');
});

test('in stampa e nel PDF compare il titolo della nota', () => {
  const code = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/export.js'), 'utf8');
  assert.match(code, /getCurrentTabName\(\)/);
  assert.doesNotMatch(code, /doc-title/);
});
