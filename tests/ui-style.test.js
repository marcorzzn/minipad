'use strict';
// Menù e pannelli: niente emoji e niente colori "inventati" (variabili CSS mai definite).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const list = (dir, ext) => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith(ext)).map(f => `${dir}/${f}`);

const SYMBOLS = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2139}\u{25B2}\u{25B6}\u{25BC}]/u;
// Il formato delle note create da "Indicizza Chat": le note già salvate dipendono da questi segni.
const CHAT_FORMAT = /OWN_USER|OWN_ASSISTANT|TURN_HEADING|Formato v1\.5\.8|\*\*🧑|\*\*🤖|## 💬|## 📑/u;

test('nessuna emoji in menù, pannelli e messaggi', () => {
  const files = ['index.html', ...list('js', '.js'), ...list('css', '.css')];
  const found = files.flatMap(f => read(f).split('\n')
    .map((line, i) => ({ where: `${f}:${i + 1}`, line }))
    .filter(x => SYMBOLS.test(x.line) && !CHAT_FORMAT.test(x.line))
    .map(x => `${x.where} ${x.line.trim().slice(0, 80)}`));
  assert.deepEqual(found, []);
});

test('ogni variabile --mp-… usata è definita', () => {
  const css = list('css', '.css').map(read).join('\n');
  const all = css + read('index.html') + list('js', '.js').map(read).join('\n');
  const defined = new Set([...css.matchAll(/(--mp-[a-z-]+)\s*:/g)].map(m => m[1]));
  const missing = [...new Set([...all.matchAll(/var\((--mp-[a-z-]+)/g)].map(m => m[1]))].filter(v => !defined.has(v));
  assert.deepEqual(missing, []);
});
