'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');

const DAY = 86400000;
const KEY = 'minipad_backup_due';
const disk = () => createDisk({ minipad_tabs: [note('1', 'uno')], minipad_groups: [] });
const hidden = (app) => app.window.document.getElementById('backup-reminder').hidden;
const daysAgo = (n) => ({ [KEY]: String(Date.now() - n * DAY) });

test('nessun promemoria a chi apre e basta, né appena si scrive', async () => {
  const app = await openApp(disk());
  assert.equal(hidden(app), true);
  assert.equal(app.window.localStorage.getItem(KEY), null);
  app.cm.type(' ciao');
  assert.ok(Number(app.window.localStorage.getItem(KEY)) > 0, 'da qui parte il conto');
  assert.equal(hidden(app), true);
  await app.kill();
});

test('compare solo dopo 7 giorni, senza finestre di dialogo', async () => {
  const early = await openApp(disk(), { localStorage: daysAgo(6.9) });
  assert.equal(hidden(early), true);
  await early.kill();
  const late = await openApp(disk(), { localStorage: daysAgo(7.1) });
  assert.equal(hidden(late), false);
  assert.deepEqual(late.window.alerts, []);
  await late.kill();
});

test('non compare mentre si scrive', async () => {
  const app = await openApp(disk(), { localStorage: daysAgo(6.9) });
  app.window.localStorage.setItem(KEY, String(Date.now() - 8 * DAY));
  app.cm.type(' ciao');
  await app.window.saveToStorage();
  assert.equal(hidden(app), true);
  await app.kill();
});

test('scrivere ancora non sposta la data; il backup la azzera', async () => {
  const start = daysAgo(8);
  const app = await openApp(disk(), { localStorage: start });
  app.cm.type(' ciao');
  assert.equal(app.window.localStorage.getItem(KEY), start[KEY]);
  let file = '';
  app.window.downloadFile = (_, data) => { file = data; };
  app.window.exportBackup();
  assert.equal(JSON.parse(file).tabs[0].content, 'uno ciao');
  assert.equal(hidden(app), true);
  assert.equal(app.window.localStorage.getItem(KEY), null);
  await app.kill();
});

test('nascosto con la x: torna dopo altri 7 giorni, non prima', async () => {
  const app = await openApp(disk(), { localStorage: daysAgo(30) });
  app.window.postponeBackup();
  assert.equal(hidden(app), true);
  const ls = { [KEY]: app.window.localStorage.getItem(KEY) };
  await app.kill();
  const again = await openApp(disk(), { localStorage: ls });
  assert.equal(hidden(again), true);
  await again.kill();
});

test('download non riuscito: il promemoria resta', async () => {
  const app = await openApp(disk(), { localStorage: daysAgo(8) });
  app.window.downloadFile = () => { throw new Error('no'); };
  assert.throws(() => app.window.exportBackup());
  assert.equal(hidden(app), false);
  await app.kill();
});

const load = (app, data) =>
  app.window.importBackup({ target: { files: [{ text: async () => JSON.stringify(data) }], value: '' } });
const thrown = (n, content) => ({ ...note('trash-' + n, content), noteId: 'n' + n, deletedAt: n });

test('il cestino entra nel backup e si ripristina', async () => {
  const app = await openApp(createDisk({ minipad_tabs: [note('1', 'uno'), note('2', 'due')], minipad_groups: [] }));
  app.window.deleteNote({ stopPropagation() {} }, '2');
  let file = '';
  app.window.downloadFile = (_, data) => { file = data; };
  app.window.exportBackup();
  await app.kill();

  const other = await openApp(disk());
  await load(other, JSON.parse(file));
  await load(other, JSON.parse(file));
  assert.deepEqual(other.run('trash').map(t => t.content), ['due'], 'due volte non crea doppioni');
  await other.kill();
});

test('il ripristino non butta fuori le note già nel cestino, e accetta i backup vecchi', async () => {
  const mine = Array.from({ length: 19 }, (_, i) => thrown(i + 1, 'mia ' + i));
  const app = await openApp(createDisk({ minipad_tabs: [note('1', 'uno')], minipad_groups: [], minipad_trash: mine }));
  await load(app, { tabs: [note('1', 'uno')], trash: [thrown(900, 'a'), thrown(901, 'b'), { rotto: true }] });
  const texts = app.run('trash').map(t => t.content);
  assert.equal(texts.length, 20);
  assert.ok(mine.every(t => texts.includes(t.content)));
  assert.ok(texts.includes('b'), 'entra la più recente');
  await load(app, [note('9', 'vecchio formato')]);
  assert.ok(app.run('tabs').some(t => t.content === 'vecchio formato'));
  await settle();
  await app.kill();
});
