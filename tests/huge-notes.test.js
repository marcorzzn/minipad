'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');
const { dump, fire } = require('./helpers/chaos.js');

const photo = (n, c) => `![foto](data:image/jpeg;base64,${c.repeat(n)})`;
const huge = () => `inizio\n\n${photo(1500000, 'A')}\n\n${photo(1500000, 'B')}\n\nfine`;

test('nota enorme: nessuna azione legge un testo rimasto indietro', async () => {
  const text = huge();
  const disk = createDisk({ minipad_tabs: [note('1', text), note('2', 'due')], minipad_groups: [] });
  const app = await openApp(disk);
  app.window.switchNote('1');

  app.cm.type(' salva');
  await app.window.saveToStorage();
  assert.ok(disk.idb.get('minipad_tabs')[0].content === text + ' salva');

  app.cm.type(' cambia');
  app.window.switchNote('2');
  assert.ok(app.run('tabs')[0].content === text + ' salva cambia');
  assert.equal(app.run('tabs')[1].content, 'due');

  app.window.switchNote('1');
  app.cm.type(' backup');
  let json = '';
  app.window.downloadFile = (_, data) => { json = data; };
  app.window.exportBackup();
  assert.ok(JSON.parse(json).tabs[0].content.endsWith(' backup'));

  app.cm.type(' cestino');
  app.window.deleteNote({ stopPropagation() {} }, '1');
  assert.ok(app.run('trash')[0].content.endsWith(' cestino'));
  await app.kill();
});

test('nota con foto: la copia d\'emergenza è leggera e si ricompone identica', async () => {
  const text = huge();
  const disk = createDisk({ minipad_tabs: [note('1', text)], minipad_groups: [] });
  const app = await openApp(disk);
  app.cm.type(' ultima parola');
  disk.failWrite = true;
  fire(app, 'pagehide');
  const ls = dump(app.window);
  const copy = Object.entries(ls).find(([k]) => k.startsWith('minipad_copy_'))[1];
  assert.ok(copy.length < 5000, 'le foto già in archivio non sono ricopiate');
  await app.kill();
  disk.failWrite = false;
  const again = await openApp(disk, { localStorage: ls });
  assert.ok(again.run('tabs')[0].content === text + ' ultima parola');
  assert.equal(again.run('tabs').length, 1);
  await again.kill();
});

test('foto nuova enorme e archivio guasto: l\'errore si vede, non si finge di aver salvato', async () => {
  const disk = createDisk({ minipad_tabs: [note('1', 'uno')], minipad_groups: [] });
  const app = await openApp(disk);
  disk.failWrite = true;
  app.cm.type('\n\n' + photo(12000000, 'C'));
  assert.equal(await app.window.saveToStorage(), false);
  assert.match(app.status().textContent, /Errore/);
  disk.failWrite = false;
  assert.equal(await app.window.saveToStorage(), true);
  await app.kill();
});

test('statistiche: stessi numeri di prima, foto compresa', async () => {
  const app = await openApp(createDisk({ minipad_tabs: [note('1', 'x')] }));
  for (const text of ['', 'uno due\n\ntre\u00a0quattro ', `a ${photo(2000, 'D')} b\n`]) {
    app.window.setEditorContent(text);
    app.window.updateStats();
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split('\n').length : 0;
    const shown = app.window.document.getElementById('status-left').textContent.replace(/\./g, '');
    assert.match(shown, new RegExp(`Caratteri: ${text.length} \\| Parole: ${words} \\| Righe: ${lines} `));
  }
  await app.kill();
});
