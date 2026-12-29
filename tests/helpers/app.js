/**
 * Avvia l'app vera (index.html e i moduli js) in jsdom, con un editor
 * e un IndexedDB finti. Più finestre possono condividere lo stesso archivio.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..', '..');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const APP = ['js/smart-paste.js', 'js/preview.js', 'js/data.js', 'js/editor.js', 'js/ui.js', 'js/main.js'];

/** Archivio condiviso tra finestre: IndexedDB, localStorage e canale di avviso. */
function createDisk(initial = {}) {
  const disk = {
    idb: new Map(Object.entries(structuredClone(initial))),
    failRead: false,
    failWrite: false,
    channels: new Set()
  };
  const read = async (k) => {
    if (disk.failRead) throw new Error('lettura fallita');
    return structuredClone(disk.idb.get(k));
  };
  // Transazioni readwrite in fila una dopo l'altra, come nel vero IndexedDB
  let queue = Promise.resolve();
  const transaction = async (callback) => {
    if (disk.failRead) throw new Error('lettura fallita');
    if (disk.hang) await new Promise(() => {}); // non risponde mai
    const writes = [];
    const requests = [];
    const tx = { error: null, aborted: false, abort() { tx.aborted = true; } };
    const done = callback({
      transaction: tx,
      get(k) { const r = { result: structuredClone(disk.idb.get(k)) }; requests.push(r); return r; },
      put(v, k) { writes.push([k, structuredClone(v)]); }
    });
    await null;
    while (requests.length) { const r = requests.shift(); if (r.onsuccess) r.onsuccess(); }
    await new Promise(r => setTimeout(r, 1));
    if (disk.failWrite || disk.freeze || tx.aborted) {
      tx.error = new Error('scrittura fallita');
      tx.onabort();
    } else {
      writes.forEach(([k, v]) => disk.idb.set(k, v));
      tx.oncomplete();
    }
    return done;
  };
  disk.api = {
    getMany: (keys) => Promise.all(keys.map(read)),
    createStore: () => (mode, callback) => {
      const result = queue.then(() => transaction(callback));
      queue = result.catch(() => {});
      return result;
    }
  };
  return disk;
}

/** CodeMirror minimo: testo, cronologia e origine delle modifiche. */
class FakeCodeMirror {
  constructor(text) { this.text = text; this.handlers = {}; this.done = []; }
  on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); }
  set(text, origin) {
    if (text === this.text) return;
    this.done.push(this.text);
    this.text = text;
    (this.handlers.change || []).forEach(fn => fn(this, { origin }));
  }
  type(text) { this.set(this.text + text, '+input'); }
  undo() {
    if (!this.done.length) return;
    this.text = this.done.pop();
    (this.handlers.change || []).forEach(fn => fn(this, { origin: 'undo' }));
  }
  getHistory() { return { done: this.done.slice() }; }
  setHistory(h) { this.done = h.done.slice(); }
  clearHistory() { this.done = []; }
  eachLine(fn) { this.text.split('\n').forEach(text => fn({ text })); }
  getWrapperElement() { return this.el || (this.el = this.doc.createElement('div')); }
  getCursor() { return { line: 0, ch: 0 }; }
  setCursor() {}
  getScrollInfo() { return { left: 0, top: 0, height: 0, clientHeight: 0 }; }
  scrollTo() {}
  refresh() {}
  focus() {}
}

async function openApp(disk, { localStorage = {}, confirm = () => true } = {}) {
  const dom = new JSDOM(HTML, {
    runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/',
    virtualConsole: new VirtualConsole() // i guasti simulati riempirebbero i log
  });
  const { window } = dom;
  if (window.document.readyState !== 'complete') {
    await new Promise(r => window.addEventListener('load', r));
  }
  Object.entries(localStorage).forEach(([k, v]) => window.localStorage.setItem(k, v));
  window.idbKeyval = disk.api;
  window.alerts = [];
  window.alert = (m) => window.alerts.push(m);
  window.confirm = (m) => { window.alerts.push(m); return confirm(m); };
  window.EasyMDE = function ({ initialValue }) {
    this.options = {};
    this.codemirror = new FakeCodeMirror(initialValue);
    this.codemirror.doc = window.document;
    this.value = (v) => (v === undefined ? this.codemirror.text : this.codemirror.set(v, 'setValue'));
  };
  window.BroadcastChannel = class {
    constructor() { this.owner = window; disk.channels.add(this); }
    postMessage(data) {
      disk.channels.forEach(c => { if (c !== this && c.onmessage) setTimeout(() => c.onmessage({ data }), 0); });
    }
    close() { disk.channels.delete(this); }
  };
  const ctx = dom.getInternalVMContext();
  for (const rel of APP) vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
  await window.init();
  await settle();
  const queue = () => vm.runInContext('_saveQueue', ctx);
  openQueues.add(queue);
  return {
    window,
    /** Copia dei dati dell'app, confrontabile con assert (altra finestra, altri prototipi). */
    run: (code) => structuredClone(vm.runInContext(code, ctx)),
    cm: vm.runInContext('easyMDE', ctx).codemirror,
    status: () => window.document.getElementById('status-right'),
    /** Chiude la finestra: i timer smettono di girare. */
    async kill() {
      disk.channels.forEach(c => { if (c.owner === window) disk.channels.delete(c); });
      let queue; // finché arrivano salvataggi nuovi, aspetta l'ultimo
      while (queue !== (queue = vm.runInContext('_saveQueue', ctx))) await queue;
      openQueues.delete(queue);
      window.close();
    }
  };
}

/** Aspetta i messaggi tra finestre e poi la fine dei salvataggi in corso, anche a PC carico. */
const openQueues = new Set();
const settle = async (ms = 40) => {
  await new Promise(r => setTimeout(r, ms));
  for (const queue of openQueues) await Promise.race([queue(), new Promise(r => setTimeout(r, 3000))]);
};
const note = (id, content, extra = {}) =>
  ({ id, name: 'Nota ' + id, content, groupId: null, isTitleManual: true, updatedAt: 'x', ...extra });

module.exports = { createDisk, openApp, settle, note };
