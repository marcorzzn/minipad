'use strict';
// Note collegate a un file .md del computer. I file sono finti, ma con le stesse funzioni del browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle } = require('./helpers/app.js');

function fakeFile(name, bytes) {
  const f = { name, bytes: Buffer.from(bytes), time: 1000, writes: 0, permission: 'granted', broken: false };
  f.handle = {
    name,
    isSameEntry: async (h) => h === f.handle,
    getFile: async () => ({ name, lastModified: f.time, arrayBuffer: async () => new Uint8Array(f.bytes).buffer }),
    queryPermission: async () => f.permission,
    requestPermission: async () => f.permission,
    createWritable: async () => {
      let text = '';
      return {
        write: async (t) => { if (f.broken) throw new Error('disco pieno'); text += t; },
        close: async () => { f.bytes = Buffer.from(text); f.time++; f.writes++; },
        abort: async () => {}
      };
    }
  };
  return f;
}
async function start(file, options) {
  const disk = createDisk();
  const set = disk.api.set;
  // Il disco finto copia i dati come farebbe con JSON: i collegamenti ai file si tengono a parte
  disk.links = new Map();
  disk.api.set = async (k, v) => (String(k).startsWith('minipad_file_') ? void disk.links.set(k, v) : set(k, v));
  const app = await openApp(disk, options);
  app.window.TextDecoder = TextDecoder;
  app.window.showOpenFilePicker = async () => [file.handle];
  app.window.showSaveFilePicker = async () => file.handle;
  app.window.MiniPadExport = { sanitizeFilename: (n) => n };
  return app;
}
const files = (app) => app.window.MiniPadFiles;

test('Ctrl+S riscrive il file conservando a capo di Windows e BOM', async () => {
  const f = fakeFile('appunti.md', '\uFEFF# Uno\r\n\r\n$x$\r\n');
  const app = await start(f);
  await files(app).open();
  assert.equal(app.cm.text, '# Uno\n\n$x$\n');
  assert.equal(app.run('getCurrentTabName()'), 'appunti');
  app.cm.type('perché\n');
  await settle(1300); // il salvataggio automatico parte dopo circa un secondo
  assert.equal(app.run('tabs.at(-1).content').includes('perché'), true);
  assert.equal(f.writes, 0); // il salvataggio automatico non tocca mai il file
  await app.window.saveNow();
  assert.equal(f.bytes.toString(), '\uFEFF# Uno\r\n\r\n$x$\r\nperché\r\n');
  await app.window.saveNow();
  assert.equal(f.writes, 2);
  await app.kill();
});

test('un file cambiato da un altro programma non si sovrascrive senza permesso', async () => {
  const f = fakeFile('a.md', 'uno');
  let answer = false;
  const app = await start(f, { confirm: () => answer });
  await files(app).open();
  app.cm.type(' mio');
  f.bytes = Buffer.from('altro'); f.time = 5000;
  await app.window.saveNow();
  assert.equal(f.bytes.toString(), 'altro');
  assert.equal(app.run('tabs.at(-1).content'), 'uno mio');
  answer = true;
  await app.window.saveNow();
  assert.equal(f.bytes.toString(), 'uno mio');
  await app.kill();
});

test('errore, permesso negato o testo non UTF-8: file e nota restano intatti', async () => {
  const f = fakeFile('a.md', 'uno');
  const app = await start(f);
  await files(app).open();
  app.cm.type('!');
  f.broken = true;
  await app.window.saveNow();
  f.broken = false; f.permission = 'denied';
  await app.window.saveNow();
  assert.equal(f.bytes.toString(), 'uno');
  assert.equal(app.run('tabs.at(-1).content'), 'uno!');
  const count = app.run('tabs.length');
  const old = fakeFile('vecchio.txt', Buffer.from([0x70, 0xe8]));
  app.window.showOpenFilePicker = async () => [old.handle];
  await files(app).open();
  assert.equal(app.run('tabs.length'), count);
  assert.match(app.window.alerts.at(-1), /UTF-8/);
  await app.kill();
});

test('ogni nota scrive solo il suo file; scollegata, nessuno', async () => {
  const a = fakeFile('a.md', 'aaa'), b = fakeFile('b.md', 'bbb');
  const app = await start(a);
  await files(app).open();
  const idA = app.run('activeTabId');
  await settle();
  app.window.showOpenFilePicker = async () => [b.handle];
  await files(app).open();
  app.cm.type('1');
  await app.window.saveNow();
  assert.deepEqual([a.bytes.toString(), b.bytes.toString()], ['aaa', 'bbb1']);
  app.window.showOpenFilePicker = async () => [a.handle];
  const count = app.run('tabs.length');
  await files(app).open(); // già aperto e uguale: si torna alla sua nota
  assert.deepEqual([app.run('tabs.length'), app.run('activeTabId')], [count, idA]);
  await files(app).unlink();
  app.cm.type('2');
  await app.window.saveNow();
  assert.equal(a.bytes.toString(), 'aaa');
  await app.kill();
});

test('dove il browser non lo permette le voci restano nascoste', async () => {
  const app = await openApp(createDisk());
  assert.ok([...app.window.document.querySelectorAll('.mp-files-only')].every(e => e.hidden));
  app.window.toggleFileMenu();
  assert.equal(app.window.document.getElementById('file-unlink').hidden, true);
  await app.kill();
});
