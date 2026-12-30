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
/** Selezione ed evidenziazione, che l'editor finto non ha. */
function withFind(app) {
  const { cm } = app;
  const sel = { from: 0, to: 0 };
  const lines = () => cm.text.split('\n');
  Object.assign(cm, {
    marks: 0,
    indexFromPos: (p) => lines().slice(0, p.line).reduce((n, l) => n + l.length + 1, 0) + p.ch,
    posFromIndex: (i) => { const before = cm.text.slice(0, i).split('\n'); return { line: before.length - 1, ch: before.at(-1).length }; },
    getCursor: (w) => cm.posFromIndex(sel[w] ?? sel.to),
    setSelection: (a, b) => { sel.from = cm.indexFromPos(a); sel.to = cm.indexFromPos(b); },
    getSelection: () => cm.text.slice(sel.from, sel.to),
    changeGeneration: () => cm.text,
    isClean: (v) => v === cm.text,
    scrollIntoView() {},
    addOverlay() { cm.marks++; },
    removeOverlay() { cm.marks--; },
    markText() { cm.marks++; return { clear() { cm.marks--; } }; }
  });
  app.run('foldPhotos = () => {}, 1'); // le etichette delle foto qui non servono
  cm.at = () => sel.from;
  return app;
}
const count = (app) => app.window.document.getElementById('find-count').textContent;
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
  const app = withFind(await appWith(`abc ![x](${photo}) abc1`));
  app.window.document.getElementById('find-input').value = 'abc';
  app.run('highlightFind(), 1');
  assert.equal(count(app), '1 / 2');
  app.run('gotoFind(1), 1');
  assert.equal(count(app), '2 / 2');
  assert.equal(app.cm.at(), value(app).lastIndexOf('abc')); // dopo la foto la posizione resta esatta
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

test('Cerca: successivo e precedente passano per tutti i risultati e ricominciano', async () => {
  const app = withFind(await appWith('Uno (a.b)\nuno\n\nfine UNO'));
  const input = app.window.document.getElementById('find-input');
  const go = (step) => { app.run(`gotoFind(${step}), 1`); return [count(app), app.cm.at()]; };
  input.value = 'uno';
  assert.deepEqual(go(0), ['1 / 3', 0]);
  assert.deepEqual(go(0), ['1 / 3', 0]); // scrivendo non si salta avanti
  assert.deepEqual(go(1), ['2 / 3', 10]);
  assert.deepEqual(go(1), ['3 / 3', 20]);
  assert.deepEqual(go(1), ['1 / 3', 0]);
  assert.deepEqual(go(-1), ['3 / 3', 20]);
  assert.deepEqual(go(-1), ['2 / 3', 10]);
  app.run(`easyMDE.codemirror.set('uno', '+input'), 1`);
  assert.deepEqual(go(1), ['1 / 1', 0]); // il testo cambiato si rilegge
  input.value = '(a.b)';
  go(0);
  assert.equal(count(app), 'Nessun risultato');
  assert.equal(value(app), 'uno');
  app.run('closeFindBar(), 1');
  assert.equal(app.cm.marks, 0);
});

test('Sostituisci cambia solo il risultato attuale e passa al successivo', async () => {
  const app = withFind(await appWith('uno uno uno'));
  app.cm.replaceSelection = (t) => {
    const at = app.cm.at(), end = at + app.cm.getSelection().length;
    app.cm.set(app.cm.text.slice(0, at) + t + app.cm.text.slice(end), '+input');
    const p = app.cm.posFromIndex(at + t.length);
    app.cm.setSelection(p, p);
  };
  app.window.document.getElementById('find-input').value = 'uno';
  app.window.document.getElementById('replace-input').value = '$$uno$$';
  app.run('gotoFind(1), 1'); // dal cursore iniziale: il primo
  app.run('replaceOne(), 1');
  assert.equal(value(app), '$$uno$$ uno uno');
  assert.equal(app.cm.at(), 8); // non torna sul testo appena scritto
  app.run('replaceOne(), 1');
  assert.equal(value(app), '$$uno$$ $$uno$$ uno');
});

test('barra touch: spenta finché non la si chiede, e solo mentre si scrive', async () => {
  const app = await appWith('riga');
  const bar = app.window.document.getElementById('touch-bar');
  let focus = false;
  app.cm.hasFocus = () => focus;
  app.cm.setOption = () => {};
  assert.equal(bar.hidden, true);
  app.run('toggleTouchBar(), 1');
  assert.equal(bar.hidden, true);
  focus = true;
  app.run('placeTouchBar(), 1');
  assert.equal(bar.hidden, false);
  assert.equal(app.window.localStorage.getItem('minipad_touch_bar'), '1');
  app.run('toggleTouchBar(), 1');
  assert.equal(bar.hidden, true);
});

