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

/** La cache del browser, ridotta a ciò che serve qui. `extra`: altre cache sullo stesso indirizzo. */
function fakeCaches(extra) {
  const key = (r) => (typeof r === 'string' ? new URL(r, 'http://localhost/').href : r.url);
  const makeCache = (store) => ({
    put: async (r, res) => { store.set(key(r), res); },
    keys: async () => [...store.keys()].map(url => ({ url })),
    match: async (r) => store.get(key(r)),
    delete: async (r) => store.delete(key(r))
  });
  const store = new Map();
  const main = makeCache(store);
  const others = new Map(extra || []);
  return {
    store,
    api: {
      open: async (name) => (others.has(name) ? makeCache(others.get(name)) : main),
      keys: async () => ['minipad-v1', ...others.keys()]
    }
  };
}

/** Manda i file a sw.js come fa "Condividi" di Android. */
async function share(caches, files) {
  const vm = require('node:vm');
  const code = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'sw.js'), 'utf8');
  const on = {};
  const redirects = [];
  vm.runInNewContext(code, {
    self: { addEventListener: (name, fn) => { on[name] = fn; }, location: { origin: 'http://localhost' } },
    caches: caches.api, console, URL, setTimeout,
    Response: Object.assign(function (body, init) { return new Response(body, init); },
      { redirect: (url, status) => redirects.push(`${status} ${url}`) })
  });
  const form = new FormData();
  files.forEach(f => form.append('files', f));
  let answer;
  on.fetch({ request: { method: 'POST', url: 'http://localhost/minipad/share', formData: async () => form }, respondWith: (p) => { answer = p; } });
  await answer;
  return redirects;
}

test('"Condividi" su Android: ogni file di testo diventa una nota, una volta sola', async () => {
  const caches = fakeCaches();
  assert.deepEqual(await share(caches, [
    new File(['# Perché\r\n$x$'], 'appunti è.md'),
    new File([Buffer.from([0x70, 0xe8])], 'vecchio.txt'),
    new File([Buffer.from([1, 0, 2])], 'foto.bin')
  ]), ['303 ./index.html']);
  assert.equal(caches.store.size, 3);
  const app = await start(fakeFile('x.md', ''));
  const before = app.run('tabs.length');
  app.window.caches = caches.api;
  await files(app).receive();
  await files(app).receive();
  assert.deepEqual(app.run('tabs.slice(-2).map(t => t.name + "|" + t.content)').join(), 'appunti è|# Perché\n$x$,vecchio|pè');
  assert.equal(app.run('tabs.length'), before + 2);
  assert.match(app.window.alerts.at(-1), /foto\.bin/);
  assert.equal(caches.store.size, 0);
  assert.equal(files(app).linkOf(app.run('activeTabId')), undefined); // è una copia
  await app.kill();
});

test('la condivisione legge solo le cache di minipad, non quelle di altri programmi', async () => {
  const foreign = new Map();
  foreign.set('http://localhost/shared-file/altro', new Response('testo altrui', { headers: { 'X-Name': 'altrui.md' } }));
  const caches = fakeCaches([['altro-programma', foreign]]);
  const app = await start(fakeFile('x.md', ''));
  app.window.caches = caches.api;
  const before = app.run('tabs.length');
  await files(app).receive();
  assert.equal(foreign.size, 1);
  assert.equal(app.run('tabs.length'), before);
  await app.kill();
});

test('doppio clic su un .md con minipad installato: la nota resta collegata al file', async () => {
  const f = fakeFile('lezione.md', '# Uno');
  f.handle.kind = 'file';
  const app = await start(f);
  let open;
  app.window.launchQueue = { setConsumer: (fn) => { open = fn; } };
  await files(app).receive();
  await open({ files: [f.handle] });
  app.cm.type('!');
  await app.window.saveNow();
  assert.equal(f.bytes.toString(), '# Uno!');
  await app.kill();
});

test('su Android la scelta del file non ha filtri, altrove sì', async () => {
  for (const [agent, filtered] of [['Mozilla/5.0 (Linux; Android 14) Chrome/140', false], ['Mozilla/5.0 (Windows NT 10.0) Chrome/140', true]]) {
    const f = fakeFile('a.md', 'uno');
    const app = await start(f);
    Object.defineProperty(app.window.navigator, 'userAgent', { value: agent });
    let asked;
    app.window.showOpenFilePicker = async (o) => { asked = o; return [f.handle]; };
    await files(app).open();
    assert.equal('types' in asked, filtered);
    await app.kill();
  }
});
