'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { version } = JSON.parse(read('package.json'));
const html = read('index.html');
const sw = read('sw.js');

test('la versione è la stessa in tutti i file', () => {
  assert.equal(JSON.parse(read('manifest.json')).version, version);
  const lock = JSON.parse(read('package-lock.json'));
  assert.deepEqual([lock.version, lock.packages[''].version], [version, version]);
  assert.ok(sw.includes(`const VERSION = '${version}';`));
  assert.ok(read('README.md').includes(`Release-v${version}-`));
  assert.ok(read('CHANGELOG.md').includes(`## [v${version}]`));
});

test('ogni file della pagina ha la versione nell\'indirizzo ed è scaricato per l\'uso offline', () => {
  const local = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(local.length >= 13);
  local.forEach(url => {
    const [file, query] = url.split('?');
    assert.equal(query, 'v=' + version, url);
    assert.ok(sw.includes(`'./${file}?v=' + VERSION`), file + ' manca in sw.js');
  });
});

test('il README riporta la versione di minipad e di ogni libreria della pagina', () => {
  const readme = read('README.md');
  assert.ok(readme.includes(`\nminipad ${version}`.replace('\n', readme.includes('\r\n') ? '\r\n' : '\n')));
  const libs = new Map([...html.matchAll(/https:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/([\w.-]+)@([\d.]+)\//g)].map(m => [m[1], m[2]]));
  const table = new Map([...readme.matchAll(/^\| \[([^\]]+)\]\([^)]+\) \| ([\d.]+) \|/gm)].map(m => [m[1].toLowerCase(), m[2]]));
  assert.ok(libs.size >= 10);
  assert.deepEqual([...table].sort(), [...libs].sort());
});
