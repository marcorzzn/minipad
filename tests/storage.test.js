'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');

const three = () => ({ minipad_tabs: [note('1', 'uno'), note('2', 'due'), note('3', 'tre')], minipad_groups: [] });
const contents = (disk) => disk.idb.get('minipad_tabs').map(t => t.content);
const lsDump = (w) => Object.fromEntries(Object.keys(w.localStorage).map(k => [k, w.localStorage.getItem(k)]));

/* ---------- 1. Ctrl+Z ---------- */
test('Ctrl+Z dopo il cambio nota non riporta il testo della nota precedente', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  app.window.switchNote('1');
  app.window.switchNote('2');
  app.cm.undo();
  assert.equal(app.cm.text, 'due');
  await app.window.saveToStorage();
  assert.deepEqual(contents(disk), ['uno', 'due', 'tre']);
  await app.kill();
});

test('Ctrl+Z: ogni nota ritrova la propria cronologia', async () => {
  const app = await openApp(createDisk(three()));
  app.window.switchNote('1');
  app.cm.type(' A');
  app.window.switchNote('2');
  app.window.switchNote('1');
  assert.equal(app.cm.text, 'uno A');
  app.cm.undo();
  assert.equal(app.cm.text, 'uno');
  assert.equal(app.run('tabs')[0].content, 'uno');
  await app.kill();
});

test('aprire una nota non ne cambia data né titolo; scrivere sì', async () => {
  const app = await openApp(createDisk({ minipad_tabs: [note('1', 'uno', { isTitleManual: false }), note('2', 'due')] }));
  app.window.switchNote('1');
  assert.equal(app.run('tabs')[0].name, 'Nota 1');
  assert.equal(app.run('tabs')[0].updatedAt, 'x');
  app.cm.type('!');
  assert.equal(app.run('tabs')[0].name, 'uno!');
  assert.notEqual(app.run('tabs')[0].updatedAt, 'x');
  await app.kill();
});

test('"Sostituisci tutto" viene salvato e si può annullare', async () => {
  const app = await openApp(createDisk(three()));
  app.window.switchNote('1');
  app.window.setEditorContent('sostituito');
  assert.equal(app.run('tabs')[0].content, 'sostituito');
  app.cm.undo();
  assert.equal(app.run('tabs')[0].content, 'uno');
  await app.kill();
});

/* ---------- 2. Lettura fallita ---------- */
test('se la lettura fallisce all\'avvio le note salvate non vengono sovrascritte', async () => {
  const disk = createDisk(three());
  disk.failRead = true;
  const app = await openApp(disk, { confirm: () => false });
  disk.failRead = false;
  assert.ok(app.window.alerts.length > 0, 'avvisa l\'utente');
  app.cm.type('scritto durante il guasto');
  await app.window.saveToStorage();
  assert.deepEqual(contents(disk), ['uno', 'due', 'tre']);

  // Al riavvio ci sono le note vecchie e anche quella scritta nel frattempo.
  const again = await openApp(disk, { localStorage: lsDump(app.window) });
  const all = again.run('tabs').map(t => t.content);
  assert.deepEqual(all.slice(0, 3), ['uno', 'due', 'tre']);
  assert.equal(all.length, 4);
  assert.match(all[3], /scritto durante il guasto/);
  await app.kill(); await again.kill();
});

test('un guasto di lettura momentaneo viene superato da solo', async () => {
  const disk = createDisk(three());
  disk.failRead = true;
  setTimeout(() => { disk.failRead = false; }, 100);
  const app = await openApp(disk);
  assert.equal(app.window.alerts.length, 0);
  assert.equal(app.run('tabs').length, 3);
  await app.kill();
});

/* ---------- 3. Due finestre ---------- */
test('due finestre: le modifiche a note diverse restano entrambe', async () => {
  const disk = createDisk(three());
  const a = await openApp(disk);
  const b = await openApp(disk);
  a.window.switchNote('1'); b.window.switchNote('2');
  a.cm.type(' da A'); b.cm.type(' da B');
  await Promise.all([a.window.saveToStorage(), b.window.saveToStorage()]);
  await settle();
  await a.window.saveToStorage();
  assert.deepEqual(contents(disk), ['uno da A', 'due da B', 'tre']);
  assert.equal(a.run('tabs')[1].content, 'due da B');
  await a.kill(); await b.kill();
});

