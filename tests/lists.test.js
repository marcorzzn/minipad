'use strict';
// Caselle cliccabili nell'anteprima e Invio negli elenchi.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDisk, openApp } = require('./helpers/app.js');
const { env } = require('./helpers/env.js');

const FENCE = '```';
/** Anteprima con le librerie vere e un editor ridotto alle due funzioni che servono. */
function preview(text) {
  const window = env();
  const cm = {
    lines: text.split('\n'),
    getLine(n) { return this.lines[n]; },
    replaceRange(t, from, to) {
      this.lines[from.line] = this.lines[from.line].slice(0, from.ch) + t + this.lines[from.line].slice(to.ch);
    }
  };
  window.easyMDE = { codemirror: cm };
  window.MiniPadPreview.updatePreviewWithContent('');
  window.MiniPadPreview.updatePreviewWithContent(text);
  return { window, cm };
}
const boxes = (app) => [...app.window.document.querySelectorAll('#preview-content input.mp-task')];
const value = (app) => app.cm.lines.join('\n');

test('ogni casella cambia solo la sua riga, anche tra righe uguali, codice e citazioni', () => {
  const text = ['- [ ] uguale', '- [x] $x^2$', '  - [ ] annidata', '', '1. [ ] numero', '', FENCE, '- [ ] uguale', FENCE, '',
    'testo', '', '    - [ ] codice rientrato', '', '> - [X] citata', '', '- [ ] uguale', '', '- [ ] larga'].join('\n');
  const rows = [0, 1, 2, 4, 14, 16, 18];
  const app = preview(text);
  assert.equal(boxes(app).length, rows.length);
  for (let i = 0; i < rows.length; i++) {
    const before = value(app).split('\n');
    const was = boxes(app)[i].checked;
    boxes(app)[i].click();
    const changed = value(app).split('\n').flatMap((l, k) => l === before[k] ? [] : [k]);
    assert.deepEqual(changed, [rows[i]]);
    assert.equal(boxes(app)[i].checked, !was);
  }
  for (const b of boxes(app)) b.click();
  assert.equal(value(app), text.replace('[X]', '[x]'));
});

test('se il testo non corrisponde più la nota resta intatta e la casella torna com\'era', () => {
  const app = preview('- [ ] uno');
  app.cm.lines = ['- [ ] altro'];
  boxes(app)[0].click();
  assert.equal(value(app), '- [ ] altro');
  assert.equal(boxes(app)[0].checked, false);
});

test('fuori dall\'anteprima le caselle restano ferme', () => {
  const app = preview('- [ ] uno');
  assert.equal(boxes(app)[0].disabled, false);
  assert.match(app.window.MiniPadPreview.renderToHTML('- [ ] uno'), /<input[^>]*disabled/);
});

/** Preme Invio in fondo al testo. Restituisce il nuovo testo, o null se fa tutto EasyMDE. */
async function enter(text, fenced = false) {
  const app = await openApp(createDisk());
  app.window.__text = text;
  app.window.__fenced = fenced;
  return app.run(`(() => {
    const lines = __text.split('\\n'), line = lines.length - 1;
    let out = __text;
    class CM {
      static innerMode() { return { state: { fencedEndRE: __fenced || null } }; }
      getCursor() { return { line, ch: lines[line].length }; }
      getLine(n) { return lines[n]; }
      listSelections() { return [1]; }
      somethingSelected() { return false; }
      getMode() {} getStateAfter() {}
      operation(fn) { fn(); }
      execCommand() { out += '\\n<EasyMDE>'; }
      replaceSelection(t) { out += t; }
      replaceRange(t) { out = [...lines.slice(0, line), t].join('\\n'); }
    }
    CM.Pass = 'pass';
    return continueList(new CM()) === 'pass' ? null : out;
  })()`);
}

test('Invio corregge solo i casi che EasyMDE sbaglia', async () => {
  for (const text of ['testo', '- a', '- [x] a', '1. a', '- a\n- ', '> a', '---']) assert.equal(await enter(text), null, text);
  assert.equal(await enter('- [X] a', true), null);
  assert.equal(await enter('- [X] a'), '- [X] a\n<EasyMDE>[ ] ');
  assert.equal(await enter('1. [x] a'), '1. [x] a\n<EasyMDE>[ ] ');
  assert.equal(await enter('> - a'), '> - a\n<EasyMDE>- ');
  assert.equal(await enter('> 1. [ ] a'), '> 1. [ ] a\n<EasyMDE>2. [ ] ');
});

test('una voce annidata vuota torna al livello sopra', async () => {
  assert.equal(await enter('- a\n  - '), '- a\n- ');
  assert.equal(await enter('1. a\n   - '), '1. a\n2. ');
  assert.equal(await enter('- [x] a\n\t- [ ] '), '- [x] a\n- [ ] ');
  assert.equal(await enter('- a\n  - b\n    - '), '- a\n  - b\n  - ');
});

test('dentro una formula Invio non aggiunge trattini', async () => {
  assert.equal(await enter('$$\n- 2x'), '$$\n- 2x\n');
  assert.equal(await enter('$$\nx\n$$\n- a'), null);
});
