'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');
const { random } = require('./helpers/chaos.js');

for (const seed of [1, 2, 3, 4, 5, 6]) {
  test(`due finestre che scrivono insieme (seme ${seed})`, async () => {
    const rnd = random(seed + 100);
    const disk = createDisk({ minipad_tabs: [note('1', 'uno'), note('2', 'due')], minipad_groups: [] });
    const apps = [await openApp(disk), await openApp(disk)];
    const words = ['uno', 'due'];
    for (let step = 0; step < 60; step++) {
      const app = apps[rnd() < 0.5 ? 0 : 1];
      const ids = app.run('tabs').map(t => t.id);
      const r = rnd();
      if (r < 0.5) { const w = `w${step}`; app.cm.type(' ' + w); words.push(w); }
      else if (r < 0.7) app.window.switchNote(ids[Math.floor(rnd() * ids.length)]);
      else if (r < 0.9) app.window.saveNow();
      else disk.failWrite = !disk.failWrite;
      if (rnd() < 0.3) await settle(2);
    }
    disk.failWrite = false;
    for (const a of [...apps, ...apps]) { await a.window.saveToStorage(); await settle(20); }
    const saved = [...disk.idb.get('minipad_tabs'), ...(disk.idb.get('minipad_trash') || [])].map(t => t.content).join('\n');
    const lost = words.filter(w => !new RegExp(`\\b${w}\\b`).test(saved));
    assert.deepEqual(lost, [], 'seme ' + seed);
    for (const a of apps) await a.kill();
  });
}