test('barra touch: la riga diventa una casella ovunque sia il cursore', async () => {
  const cases = { 'comprare pane': '- [ ] comprare pane', '  - voce': '  - [ ] voce', '1. uno': '1. [ ] uno', '- [x] fatto': '- [x] fatto', '': '- [ ] ' };
  for (const [before, after] of Object.entries(cases)) {
    const app = await appWith(before);
    app.cm.replaceRange = (t, a, b) => app.cm.set(before.slice(0, a.ch) + t + before.slice(b.ch), '+input');
    app.cm.getCursor = () => ({ line: 0, ch: before.length });
    app.cm.getLine = () => before;
    app.run('touchTask(), 1');
    assert.equal(value(app), after);
  }
});

test('il conteggio della ricerca segue le modifiche senza spostare il cursore', async () => {
  const app = withFind(await appWith('uno due uno'));
  app.window.document.getElementById('find-input').value = 'uno';
  app.run('toggleFindBar(), 1');
  assert.equal(count(app), '1 / 2');
  app.cm.type(' uno');
  await new Promise(r => setTimeout(r, 600));
  assert.equal(count(app), '1 / 3');
  app.cm.setSelection(app.cm.posFromIndex(5), app.cm.posFromIndex(5));
  app.cm.type(' uno');
  await new Promise(r => setTimeout(r, 600));
  assert.deepEqual([count(app), app.cm.at()], ['4 risultati', 5]);
  replaceAll(app, 'uno', 'tre');
  await new Promise(r => setTimeout(r, 600));
  assert.equal(count(app), '4 sostituzioni effettuate'); // non viene sovrascritto
  app.run('closeFindBar(), 1');
  app.cm.type('x');
  await new Promise(r => setTimeout(r, 600));
  assert.equal(count(app), '');
});

test('i comandi che non entrano nella barra sono nel menù, e funzionano', async () => {
  const app = await appWith('riga');
  const doc = app.window.document;
  const bar = doc.querySelector('.mp-toolbar');
  const more = doc.getElementById('more-btn');
  let content = 300;
  Object.defineProperty(bar, 'clientWidth', { value: 300 });
  Object.defineProperty(bar, 'scrollWidth', { get: () => content });
  app.run('renderMoreButton(), 1');
  assert.equal(more.hidden, true);
  content = 900;
  app.run('renderMoreButton(), 1');
  assert.equal(more.hidden, false);
  const buttons = [...bar.querySelectorAll('.mp-btn')].filter(b => b !== more);
  buttons.forEach((b, i) => { b.getBoundingClientRect = () => ({ left: i * 25, right: i * 25 + 25, width: 25 }); });
  bar.getBoundingClientRect = () => ({ left: 0 });
  more.getBoundingClientRect = () => ({ left: 260, bottom: 38 });
  app.run('toggleMoreMenu({ stopPropagation() {} }), 1');
  const items = [...doc.querySelectorAll('.mp-more-item')];
  assert.equal(items.length, buttons.length - 10); // i primi dieci si vedono
  assert.ok(items.every(i => i.textContent.trim()));
  assert.equal(doc.querySelectorAll('#more-menu [id]').length, 0); // nessun id doppio
  const pressed = [];
  bar.querySelectorAll('.mp-btn').forEach(b => b.addEventListener('click', () => pressed.push(b.title)));
  items.find(i => i.textContent === 'Elenco').click();
  assert.equal(doc.getElementById('more-menu').classList.contains('show'), false);
  assert.deepEqual(pressed, ['Elenco']);
});

test('un diagramma inserito non si attacca al testo vicino', async () => {
  const code = '\n' + FENCE + 'mermaid\nmindmap\n' + FENCE + '\n';
  const block = code.trim();
  const cases = [
    ['# Uno\n\ntesto', 0, `${block}\n\n# Uno\n\ntesto`],
    ['# Uno\n\ntesto', 12, `# Uno\n\ntesto\n\n${block}\n`],
    ['primadopo', 5, `prima\n\n${block}\n\ndopo`],
    ['uno\n\ndue', 4, `uno\n\n${block}\n\ndue`],
    ['', 0, `${block}\n`]
  ];
  for (const [text, at, expected] of cases) {
    const app = withFind(await appWith(text));
    const { cm } = app;
    cm.getLine = (n) => cm.text.split('\n')[n];
    cm.replaceSelection = (t) => cm.set(cm.text.slice(0, at) + t + cm.text.slice(at), '+input');
    cm.setSelection(cm.posFromIndex(at), cm.posFromIndex(at));
    app.window.__code = code;
    app.run('insertDiagramAtCursor(__code), 1');
    assert.equal(value(app), expected);
  }
});