test('due finestre: la nota aperta si aggiorna, quella eliminata non torna', async () => {
  const disk = createDisk(three());
  const a = await openApp(disk);
  const b = await openApp(disk);
  a.window.switchNote('1'); b.window.switchNote('1');
  a.cm.type(' nuovo');
  await a.window.saveToStorage(); await settle();
  assert.equal(b.cm.text, 'uno nuovo');
  a.window.deleteNote({ stopPropagation() {} }, '3');
  await settle();
  b.cm.type('!');
  await b.window.saveToStorage(); await settle();
  assert.deepEqual(contents(disk), ['uno nuovo!', 'due']);
  await a.kill(); await b.kill();
});

test('due finestre: stessa nota modificata insieme, si tengono entrambi i testi', async () => {
  const disk = createDisk(three());
  const a = await openApp(disk);
  const b = await openApp(disk);
  a.window.switchNote('1'); b.window.switchNote('1');
  a.cm.type(' A'); b.cm.type(' B');
  await a.window.saveToStorage();
  await b.window.saveToStorage();
  await settle();
  assert.deepEqual(contents(disk).sort(), ['due', 'tre', 'uno A', 'uno B']);
  assert.equal(b.cm.text, 'uno B');
  assert.deepEqual(a.run('tabs').map(t => t.content).sort(), ['due', 'tre', 'uno A', 'uno B']);
  await a.kill(); await b.kill();
});

test('se l\'archivio viene svuotato da fuori, le note aperte non spariscono', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  disk.idb.clear();
  await app.window.saveToStorage();
  assert.deepEqual(contents(disk), ['uno', 'due', 'tre']);
  await app.kill();
});

/* ---------- 4 e 5. Chiusura e copia più recente ---------- */
for (const ev of ['pagehide', 'visibilitychange', 'beforeunload']) {
  test(`${ev}: l'ultima modifica si ritrova alla riapertura anche se IndexedDB non fa in tempo`, async () => {
    const disk = createDisk(three());
    const app = await openApp(disk);
    app.window.switchNote('1');
    app.cm.type(' ultima');
    disk.failWrite = true;
    if (ev === 'visibilitychange') {
      Object.defineProperty(app.window.document, 'visibilityState', { value: 'hidden' });
      app.window.document.dispatchEvent(new app.window.Event(ev));
    } else {
      app.window.dispatchEvent(new app.window.Event(ev, { cancelable: true }));
    }
    const ls = lsDump(app.window);
    await settle(); // il salvataggio in IndexedDB fallisce
    await app.kill();
    disk.failWrite = false;
    const again = await openApp(disk, { localStorage: ls });
    assert.deepEqual(again.run('tabs').map(t => t.content), ['uno ultima', 'due', 'tre']);
    await settle();
    assert.deepEqual(contents(disk), ['uno ultima', 'due', 'tre']);
    assert.equal(Object.keys(again.window.localStorage).some(k => k.startsWith('minipad_copy_')), false);
    await again.kill();
  });
}

test('beforeunload chiede conferma solo se non si riesce a scrivere da nessuna parte', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  const leave = () => {
    const e = new app.window.Event('beforeunload', { cancelable: true });
    app.window.dispatchEvent(e);
    return e.defaultPrevented;
  };
  assert.equal(leave(), false, 'niente da salvare');
  app.cm.type('x');
  assert.equal(leave(), false, 'copia locale riuscita');
  await settle();
  disk.failWrite = true;
  app.window.Storage.prototype.setItem = () => { throw new Error('quota'); };
  app.cm.type('y');
  assert.equal(leave(), true);
  await settle();
  await app.kill();
});

test('una copia locale vecchia non batte l\'archivio più recente', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk, { localStorage: { minipad_tabs: JSON.stringify([note('1', 'VECCHIO')]) } });
  assert.deepEqual(app.run('tabs').map(t => t.content), ['uno', 'due', 'tre']);
  await app.kill();
});

test('senza IndexedDB le note restano in localStorage, anche dal formato vecchio', async () => {
  const disk = createDisk();
  disk.api = undefined;
  const app = await openApp(disk, { localStorage: { minipad_tabs: JSON.stringify([note('1', 'uno')]) } });
  assert.equal(app.cm.text, 'uno');
  app.cm.type(' bis');
  assert.equal(await app.window.saveToStorage(), true);
  const again = await openApp(disk, { localStorage: lsDump(app.window) });
  assert.deepEqual(again.run('tabs').map(t => t.content), ['uno bis']);
  await app.kill(); await again.kill();
});

