'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');
const { dump } = require('./helpers/chaos.js');

test('chiusura senza alcun preavviso (batteria scarica): si perde al massimo l\'ultimo secondo', async () => {
  const disk = createDisk({ minipad_tabs: [note('1', 'uno')] });
  const app = await openApp(disk);
  app.cm.type(' vecchia');
  await settle(1100);
  app.cm.type(' recentissima');
  const again = await openApp(disk, { localStorage: dump(app.window) });
  assert.match(again.run('tabs')[0].content, /^uno vecchia/);
  await app.kill(); await again.kill();
});

test('scrittura continua senza pause: il salvataggio parte lo stesso', async () => {
  const disk = createDisk({ minipad_tabs: [note('1', 'uno')] });
  const app = await openApp(disk);
  for (let i = 0; i < 16; i++) { app.cm.type(' p' + i); await settle(250); } // 4 secondi senza fermarsi
  assert.match(disk.idb.get('minipad_tabs')[0].content, /p5/);
  await app.kill();
});

test('IndexedDB bloccato (non risponde mai): le modifiche vanno comunque al sicuro', async () => {
  const disk = createDisk({ minipad_tabs: [note('1', 'uno')] });
  const app = await openApp(disk);
  disk.hang = true;
  app.cm.type(' bloccata');
  app.window.saveNow();
  await settle(5500);
  assert.ok(Object.values(dump(app.window)).some(v => v.includes('bloccata')), 'copia locale presente');
  assert.match(app.status().textContent, /Salvato|Errore/);
  app.window.close();
});
