'use strict';
// Ogni testo dell'interfaccia deve esistere in italiano e in inglese.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createDisk, openApp } = require('./helpers/app.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// Uguali nelle due lingue, oppure riscritti dal codice
const SAME = /^(?:File|IT|Font|Lingua \/ Language|Link \(Ctrl\+K\)|minipad|Segoe UI|Georgia|Mono|Arial|Verdana|Roboto|Cestino \(0\)|A4 .*)$/;

test('ogni testo fisso della pagina ha la traduzione', async () => {
  const app = await openApp(createDisk());
  const doc = new app.window.DOMParser().parseFromString(read('index.html'), 'text/html');
  doc.querySelectorAll('script, style, svg, #help-it, #help-en, #chat-info-it, #chat-info-en').forEach(el => el.remove());
  const texts = new Set();
  const walker = doc.createTreeWalker(doc.body, 4);
  while (walker.nextNode()) texts.add(walker.currentNode.data);
  ['title', 'placeholder', 'aria-label'].forEach(a => doc.querySelectorAll(`[${a}]`).forEach(el => texts.add(el.getAttribute(a))));
  const known = new Set(app.run('Object.keys(EN_TEXT)'));
  const missing = [...texts].map(t => t.trim().replace(/\s+/g, ' '))
    .filter(t => /\p{L}{2}/u.test(t) && !known.has(t) && !SAME.test(t));
  assert.deepEqual(missing, []);
});

test('ogni testo tradotto dal codice è nel dizionario, e le chiavi sono le stesse nelle due lingue', async () => {
  const app = await openApp(createDisk());
  const known = new Set(app.run('Object.keys(EN_TEXT)'));
  const code = fs.readdirSync(path.join(root, 'js')).map(f => read('js/' + f)).join('\n');
  const used = [...code.matchAll(/\btr\((?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")\)/g)].map(m => (m[1] ?? m[2]).replace(/\\(.)/g, '$1'));
  assert.ok(used.length > 40);
  assert.deepEqual(used.filter(t => !known.has(t)), []);
  assert.deepEqual(app.run('Object.keys(i18n.en).sort()'), app.run('Object.keys(i18n.it).sort()'));
  assert.deepEqual(app.run(`[...mathGroups.flatMap(g => [g.group, ...g.cats]), ...Object.keys(mathCategories)].filter(t => !(t in EN_TEXT))`), []);
});

test('cambiando lingua cambia tutta la pagina, e si torna indietro', async () => {
  const app = await openApp(createDisk());
  const shot = `[...document.querySelectorAll('[title], #headings-menu, #print-modal-overlay, #chat-indexer-modal-overlay, #math-tabs-container, #statusbar, #sidebar')]
    .map(e => (e.title || '') + e.textContent.replace(/\\s+/g, ' ')).join('\\n')`;
  const before = app.run(shot);
  app.run('toggleLanguage()');
  const english = app.run(shot);
  assert.match(english, /Bold \(Ctrl\+B\)/);
  assert.match(english, /Heading H1/);
  assert.match(english, /Print \/ Save PDF/);
  assert.match(english, /Greek lower/);
  assert.match(english, /Characters: \d+/);
  assert.doesNotMatch(english, /Grassetto|Titolo H|Stampa|Greco|Caratteri|Chiudi|Annulla/);
  assert.equal(app.run('document.documentElement.lang'), 'en');
  app.run('toggleLanguage()');
  assert.equal(app.run(shot), before);
});

test('le note che contengono parole dell\'interfaccia non vengono tradotte', async () => {
  const app = await openApp(createDisk({ minipad_tabs: [{ id: 'a', name: 'Indice', content: 'Stampa' }] }));
  app.run('toggleLanguage()');
  assert.deepEqual(app.run('[tabs[0].name, tabs[0].content, document.querySelector(".sidebar-item").textContent.includes("Indice")]'), ['Indice', 'Stampa', true]);
});

test('le date già salvate si leggono nella lingua scelta', async () => {
  const app = await openApp(createDisk());
  const dates = `['29 dic, 14:33', 'Dec 29, 02:33 PM', 'May 01, 12:05 AM', 'testo qualunque', undefined].map(d => localDate(d) ?? null)`;
  assert.deepEqual(app.run(dates), ['29 dic, 14:33', '29 dic, 14:33', '01 mag, 00:05', 'testo qualunque', null]);
  app.run('toggleLanguage()');
  assert.deepEqual(app.run(dates).map(d => d && d.replace(/\s/g, ' ')), ['Dec 29, 02:33 PM', 'Dec 29, 02:33 PM', 'May 01, 12:05 AM', 'testo qualunque', null]);
});
