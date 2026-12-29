'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');

const three = () => ({ minipad_tabs: [note('1', 'uno'), note('2', 'due'), note('3', 'tre')], minipad_groups: [] });
const del = (app, id) => app.window.deleteNote({ stopPropagation() {} }, id);
const contents = (disk, key = 'minipad_tabs') => (disk.idb.get(key) || []).map(t => t.content);
const firstTrashId = (app) => app.run('trash')[0].id;

test('una nota eliminata va nel cestino, resta dopo il riavvio e si ripristina', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  del(app, '2');
  await settle();
  assert.deepEqual(contents(disk), ['uno', 'tre']);
  assert.deepEqual(contents(disk, 'minipad_trash'), ['due']);
  await app.kill();

  const again = await openApp(disk);
  again.window.restoreFromTrash(firstTrashId(again));
  await settle();
  assert.deepEqual(contents(disk), ['uno', 'tre', 'due']);
  assert.deepEqual(contents(disk, 'minipad_trash'), []);
  const restored = disk.idb.get('minipad_tabs')[2];
  assert.deepEqual(restored, note('2', 'due'), 'identica a prima, senza campi del cestino');
  assert.equal(again.cm.text, 'due', 'la nota ripristinata si apre');
  await again.kill();
});

test('eliminazione annullata: nulla cambia', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk, { confirm: () => false });
  del(app, '2');
  await settle();
  assert.deepEqual(contents(disk), ['uno', 'due', 'tre']);
  assert.deepEqual(app.run('trash'), []);
  await app.kill();
});

test('anche l\'ultima nota rimasta finisce nel cestino, più volte senza confondersi', async () => {
  const disk = createDisk({ minipad_tabs: [note('1', 'sola')] });
  const app = await openApp(disk);
  del(app, '1');
  await settle();
  app.cm.type('nuova');
  del(app, '1');
  del(app, '1'); // ora è vuota: niente da conservare
  await settle();
  assert.deepEqual(contents(disk), ['']);
  assert.deepEqual(contents(disk, 'minipad_trash').sort(), ['nuova', 'sola']);
  app.window.restoreFromTrash(firstTrashId(app));
  assert.equal(new Set(app.run('tabs').map(t => t.id)).size, 2, 'id tutti diversi');
  await app.kill();
});

test('il cestino tiene le ultime 20 note', async () => {
  const many = Array.from({ length: 24 }, (_, i) => note('n' + i, 'testo ' + i));
  const disk = createDisk({ minipad_tabs: many });
  const app = await openApp(disk);
  for (let i = 0; i < 22; i++) { del(app, 'n' + i); await settle(3); }
  await settle();
  const kept = contents(disk, 'minipad_trash');
  assert.equal(kept.length, 20);
  assert.ok(kept.includes('testo 21') && !kept.includes('testo 0') && !kept.includes('testo 1'));
  await app.kill();
});

test('eliminazione definitiva e svuotamento chiedono conferma', async () => {
  const disk = createDisk(three());
  let answer = true;
  const app = await openApp(disk, { confirm: () => answer });
  del(app, '1'); await settle(3); del(app, '2');
  answer = false;
  app.window.deleteFromTrash(firstTrashId(app));
  app.window.emptyTrash();
  assert.equal(app.run('trash').length, 2);
  answer = true;
  app.window.deleteFromTrash(firstTrashId(app));
  await settle();
  assert.deepEqual(contents(disk, 'minipad_trash'), ['uno']);
  app.window.emptyTrash();
  await settle();
  assert.deepEqual(contents(disk, 'minipad_trash'), []);
  assert.deepEqual(contents(disk), ['tre']);
  await app.kill();
});

test('ripristino: il gruppo si conserva solo se esiste ancora', async () => {
  const groups = [{ id: 'group-1', name: 'A', collapsed: false, createdAt: 1 }, { id: 'group-2', name: 'B', collapsed: false, createdAt: 2 }];
  const app = await openApp(createDisk({
    minipad_tabs: [note('1', 'uno', { groupId: 'group-1' }), note('2', 'due', { groupId: 'group-2' }), note('3', 'tre')],
    minipad_groups: groups
  }));
  del(app, '1'); await settle(3); del(app, '2');
  app.window.deleteGroup('group-2');
  app.window.restoreFromTrash(firstTrashId(app));
  app.window.restoreFromTrash(firstTrashId(app));
  const byId = Object.fromEntries(app.run('tabs').map(t => [t.id, t.groupId]));
  assert.deepEqual(byId, { 1: 'group-1', 2: null, 3: null });
  await app.kill();
});

test('due finestre: cestino condiviso', async () => {
  const disk = createDisk(three());
  const a = await openApp(disk);
  const b = await openApp(disk);
  del(a, '1'); del(b, '2');
  await settle(80);
  await a.window.saveToStorage(); await settle();
  assert.deepEqual(contents(disk), ['tre']);
  assert.deepEqual(contents(disk, 'minipad_trash').sort(), ['due', 'uno']);
  assert.equal(b.run('trash').length, 2);
  a.window.emptyTrash();
  for (let i = 0; i < 50 && b.run('trash').length; i++) await settle(80); // a PC carico il messaggio tarda
  assert.equal(b.run('trash').length, 0);
  await b.window.saveToStorage();
  assert.deepEqual(contents(disk, 'minipad_trash'), []);
  await a.kill(); await b.kill();
});

test('se IndexedDB non scrive, il cestino si recupera dalla copia locale', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  disk.failWrite = true;
  del(app, '2');
  await settle();
  const ls = Object.fromEntries(Object.keys(app.window.localStorage).map(k => [k, app.window.localStorage.getItem(k)]));
  await app.kill();
  disk.failWrite = false;
  const again = await openApp(disk, { localStorage: ls });
  await settle();
  assert.deepEqual(contents(disk), ['uno', 'tre']);
  assert.deepEqual(contents(disk, 'minipad_trash'), ['due']);
  await again.kill();
});

test('finestra Cestino: elenco, conteggio e nessun HTML eseguito dalle note', async () => {
  const app = await openApp(createDisk({ minipad_tabs: [note('1', '<img src=x>', { name: '<b>titolo</b>' }), note('2', 'due')] }));
  const doc = app.window.document;
  del(app, '1');
  assert.match(doc.getElementById('trash-btn').textContent, /Cestino \(1\)/);
  app.window.openTrash();
  assert.ok(doc.getElementById('trash-modal-overlay').classList.contains('is-open'));
  const list = doc.getElementById('trash-list');
  assert.equal(list.querySelectorAll('img, b').length, 0);
  assert.match(list.textContent, /<b>titolo<\/b>/);
  list.querySelector('button').click();
  assert.equal(app.run('tabs').length, 2);
  assert.match(doc.getElementById('trash-btn').textContent, /Cestino \(0\)/);
  assert.match(list.textContent, /Il cestino è vuoto/);
  await app.kill();
});