/* ---------- 6. Esito vero ---------- */
test('il salvataggio fallito si vede, e "Salvato" non compare', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  assert.equal(await app.window.saveToStorage(), true);
  assert.match(app.status().textContent, /^Salvato in locale alle \d\d:\d\d$/);
  disk.failWrite = true;
  const { setItem } = app.window.Storage.prototype;
  app.window.Storage.prototype.setItem = () => { throw new Error('quota'); };
  app.cm.type('x');
  assert.equal(app.status().textContent, 'Salvataggio in corso...');
  await app.window.saveNow();
  assert.equal(app.status().textContent, 'Errore salvataggio: scarica backup');
  assert.notEqual(app.window.document.getElementById('save-indicator').style.opacity, '1');
  let downloaded = null;
  app.window.downloadFile = (name) => { downloaded = name; };
  app.status().click();
  assert.match(downloaded, /^minipad_backup_/);
  app.window.Storage.prototype.setItem = setItem;
  disk.failWrite = false;
  await app.window.saveNow();
  assert.match(app.status().textContent, /^Salvato in locale alle/);
  downloaded = null;
  app.status().click();
  assert.equal(downloaded, null);
  await app.kill();
});

test('barra di stato offline e in inglese', async () => {
  const app = await openApp(createDisk(three()));
  await app.window.saveToStorage();
  Object.defineProperty(app.window.navigator, 'onLine', { value: false, configurable: true });
  app.window.dispatchEvent(new app.window.Event('offline'));
  assert.match(app.status().textContent, /^Offline \| Salvato in locale alle/);
  app.window.toggleLanguage();
  assert.match(app.status().textContent, /^Offline \| Saved locally at \d\d:\d\d$/);
  await app.kill();
});

test('Ctrl+S salva subito e blocca la finestra del browser', async () => {
  const disk = createDisk(three());
  const app = await openApp(disk);
  app.window.switchNote('1');
  app.cm.type(' S');
  const e = new app.window.KeyboardEvent('keydown', { key: 's', ctrlKey: true, cancelable: true, bubbles: true });
  app.window.document.dispatchEvent(e);
  assert.equal(e.defaultPrevented, true);
  await settle();
  assert.equal(contents(disk)[0], 'uno S');
  await app.kill();
});

/* ---------- 7. Gruppi e backup ---------- */
test('una nota con un gruppo inesistente torna visibile', async () => {
  const app = await openApp(createDisk({ minipad_tabs: [note('1', 'uno', { groupId: 'group-sparito' })], minipad_groups: [] }));
  assert.equal(app.run('tabs')[0].groupId, null);
  assert.match(app.window.document.getElementById('tabs-list').textContent, /Nota 1/);
  await app.kill();
});

test('backup: note e gruppi si ripristinano su un altro browser', async () => {
  const group = { id: 'group-7', name: 'Analisi', collapsed: false, createdAt: 7 };
  const a = await openApp(createDisk({ minipad_tabs: [note('1', 'uno', { groupId: 'group-7' })], minipad_groups: [group] }));
  let json;
  a.window.downloadFile = (n, data) => { json = data; };
  a.window.exportBackup();
  const disk = createDisk({ minipad_tabs: [note('9', 'nove')], minipad_groups: [] });
  const b = await openApp(disk);
  await b.window.importBackup({ target: { files: [{ text: async () => json }], value: '' } });
  assert.deepEqual(contents(disk), ['nove', 'uno']);
  assert.equal(disk.idb.get('minipad_tabs')[1].groupId, 'group-7');
  assert.equal(disk.idb.get('minipad_groups')[0].name, 'Analisi');
  await a.kill(); await b.kill();
});

test('backup: il formato vecchio (solo elenco di note) funziona ancora', async () => {
  const disk = createDisk({ minipad_tabs: [note('9', 'nove')], minipad_groups: [] });
  const app = await openApp(disk);
  const old = JSON.stringify([note('1', 'uno', { groupId: 'group-altro' })]);
  await app.window.importBackup({ target: { files: [{ text: async () => old }], value: '' } });
  assert.deepEqual(contents(disk), ['nove', 'uno']);
  assert.equal(disk.idb.get('minipad_tabs')[1].groupId, null);
  await app.kill();
});

test('backup: voci non valide scartate, id di gruppo con HTML non accettati', async () => {
  const disk = createDisk({ minipad_tabs: [note('9', 'nove')], minipad_groups: [] });
  const app = await openApp(disk);
  const bad = JSON.stringify({ tabs: [null, { id: '5' }, note('1', 'uno', { groupId: '"><img src=x>' })],
    groups: [{ id: '"><img src=x>', name: 'x' }] });
  await app.window.importBackup({ target: { files: [{ text: async () => bad }], value: '' } });
  assert.deepEqual(contents(disk), ['nove', 'uno']);
  assert.deepEqual(disk.idb.get('minipad_groups'), []);
  assert.equal(disk.idb.get('minipad_tabs')[1].groupId, null);
  await app.kill();
});
