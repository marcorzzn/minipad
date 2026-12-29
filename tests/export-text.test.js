'use strict';
// Esportazione .tex e .txt: il testo e le formule arrivano interi e il .tex si può compilare.
const test = require('node:test');
const assert = require('node:assert/strict');
const { env } = require('./helpers/env');

const w = env();
const E = w.MiniPadExport;
const tex = (md) => E.markdownToLatex(md);

async function exported(fnName, md, name = 'nota') {
  const blobs = [];
  const saved = [w.URL.createObjectURL, w.HTMLAnchorElement.prototype.click];
  w.URL.createObjectURL = (b) => { blobs.push(b); return 'blob:test'; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {};
  try { E[fnName](md, name); } finally {
    [w.URL.createObjectURL, w.HTMLAnchorElement.prototype.click] = saved;
  }
  return blobs[0].text();
}
const texFile = (md) => exported('exportLaTeX', md);
const txt = (md) => exported('exportTxt', md);
const squeeze = (s) => s.replace(/\s+/g, ' ').trim();

/** Ambienti chiusi nell'ordine giusto e nessun carattere speciale libero nel testo. */
function assertCompilable(out) {
  const text = out.replace(/\\begin\{verbatim\}[\s\S]*?\\end\{verbatim\}/g, '');
  const stack = [];
  for (const m of text.matchAll(/\\(begin|end)\{(\w+)\}/g)) {
    if (m[1] === 'begin') stack.push(m[2]);
    else assert.equal(stack.pop(), m[2], out);
  }
  assert.deepEqual(stack, [], out);
  const prose = text.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, '').replace(/\\begin\{tabular\}[\s\S]*?\\end\{tabular\}/g, (t) => t.replace(/ & /g, ' '));
  assert.doesNotMatch(prose, /(?<!\\)[&%$#_]/, out);
}

test('formule che iniziano con un numero restano formule, i prezzi restano prezzi', async () => {
  const md = 'Se $5 + x$ e $2^n$ e $0 < x$ allora $10$ costa $5 oppure $19,99.';
  const out = tex(md);
  for (const f of ['5 + x', '2^n', '0 < x']) assert.ok(out.includes(`\\(${f}\\)`), out);
  assert.ok(out.includes('costa \\$5 oppure \\$19,99.'), out);
  assertCompilable(out);
  const t = await txt(md);
  for (const f of ['$5 + x$', '$2^n$', '$0 < x$', 'costa $5 oppure $19,99.']) assert.ok(t.includes(f), t);
});

test('i segni < e > nelle formule e nel codice non spariscono', async () => {
  const md = 'Se $a<b$ e $c>d$ usa `<div>` qui.\n\n$$x<y, z>w$$';
  const f = await texFile(md);
  assert.ok(f.includes('\\(a<b\\) e \\(c>d\\) usa \\texttt{<div>} qui.'), f);
  assert.ok(f.includes('x<y, z>w'), f);
  const t = await txt(md);
  assert.ok(t.includes('$a<b$ e $c>d$ usa <div> qui.') && t.includes('$$x<y, z>w$$'), t);
});

test('.tex: caratteri speciali protetti una volta sola', () => {
  const out = tex('nome\\_var, a\\&b, 10\\%, x_y, A & B, 50%, 5$ soli');
  assert.ok(out.includes('nome\\_var, a\\&b, 10\\%, x\\_y, A \\& B, 50\\%, 5\\$ soli'), out);
  assertCompilable(out);
});

test('.tex: tabelle con _ e righe più corte o più lunghe', () => {
  const out = tex('| nome_var | costo |\n|---|--:|\n| a_b | 5% |\n| solo |\n| x | y | z |');
  assert.ok(out.includes('nome\\_var & costo'), out);
  assert.ok(out.includes('a\\_b & 5\\%'), out);
  for (const row of out.match(/^.*\\\\$/gm)) assert.equal(row.split(' & ').length, 2, row);
  assertCompilable(out);
});

test('immagini: descrizione leggibile, niente dati della foto nel testo', async () => {
  const md = 'Vedi ![grafico_1](https://esempio.it/a_b.png) e ![foto](data:image/png;base64,AAAA) e [sito](https://esempio.it).';
  const out = tex(md);
  assert.doesNotMatch(out, /!\\href|!\[|base64/);
  assert.match(out, /\\href\{https:\/\/esempio\.it\/a\\_b\.png\}\{.*grafico\\_1/);
  assert.ok(out.includes('foto') && out.includes('\\href{https://esempio.it}{sito}'), out);
  assertCompilable(out);
  const t = await txt(md);
  assert.doesNotMatch(t, /!|base64/);
  assert.ok(t.includes('grafico_1') && t.includes('https://esempio.it/a_b.png') && t.includes('sito (https://esempio.it)'), t);
});

test('.tex: righe di continuazione e paragrafi restano nella loro voce', () => {
  const out = squeeze(tex('- uno\n  continua\n- due\n\n  altro paragrafo\n- tre\n\nFine.'));
  assert.equal(out, '\\begin{itemize} \\item uno continua \\item due altro paragrafo \\item tre \\end{itemize} Fine.');
});

test('.tex: liste miste mantengono annidamento e tipo', () => {
  const out = tex('1. primo\n   - a\n   - b\n2. secondo\n   1. x\n- [x] fatto\n- [ ] da fare');
  assert.equal(squeeze(out), '\\begin{enumerate} \\item primo \\begin{itemize} \\item a \\item b \\end{itemize} \\item secondo ' +
    '\\begin{enumerate} \\item x \\end{enumerate} \\end{enumerate} ' +
    '\\begin{itemize} \\item[\\(\\boxtimes\\)] fatto \\item[\\(\\square\\)] da fare \\end{itemize}');
  assertCompilable(out);
});

test('.tex: formule e codice dentro una voce non spezzano la lista', () => {
  const out = tex('1. formula\n   $$\n   x^2\n   $$\n2. codice\n   ```js\n   a_b\n   ```\n3. fine');
  assert.equal((out.match(/\\begin\{enumerate\}/g) || []).length, 1, out);
  assert.equal((out.match(/\\item /g) || []).length, 3, out);
  assertCompilable(out);
});

test('.tex: la numerazione riprende dal numero giusto e le parentesi quadre non diventano etichette', () => {
  const out = tex('1. uno\n\nTesto.\n\n2. due\n3. [nota] tre\n\nNel\n1998. Bello');
  assert.ok(out.includes('\\setcounter{enumi}{1}'), out);
  assert.ok(out.includes('\\item {[}nota] tre'), out);
  assert.ok(out.includes('Nel\n1998. Bello'), out);
  assertCompilable(out);
});

test('.tex: lista dentro una citazione e titolo subito dopo una lista', () => {
  const out = tex('> - a\n> - b\n\n- c\n# Titolo\n- d');
  assertCompilable(out);
  assert.match(squeeze(out), /\\item c \\end\{itemize\} \\section\*\{Titolo\} \\begin\{itemize\} \\item d/);
});

test('.txt: i salti pagina nel codice restano, quelli nel testo diventano una riga', async () => {
  const t = await txt('Uno\n\n\\pagebreak\n\nDue `\\pagebreak`\n\n```latex\n\\pagebreak\necho \\$HOME\n```');
  assert.equal((t.match(/^-{20}$/gm) || []).length, 1, t);
  assert.ok(t.includes('Due \\pagebreak') && t.includes('\\pagebreak\necho \\$HOME'), t);
});

test('.txt: rientri delle liste ed escape', async () => {
  const t = await txt('- a\n  - b\n\nnome\\_var e \\*stella\\* e ``a ` b``');
  assert.ok(t.includes('• a\n  • b'), t);
  assert.ok(t.includes('nome_var e *stella* e a ` b'), t);
});

test('.tex: il titolo della nota con _ resta intero', async () => {
  assert.ok((await exported('exportLaTeX', 'ciao', 'appunti_1')).includes('\\title{appunti\\_1}'));
});

test('link con parentesi nell\'indirizzo e parentesi quadre prima del link', async () => {
  const md = '[nota] e [limite](https://it.wikipedia.org/wiki/Limite_(matematica) "titolo") fine';
  assert.ok(tex(md).includes('[nota] e \\href{https://it.wikipedia.org/wiki/Limite\\_(matematica)}{limite} fine'), tex(md));
  assert.ok((await txt(md)).includes('[nota] e limite (https://it.wikipedia.org/wiki/Limite_(matematica)) fine'));
});
