'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');
const { random, dump, everything, fire } = require('./helpers/chaos.js');

for (const seed of [1, 2, 3, 4, 5, 6]) {
  test(`una finestra, lezione movimentata (seme ${seed})`, async () => {
    const rnd = random(seed);
    const disk = createDisk({ minipad_tabs: [note('1', 'inizio')], minipad_groups: [] });
    let ls = {};
    let app = await openApp(disk);
    const words = ['inizio'];
    for (let step = 0; step < 60; step++) {
      const r = rnd();
      const ids = app.run('tabs').map(t => t.id);
      const any = ids[Math.floor(rnd() * ids.length)];
      if (r < 0.45) { const w = `parola${step}`; app.cm.type(' ' + w); words.push(w); }
      else if (r < 0.55) app.window.switchNote(any);
      else if (r < 0.62) await app.window.createNote('Nota', 'nuova' + step), words.push('nuova' + step);
      else if (r < 0.68) app.window.deleteNote({ stopPropagation() {} }, any);
      else if (r < 0.74 && app.run('trash').length) app.window.restoreFromTrash(app.run('trash')[0].id);
      else if (r < 0.84) disk.failWrite = !disk.failWrite;
      else if (r < 0.92) app.window.saveNow();
      else {
        // il telefono chiude l'app: arriva solo pagehide, poi più niente
        fire(app, 'pagehide');
        ls = dump(app.window);
        disk.freeze = true;
        await app.kill();
        disk.freeze = false;
        app = await openApp(disk, { localStorage: ls });
      }
      if (rnd() < 0.3) await settle(2);
    }
    fire(app, 'pagehide');
    ls = dump(app.window);
    disk.failWrite = true;
    await app.kill();
    disk.failWrite = false;
    app = await openApp(disk, { localStorage: ls });
    const text = everything(app);
    const lost = words.filter(w => !new RegExp(`\\b${w}\\b`).test(text));
    assert.deepEqual(lost, [], 'seme ' + seed);
    await app.kill();
  });
}
