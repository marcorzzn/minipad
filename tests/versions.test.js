'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, note } = require('./helpers/app.js');

const LONG = 'Dimostrazione: ' + 'passaggio importante. '.repeat(20);
const disk = (text = 'uno') => createDisk({ minipad_tabs: [note('1', text), note('2', 'due')], minipad_groups: [] });
const open = async (d) => { const app = await openApp(d); app.window.switchNote('1'); return app; };
const versions = async (app, id = '1') => { await app.versionsDone(); return structuredClone((await app.window.readVersions(id)).versions); };
const texts = async (app, id) => (await versions(app, id)).map(v => v.content);
const row = (app, i) => app.window.document.querySelectorAll('#versions-list .mp-trash-item')[i];

test('paragrafo cancellato, minipad chiuso: si recupera dalle versioni', async () => {
  const d = disk('uno');
  const app = await open(d);
  app.cm.type('\n\n' + LONG);
  app.cm.erase(LONG.length);
  await app.window.saveToStorage();
  await versions(app);
  await app.kill();

  const again = await open(d);
  await again.window.openVersions();
  assert.match(row(again, 0).textContent, /passaggio importante/, 'mostra il testo che ora manca');
  await row(again, 0).querySelectorAll('button')[0].onclick();
  assert.equal(again.cm.text, 'uno\n\n' + LONG);
  await again.window.saveToStorage();
  assert.equal(d.idb.get('minipad_tabs')[0].content, 'uno\n\n' + LONG);
  await again.kill();
});

test('cancellare lettera per lettera conta come una cancellazione grossa', async () => {
  const app = await open(disk('uno'));
  app.cm.type(LONG);
  for (let i = 0; i < 150; i++) app.cm.erase(1);
  assert.ok((await texts(app)).includes('uno' + LONG));
  await app.kill();
});

test('Svuota Editor e sostituzione di tutto il testo si annullano anche dopo', async () => {
  const app = await open(disk('breve'));
  app.window.clearEditor();
  assert.equal(app.cm.text, '');
  assert.ok((await texts(app)).includes('breve'));
  app.window.setEditorContent('nuovo');
  app.window.setEditorContent('altro');
  assert.ok((await texts(app)).includes('nuovo'));
  await app.kill();
});

test('ripristinare una versione conserva il testo di adesso', async () => {
  const app = await open(disk('prima'));
  app.window.setEditorContent('adesso');
  await versions(app);
  await app.window.openVersions();
  await row(app, 0).querySelectorAll('button')[0].onclick();
  assert.equal(app.cm.text, 'prima');
  assert.ok((await texts(app)).includes('adesso'));
  await app.kill();
});

test('una versione si può aprire come nuova nota, senza toccare quella attuale', async () => {
  const app = await open(disk('prima'));
  app.window.setEditorContent('adesso');
  await versions(app);
  await app.window.openVersions();
  await row(app, 0).querySelectorAll('button')[1].onclick();
  await app.window.saveToStorage();
  assert.deepEqual(app.run('tabs').map(t => t.content), ['adesso', 'due', 'prima']);
  await app.kill();
});

test('scrivere non riempie: una versione ogni tanto, nessun doppione, le note restano separate', async () => {
  const app = await open(disk('uno'));
  for (let i = 0; i < 50; i++) app.cm.type(' p' + i);
  assert.deepEqual(await texts(app), ['uno']);
  app.run('_lastVersion.set("1", Date.now() - 11 * 60000), null');
  app.cm.type(' dopo');
  assert.equal((await texts(app)).length, 2);
  app.window.switchNote('2');
  app.window.switchNote('1');
  assert.deepEqual(await texts(app, '2'), [], 'aprire una nota non crea versioni');
  await app.kill();
});

