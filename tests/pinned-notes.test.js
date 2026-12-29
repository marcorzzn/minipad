'use strict';
// Note fissate in alto e note duplicate.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp, settle, note } = require('./helpers/app.js');

const disk = () => createDisk({
  minipad_tabs: [note('1', 'uno', { groupId: 'group-1' }), note('2', 'due', { groupId: 'group-1' }), note('3', 'tre')],
  minipad_groups: [{ id: 'group-1', name: 'A', collapsed: false, createdAt: 1 }]
});
/** La barra laterale come testo: "[gruppo]" e nomi delle note. */
const look = (app) => [...app.window.document.querySelectorAll('#tabs-list > *')]
  .map(e => e.classList.contains('sidebar-item') ? e.querySelector('span').textContent.slice(5) : `[${e.querySelector('.group-name').textContent}]`)
  .join(' ');

test('una nota fissata va in alto, resta fissata alla riapertura e poi torna nel suo gruppo', async () => {
  const d = disk();
  let app = await openApp(d);
  assert.equal(look(app), '[Senza Gruppo] 3 [A] 1 2');
  app.window.pinNote('2', true);
  assert.equal(look(app), '[Fissate] 2 [Senza Gruppo] 3 [A] 1');
  await settle();
  await app.kill();
  app = await openApp(d);
  assert.equal(look(app), '[Fissate] 2 [Senza Gruppo] 3 [A] 1');
  app.window.pinNote('2', false);
  assert.equal(look(app), '[Senza Gruppo] 3 [A] 1 2');
  await app.kill();
});

test('trascinando una nota si fissa, si libera e non sparisce mai', async () => {
  const app = await openApp(disk());
  app.window.pinNote('2', true);
  app.window.reorderTab('1', '2', false);
  assert.equal(look(app), '[Fissate] 1 2 [Senza Gruppo] 3 [A]');
  app.window.reorderTab('1', '3', true);
  assert.equal(look(app), '[Fissate] 2 [Senza Gruppo] 3 1 [A]');
  app.window.moveTabToGroup('2', null, true);
  assert.equal(app.run('tabs').length, 3);
  assert.ok(!look(app).includes('Fissate'));
  await app.kill();
});

test('fissare in una finestra e scrivere in un\'altra: resta tutto', async () => {
  const d = disk();
  const a = await openApp(d);
  const b = await openApp(d);
  a.window.pinNote('1', true);
  await settle(80);
  b.window.switchNote('3');
  b.cm.type('!');
  await b.window.saveToStorage();
  await settle(80);
  const saved = Object.fromEntries(d.idb.get('minipad_tabs').map(t => [t.id, t]));
  assert.equal(saved[1].pinned, true);
  assert.equal(saved[3].content, 'tre!');
  await a.kill(); await b.kill();
});

test('duplica: copia accanto all\'originale, nello stesso gruppo, indipendente', async () => {
  const app = await openApp(disk());
  app.window.duplicateNote('1');
  const tabs = app.run('tabs');
  assert.deepEqual(tabs.map(t => t.name), ['Nota 1', 'Nota 1 (copia)', 'Nota 2', 'Nota 3']);
  assert.equal(tabs[1].groupId, 'group-1');
  assert.equal(app.run('activeTabId'), tabs[1].id);
  app.cm.type(' cambiata');
  await app.window.saveToStorage();
  assert.deepEqual(app.run('tabs').slice(0, 2).map(t => t.content), ['uno', 'uno cambiata']);
  await app.kill();
});

test('il menu della nota mostra il gruppo in cui si trova', async () => {
  const app = await openApp(disk());
  app.window.showTabContextMenu({ pageX: 0, pageY: 0 }, '1', '');
  assert.equal(app.window.document.getElementById('ctx-group-select').value, 'group-1');
  await app.kill();
});