test('oltre il limite si sfoltiscono le versioni vicine, mai la più vecchia né le ultime', async () => {
  const app = await open(disk('uno'));
  const now = Date.now();
  const list = Array.from({ length: 60 }, (_, i) => ({ at: now - (60 - i) * 60000, content: 'v' + i }));
  const kept = structuredClone(app.window.thinVersions(list, now)).map(v => v.content);
  assert.equal(kept.length, 30);
  assert.equal(kept[0], 'v0');
  assert.deepEqual([...kept.slice(-5)], ['v55', 'v56', 'v57', 'v58', 'v59']);
  await app.kill();
});

test('le foto si conservano una volta sola e tornano identiche', async () => {
  const photo = `![a](data:image/png;base64,${'Q'.repeat(200000)})`;
  const d = disk(photo);
  const app = await open(d);
  for (let i = 0; i < 5; i++) { app.cm.type(LONG + i); app.cm.erase(200); }
  await versions(app);
  assert.equal([...d.versions.keys()].filter(k => k.includes('/photo/')).length, 1);
  assert.ok(JSON.stringify(d.versions.get('1')).length < 50000);
  const before = app.cm.text;
  app.window.clearEditor();
  await versions(app);
  await app.window.openVersions();
  assert.match(row(app, 0).textContent, /\[foto\]/);
  await row(app, 0).querySelectorAll('button')[0].onclick();
  assert.ok(app.cm.text === before && before.startsWith(photo));
  await app.kill();
});

test('nel cestino la cronologia resta; con l\'eliminazione definitiva sparisce', async () => {
  const d = disk('uno');
  const app = await open(d);
  app.cm.type(LONG);
  await versions(app);
  app.window.deleteNote({ stopPropagation() {} }, '1');
  assert.ok(d.versions.has('1'));
  app.window.deleteFromTrash(app.run('trash')[0].id);
  await versions(app);
  assert.ok(!d.versions.has('1'));
  await app.kill();
});

test('all\'avvio si tolgono solo le cronologie orfane più vecchie di 30 giorni', async () => {
  const d = disk('uno');
  const rec = (days) => ({ versions: [{ at: Date.now() - days * 86400000, content: 'x' }], photos: {} });
  d.versions.set('1', rec(90));
  d.versions.set('orfana_vecchia', rec(31));
  d.versions.set('orfana_recente', rec(2));
  d.versions.set('orfana_vecchia/photo/1', 'foto');
  const app = await open(d);
  await versions(app);
  assert.deepEqual([...d.versions.keys()].sort(), ['1', 'orfana_recente']);
  await app.kill();
});

test('versioni non scrivibili: si continua a scrivere e a salvare', async () => {
  const d = disk('uno');
  const app = await open(d);
  d.failWrite = true;
  app.cm.type(LONG);
  app.window.clearEditor();
  await app.versionsDone();
  d.failWrite = false;
  app.cm.type('ancora');
  assert.equal(await app.window.saveToStorage(), true);
  assert.equal(d.idb.get('minipad_tabs')[0].content, 'ancora');
  await app.kill();
});

test('due foto quasi uguali restano distinte', async () => {
  const a = 'data:image/png;base64,' + 'Q'.repeat(200000);
  const b = a.slice(0, 100001) + 'R' + a.slice(100002);
  const d = disk(`![a](${a}) ![b](${b})`);
  const app = await open(d);
  app.window.clearEditor();
  await versions(app);
  assert.equal([...d.versions.keys()].length, 3);
  await app.window.openVersions();
  await row(app, 0).querySelectorAll('button')[0].onclick();
  assert.equal(app.cm.text, `![a](${a}) ![b](${b})`);
  await app.kill();
});

test('versioni bloccate: le note si salvano lo stesso', async () => {
  const d = disk('uno');
  const app = await open(d);
  app.run('_versionStore = () => new Promise(() => {}), null');
  app.cm.type(' due');
  assert.equal(await app.window.saveToStorage(), true);
  assert.equal(d.idb.get('minipad_tabs')[0].content, 'uno due');
  assert.equal(app.window.localStorage.length > 0 && Object.keys(app.window.localStorage).some(k => k.startsWith('minipad_copy_')), false);
  await app.kill();
});
