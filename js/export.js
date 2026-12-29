/**
 * MiniPad Export v1.6.1.3
 * Pipeline di esportazione completa: Markdown, HTML, LaTeX, TXT, PDF vettoriale e Stampa
 *
 * Changelog v1.5.5:
 *   - Delimitatori con trattino finale (MP-{rid}-{TYPE}-{index}-) per evitare index bleed
 *   - Estrazione preventiva valute grezze ($5,00, $19,99) ed escapate prima delle formule math
 *   - Supporto link \href, grassetto, corsivo e barrato nelle celle delle tabelle LaTeX
 *   - Gestione ricorsiva blockquote annidati (> >) e righe vuote quote in LaTeX
 *   - Conversione stili HTML inline in LaTeX (\textcolor, \colorbox, \uline, \textsuperscript, \textsubscript)
 *   - Supporto salti pagina manuali: <div class="page-break"></div> -> \clearpage in LaTeX
 *   - Fix export TXT: preservata numerazione liste ordinate, rimossi tag HTML e placeholder
 *   - Modale impostazioni stampa e PDF (margini, font size, orientamento, regole anti-spezzamento)
 */
window.MiniPadExport = (function () {
  // Mermaid per le pagine esportate e stampate: stessa versione e impronta di index.html
  const MERMAID_SCRIPTS = `<script>
      if (!Array.prototype.at) Array.prototype.at = function (n) { n = Math.trunc(n) || 0; return this[n < 0 ? n + this.length : n]; };
      if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
<\/script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.min.js" integrity="sha384-z0cuOi4jvuyyFKlaE/uufTDT1IuX+FasUgwIYWcQpTQbzihEruzZs4waB7YMxREO" crossorigin="anonymous"><\/script>`;

  const LATEX_ESCAPE = {
    '\\': '\\textbackslash{}',
    '&': '\\&',
    '%': '\\%',
    '$': '\\$',
    '#': '\\#',
    '_': '\\_',
    '{': '\\{',
    '}': '\\}',
    '~': '\\textasciitilde{}',
    '^': '\\textasciicircum{}'
  };

  function escapeLatexText(s) {
    return String(s || '').replace(/[\\&%$#_{}~^]/g, (c) => LATEX_ESCAPE[c]);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeFilename(name) {
    return String(name || 'minipad')
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 120) || 'minipad';
  }

  /** Stessa normalizzazione conservativa dell'anteprima: l'export rispecchia ciò che si vede. */
  function normalizeForExport(content) {
    const md = String(content || '');
    if (typeof MiniPadSmartPaste !== 'undefined' && typeof MiniPadSmartPaste.normalizeForRender === 'function') {
      return MiniPadSmartPaste.normalizeForRender(md);
    }
    return md;
  }

  /** Sostituisce i blocchi fenced con il parser condiviso (fallback: regex storica). */
  function replaceFenced(md, fn) {
    if (typeof MiniPadSmartPaste !== 'undefined' && typeof MiniPadSmartPaste.replaceFencedBlocks === 'function') {
      return MiniPadSmartPaste.replaceFencedBlocks(md, fn);
    }
    return md.replace(/```([\w-]*)\n?([\s\S]*?)```/g, (raw, lang, code) => fn({ lang, code: code.replace(/\n$/, ''), raw }));
  }

  function generateRenderId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return 'r' + crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    }
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ============================================================
     Estrazione protetta (condivisa da TeX e TXT)
     ============================================================ */
  // Gli indirizzi possono contenere parentesi, come .../wiki/Limite_(matematica)
  const IMAGE_RX = /!\[([^\]\n]*)\]\(\s*<?([^\s()<>]*(?:\([^\s()]*\)[^\s()<>]*)*)>?(?:\s+"[^"\n]*")?\s*\)/g;
  const LINK_RX = /\[((?:\{\]\}|[^\]\n])+)\]\(([^()\n]*(?:\([^()\n]*\)[^()\n]*)*)\)/g;

  /** Un'immagine diventa la sua descrizione, più l'indirizzo se è sul web (mai i dati della foto). */
  function imageInfo(alt, url) {
    const word = typeof tr === 'function' ? tr('Immagine') : 'Immagine';
    const name = alt.replace(/\\([!-/:-@[-`{-~])/g, '$1').trim();
    return { label: `[${word}${name ? ': ' + name : ''}]`, url: /^https?:/i.test(url) ? url : '' };
  }

  /** Mette da parte le formule $$...$$ su una riga propria, dentro la stessa voce di lista o citazione. */
  function extractBlockMath(md, store) {
    return md.replace(/\$\$([\s\S]*?)\$\$/g, (whole, m, pos, all) => {
      const before = all.slice(all.lastIndexOf('\n', pos - 1) + 1, pos);
      const quoted = /^[ \t]*>/.test(before);
      const lead = quoted ? '> ' : ' '.repeat(before.match(/^[ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)*/)[0].length);
      const tex = quoted ? m.replace(/^[ \t]*>[ \t]?/gm, '') : m;
      const lineEnds = /^[ \t]*(?:\n|$)/.test(all.slice(pos + whole.length, pos + whole.length + 80));
      return `\n\n${lead}${store(tex.trim())}\n\n${lineEnds ? '' : lead}`;
    });
  }

  function extractProtected(md, rid) {
    const codeBlocks = [];
    const maths = [];
    const currencies = [];
    const images = [];

    md = normalizeForExport(md);

    // 1. Fenced code PRIMA di tutto (``` e ~~~, fence annidati, blocchi indentati)
    md = replaceFenced(md, ({ lang, code, raw }) => {
      codeBlocks.push({ lang, code, inline: false });
      return `\n\n${raw.match(/^[ \t]*/)[0]}MP-${rid}-CODE-${codeBlocks.length - 1}-\n\n`;
    });

    // 2. Inline code con fence multipli (PRIMA dei singoli)
    md = md.replace(/(`{2,})((?:[^`]|`(?![`]))*?)\1/g, (_, fence, code) => {
      if (code.length >= 2 && code.startsWith(' ') && code.endsWith(' ') && code.trim()) {
        code = code.slice(1, -1);
      }
      codeBlocks.push({ lang: '', code, inline: true });
      return `MP-${rid}-ICODE-${codeBlocks.length - 1}-`;
    });

    // 3. Inline code con fence singoli
    md = md.replace(/`([^`\n]+)`/g, (_, code) => {
      codeBlocks.push({ lang: '', code, inline: true });
      return `MP-${rid}-ICODE-${codeBlocks.length - 1}-`;
    });

    // 4. Immagini, poi valute \$N (normalizeForExport ha già riconosciuto i prezzi scritti $N)
    md = md.replace(IMAGE_RX, (_, alt, url) => {
      images.push(imageInfo(alt, url));
      return `MP-${rid}-IMG-${images.length - 1}-`;
    });
    md = md.replace(/\\\$(\d[\d.,]*)/g, (_, amount) => {
      currencies.push(amount);
      return `MP-${rid}-CUR-${currencies.length - 1}-`;
    });

    // 5. Math block $$...$$
    md = extractBlockMath(md, (tex) => {
      maths.push({ block: true, tex });
      return `MP-${rid}-MATH-${maths.length - 1}-`;
    });

    // 6. Math inline $...$ (escluso \$ escapato)
    md = md.replace(/(?<![\\$])\$(?!\$)([^$\n]+?)\$(?!\$)/g, (_, m) => {
      maths.push({ block: false, tex: m.trim() });
      return `MP-${rid}-MATH-${maths.length - 1}-`;
    });

    // 7. Escape Markdown nel testo (\[ \] \* \_ \# ...) → carattere letterale in LaTeX.
    //    Senza questo, "\[1\]" verrebbe interpretato da LaTeX come formula display.
    const MD_ESC_TO_LATEX = {
      '\\': '\\textbackslash{}', '[': '{[}', ']': '{]}', '*': '{\\textasteriskcentered}', '_': '\\_',
      '#': '\\#', '%': '\\%', '&': '\\&', '{': '\\{', '}': '\\}', '`': '\\textasciigrave{}',
      '~': '\\textasciitilde{}', '^': '\\textasciicircum{}', '|': '\\textbar{}',
      '<': '\\textless{}', '>': '\\textgreater{}', '$': '\\$'
    };
    md = md.replace(/\\([!-/:-@[-`{-~])/g, (_, ch) => MD_ESC_TO_LATEX[ch] || ch);

    return { md, codeBlocks, maths, currencies, images, rid };
  }

  /* ============================================================
     Helper LaTeX
     ============================================================ */
  function stripEmoji(s) {
    return String(s || '').replace(
      /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu,
      ''
    ).replace(/<\/?[a-zA-Z][^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  /** Protegge i caratteri riservati, tranne quelli già protetti. */
  function escapeFreeText(s) {
    return s
      .replace(/(?<!\\)[&%_#$]/g, '\\$&')
      .replace(/~/g, '\\textasciitilde{}')
      .replace(/\^/g, '\\textasciicircum{}');
  }

  function convertCell(c) {
    // 1. Link [text](url) -> \href{cleanUrl}{text}
    let out = String(c || '').replace(LINK_RX, (_, text, url) => {
      const cleanUrl = url.replace(/\s+"[^"]*"$/, '').trim();
      return `\\href{${cleanUrl}}{${text}}`;
    });
    // 2. Bold / Italic / Strike
    out = out.replace(/\*\*(.+?)\*\*/g, '\\textbf{$1}')
             .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1\\textit{$2}')
             .replace(/~~(.+?)~~/g, '\\sout{$1}');
    // 3. Tag HTML via, caratteri riservati protetti
    return escapeFreeText(out.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?[a-zA-Z][^>]*>/g, ''));
  }

  const LIST_ITEM = /^([ \t]*)([-*+]|\d{1,9}[.)])[ \t]+(.*)$/;
  const LATEX_BLOCK = /^[ \t]*\\(?:begin|end|(?:sub)*section|(?:sub)?paragraph|bigskip|clearpage)\b/;

  /** Liste Markdown → itemize/enumerate, riga per riga: annidate, miste, con caselle e più paragrafi. */
  function convertLists(text) {
    const out = [];
    const stack = []; // liste aperte: { indent, env }
    let blank = false; // riga vuota in sospeso
    let prev = '';
    const width = (ws) => ws.replace(/\t/g, '    ').length;
    const top = () => stack[stack.length - 1];
    const close = () => out.push(`\\end{${stack.pop().env}}`);
    const closeAll = () => { while (stack.length) close(); };
    const depth = (env) => stack.filter((l) => l.env === env).length;

    const open = (indent, env, number) => {
      out.push(`\\begin{${env}}`);
      stack.push({ indent, env });
      if (env === 'enumerate' && number !== 1) {
        out.push(`\\setcounter{enum${['i', 'ii', 'iii', 'iv'][depth(env) - 1]}}{${number - 1}}`);
      }
    };

    for (const line of text.split('\n')) {
      if (!line.trim()) {
        if (stack.length) blank = true; else out.push(line);
        prev = '';
        continue;
      }
      const item = line.match(LIST_ITEM);
      const number = item && /^\d/.test(item[2]) ? parseInt(item[2], 10) : null;
      // "Nel\n1998. ..." è una frase: a metà paragrafo una lista numerata comincia solo da 1
      const isItem = item && (stack.length || number === null || number === 1 || !prev || LATEX_BLOCK.test(prev));
      const indent = width(line.match(/^[ \t]*/)[0]);

      if (isItem) {
        const env = number === null ? 'itemize' : 'enumerate';
        while (stack.length > 1 && indent < top().indent && indent < stack[stack.length - 2].indent + 2) close();
        if (!stack.length) {
          open(indent, env, number);
        } else if (indent >= top().indent + 2) {
          if (depth(env) < 4) open(indent, env, number); // LaTeX accetta al massimo 4 livelli per tipo
        } else if (top().env !== env) {
          const at = top().indent;
          close();
          if (depth(env) < 4) open(at, env, number);
        }
        const task = item[3].match(/^\[([ xX])\][ \t]+(.*)$/);
        out.push(task
          ? `\\item[${task[1] === ' ' ? '\\(\\square\\)' : '\\(\\boxtimes\\)'}] ${task[2]}`
          : `\\item ${item[3]}`);
      } else if (stack.length && !LATEX_BLOCK.test(line) && (!blank || indent >= stack[0].indent + 2)) {
        if (blank) {
          while (stack.length > 1 && indent < top().indent + 2) close();
          out.push('');
        }
        out.push(line.trim());
      } else {
        closeAll();
        if (blank) out.push('');
        out.push(line);
      }
      blank = false;
      prev = line;
    }
    closeAll();
    return out.join('\n');
  }

  function convertBlockquote(block) {
    const lines = block.split('\n').map((l) => l.replace(/^>\s?/, ''));
    const innerText = lines.join('\n');
    const processed = innerText.replace(/(?:^|\n)((?:>[^\n]*\n?)+)/g, (nested) => {
      return convertBlockquote(nested.trim());
    });
    return `\n\\begin{quote}\n${processed.trim()}\n\\end{quote}\n`;
  }

  /* ============================================================
     Markdown → LaTeX
     ============================================================ */
  function markdownToLatex(md) {
    const rid = generateRenderId();
    const { md: prot, codeBlocks, maths, currencies, images } = extractProtected(md, rid);
    const tables = [];

    // Salto pagina manuale (incluso \pagebreak, <!-- pagebreak -->, ---pagebreak---)
    let body = prot
      .replace(/^[ \t]*(?:\\pagebreak|<!--\s*pagebreak\s*-->|---pagebreak---|===pagebreak===)[ \t]*$/gim, '\n\\clearpage\n')
      .replace(/<div\s+class=["']page-break["']\s*><\/div>/gi, '\n\\clearpage\n')
      .replace(/^[ \t]*\\+[ \t]*$/gm, '');

    // Tabelle Markdown → tabular
    body = body.replace(/(?:^|\n)((?:\|.+\|\n?)+)/g, (block) => {
      const lines = block.trim().split('\n').filter((r) => r.trim());
      if (lines.length < 2) return block;
      const parseRow = (r) => r.split('|').slice(1, -1).map((c) => c.trim());
      const header = parseRow(lines[0]);
      const sep = parseRow(lines[1]) || [];
      const bodyRows = lines.slice(2).map(parseRow);
      const spec = header.map((_, i) => {
        const s = sep[i] || '';
        if (/^:-+:$/.test(s)) return 'c';
        if (/^-+:$/.test(s)) return 'r';
        return 'l';
      }).join('');
      let tex = `\n\\begin{center}\n\\begin{tabular}{${spec}}\n\\hline\n`;
      tex += header.map(convertCell).join(' & ') + ' \\\\\n\\hline\n';
      for (const row of bodyRows) {
        tex += header.map((_, i) => convertCell(row[i])).join(' & ') + ' \\\\\n';
      }
      tex += '\\hline\n\\end{tabular}\n\\end{center}\n';
      tables.push(tex);
      return `\n\nMP-${rid}-TAB-${tables.length - 1}-\n\n`;
    });

    // Intestazioni con rimozione emoji ed HTML
    body = body
      .replace(/^###### (.+)$/gm, (_, t) => `\\paragraph{${stripEmoji(t)}}`)
      .replace(/^##### (.+)$/gm, (_, t) => `\\subparagraph{${stripEmoji(t)}}`)
      .replace(/^#### (.+)$/gm, (_, t) => `\\subsubsection{${stripEmoji(t)}}`)
      .replace(/^### (.+)$/gm, (_, t) => `\\subsection{${stripEmoji(t)}}`)
      .replace(/^## (.+)$/gm, (_, t) => `\\section{${stripEmoji(t)}}`)
      .replace(/^# (.+)$/gm, (_, t) => `\\section*{${stripEmoji(t)}}`)
      .replace(/^---+$/gm, '\\bigskip\\hrule\\bigskip');

    // Blockquote (inclusi livelli annidati e righe vuote >)
    body = body.replace(/(?:^|\n)((?:>[^\n]*\n?)+)/g, (match) => {
      return convertBlockquote(match.trim());
    });

    body = convertLists(body);

    // Formattazione inline HTML supportata
    body = body
      .replace(/<span\s+style=["']color:\s*#?([0-9a-fA-F]{6})["']>([^<]+)<\/span>/gi, '\\textcolor[HTML]{$1}{$2}')
      .replace(/<span\s+style=["']background-color:\s*#?([0-9a-fA-F]{6})["']>([^<]+)<\/span>/gi, '\\colorbox[HTML]{$1}{$2}')
      .replace(/<u>([^<]+)<\/u>/gi, '\\uline{$1}')
      .replace(/<sup>([^<]+)<\/sup>/gi, '\\textsuperscript{$1}')
      .replace(/<sub>([^<]+)<\/sub>/gi, '\\textsubscript{$1}')
      .replace(/<\/?[a-zA-Z][^>]*>/g, ''); // strip altri tag HTML spuri

    // Strikethrough, grassetto, corsivo, link
    body = body
      .replace(/~~(.+?)~~/g, '\\sout{$1}')
      .replace(/\*\*(.+?)\*\*/g, '\\textbf{$1}')
      .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1\\textit{$2}')
      .replace(LINK_RX, (_, text, url) => {
        const cleanUrl = url.replace(/\s+"[^"]*"$/, '').trim();
        return `\\href{${cleanUrl}}{${text}}`;
      })
      .replace(/^(\\item )\[/gm, '$1{[}'); // "[" subito dopo \item sarebbe un'etichetta

    // Escape del testo libero (SOLO fuori da placeholder, preservando i comandi LaTeX)
    const placeholderRe = new RegExp(`MP-${rid}-(CODE|ICODE|MATH|CUR|TAB|IMG)-(\\d+)-`, 'g');
    const parts = body.split(placeholderRe);
    let escaped = '';
    for (let i = 0; i < parts.length; i++) {
      if (i % 3 === 0) {
        escaped += escapeFreeText(parts[i]);
      } else {
        escaped += `MP-${rid}-${parts[i]}-${parts[i + 1]}-`;
        i += 1;
      }
    }

    // Re-inject tabelle
    escaped = escaped.replace(
      new RegExp(`MP-${rid}-TAB-(\\d+)-`, 'g'),
      (_, i) => tables[+i]
    );

    // Re-inject immagini
    escaped = escaped.replace(
      new RegExp(`MP-${rid}-IMG-(\\d+)-`, 'g'),
      (_, i) => {
        const { label, url } = images[+i];
        const text = escapeLatexText(label).replace('[', '{[}').replace(/\]$/, '{]}');
        return url ? `\\href{${url.replace(/(?<!\\)[&%_#$]/g, '\\$&')}}{${text}}` : text;
      }
    );

    // Re-inject valute
    escaped = escaped.replace(
      new RegExp(`MP-${rid}-CUR-(\\d+)-`, 'g'),
      (_, i) => `\\$${currencies[+i]}`
    );

    // Re-inject formule KaTeX/LaTeX
    escaped = escaped.replace(
      new RegExp(`MP-${rid}-MATH-(\\d+)-`, 'g'),
      (_, i) => {
        const m = maths[+i];
        return m.block ? `\n\\[\n${m.tex}\n\\]\n` : `\\(${m.tex}\\)`;
      }
    );

    // Re-inject codice blocco
    escaped = escaped.replace(
      new RegExp(`MP-${rid}-CODE-(\\d+)-`, 'g'),
      (_, i) => {
        const b = codeBlocks[+i];
        return `\n\\begin{verbatim}\n${b.code}\n\\end{verbatim}\n`;
      }
    );

    // Re-inject codice inline
    escaped = escaped.replace(
      new RegExp(`MP-${rid}-ICODE-(\\d+)-`, 'g'),
      (_, i) => {
        const b = codeBlocks[+i];
        const txt = b.code
          .replace(/\\/g, '\\textbackslash{}')
          .replace(/([&%$#_{}])/g, '\\$1')
          .replace(/~/g, '\\textasciitilde{}')
          .replace(/\^/g, '\\textasciicircum{}')
          .replace(/`/g, '\\textasciigrave{}');
        return `\\texttt{${txt}}`;
      }
    );

    return escaped;
  }

  /* ============================================================
     Export Markdown
     ============================================================ */
  function exportMarkdown(content, name) {
    const clean = normalizeForExport(content);
    const blob = new Blob([clean], { type: 'text/markdown;charset=utf-8' });
    download(blob, `${sanitizeFilename(name)}.md`);
  }

  /* ============================================================
     Export HTML standalone
     ============================================================ */
  function exportHTML(content, name) {
    const body = MiniPadPreview.renderToHTML(content, { anchors: true });
    const title = escapeHtml(name || 'minipad');
    const doc = `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css">
${MERMAID_SCRIPTS}
<style>
  :root { color-scheme: light dark; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
         max-width: 840px; margin: 2em auto; padding: 0 1.5em; line-height: 1.65; color: #222; }
  @media (prefers-color-scheme: dark) { body { color: #e6e6e6; background: #111; }
    pre, code { background: #1e1e1e !important; } }
  h1, h2, h3, h4 { margin-top: 1.4em; border-bottom: 1px solid #eee; padding-bottom: 6px; }
  pre { background: #f4f4f4; padding: 1em; border-radius: 6px; overflow-x: auto; }
  code { background: #f4f4f4; padding: .15em .35em; border-radius: 3px; font-size: .93em;
         font-family: Consolas, monospace; }
  pre code { background: transparent; padding: 0; }
  blockquote { border-left: 4px solid #0067c0; margin-left: 0; padding-left: 1em; color: #555; }
  img { max-width: 100%; border-radius: 4px; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #ccc; padding: .45em .8em; text-align: left; }
  th { background-color: rgba(0,0,0,0.04); }
  .mermaid { background: #fafafa; padding: 1em; border-radius: 6px; text-align: center; }
  .page-break { break-after: page !important; page-break-after: always !important; height: 0; margin: 0; padding: 0; }
  @media print {
    @page { size: A4; margin: 15mm; }
    .katex-mathml { display: none !important; }
    .katex-html { display: inline !important; }
    .katex-display, pre, table, blockquote, .mermaid { break-inside: avoid !important; page-break-inside: avoid !important; }
    h1, h2, h3, h4, h5, h6 { break-after: avoid !important; page-break-after: avoid !important; }
    thead { display: table-header-group !important; }
  }
</style>
</head>
<body>
${body}
<script>
  document.addEventListener('copy', ${MiniPadPreview.copyWithTex});
  (function () {
    async function renderMermaid() {
      if (typeof mermaid === 'undefined') return;
      try {
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict',
          htmlLabels: true, theme: 'default' });
        const nodes = document.querySelectorAll('pre.mermaid, .mermaid');
        if (nodes.length > 0) {
          if (typeof mermaid.run === 'function') {
            await mermaid.run({ nodes: Array.from(nodes) });
          } else {
            for (const node of nodes) {
              const id = 'm' + Math.random().toString(36).slice(2);
              const { svg } = await mermaid.render(id, node.textContent);
              node.innerHTML = svg;
            }
          }
        }
      } catch (e) { console.warn('Mermaid render fallito:', e); }
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', renderMermaid);
    } else { renderMermaid(); }
  })();
<\/script>
</body>
</html>`;
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    download(blob, `${sanitizeFilename(name)}.html`);
  }

  /* ============================================================
     Export LaTeX
     ============================================================ */
  /**
   * Pulizia del corpo LaTeX: rimuove emoji (pdflatex non le compila) e tag HTML residui,
   * ma conserva gli a-capo e non tocca il contenuto degli ambienti verbatim.
   */
  function sanitizeLatexBody(tex) {
    const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E6}-\u{1F1FF}\u{200D}]/gu;
    return String(tex || '').split(/(\\begin\{verbatim\}[\s\S]*?\\end\{verbatim\})/).map((part, i) => {
      if (i % 2 === 1) return part.replace(EMOJI, '');
      return part.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ').replace(/\n{4,}/g, '\n\n\n');
    }).join('');
  }

  function exportLaTeX(content, name) {
    const body = sanitizeLatexBody(markdownToLatex(content));
    const doc = `\\documentclass[11pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[italian]{babel}
\\usepackage{amsmath,amssymb,amsfonts}
\\usepackage{graphicx}
\\usepackage{hyperref}
\\usepackage{geometry}
\\usepackage{ulem}
\\usepackage{xcolor}
\\geometry{margin=2.5cm}
\\hypersetup{colorlinks=true,linkcolor=blue,urlcolor=blue}

\\title{${escapeLatexText(stripEmoji(name || 'minipad'))}}
\\author{}
\\date{\\today}

\\begin{document}
\\maketitle

${body}

\\end{document}
`;
    const blob = new Blob([doc], { type: 'application/x-tex;charset=utf-8' });
    download(blob, `${sanitizeFilename(name)}.tex`);
  }

  /* ============================================================
     Export TXT
     ============================================================ */
  function exportTxt(content, name) {
    const rid = generateRenderId();
    let text = normalizeForExport(content);

    const codeBlocks = [];
    const maths = [];
    // Code PRIMA di tutto
    text = replaceFenced(text, ({ code }) => {
      codeBlocks.push({ code, inline: false });
      return `\n\nMP-${rid}-CODE-${codeBlocks.length - 1}-\n\n`;
    });
    text = text.replace(/(`{2,})((?:[^`]|`(?![`]))*?)\1/g, (_, fence, code) => {
      if (code.length >= 2 && code.startsWith(' ') && code.endsWith(' ') && code.trim()) {
        code = code.slice(1, -1);
      }
      codeBlocks.push({ code, inline: true });
      return `MP-${rid}-ICODE-${codeBlocks.length - 1}-`;
    });
    text = text.replace(/`([^`\n]+)`/g, (_, code) => {
      codeBlocks.push({ code, inline: true });
      return `MP-${rid}-ICODE-${codeBlocks.length - 1}-`;
    });

    // Salto pagina -> separatore (dopo il codice, che resta com'è)
    text = text
      .replace(/^[ \t]*(?:\\pagebreak|<!--\s*pagebreak\s*-->|---pagebreak---|===pagebreak===)[ \t]*$/gim, '\n\n--------------------\n\n')
      .replace(/<div\s+class=["']page-break["']\s*><\/div>/gi, '\n\n--------------------\n\n');

    // Immagini -> descrizione (e indirizzo, se è sul web)
    text = text.replace(IMAGE_RX, (_, alt, url) => {
      const img = imageInfo(alt, url);
      return img.url ? `${img.label} (${img.url})` : img.label;
    });

    // Math (block preserva $$, inline preserva $)
    text = extractBlockMath(text, (tex) => {
      maths.push({ block: true, tex });
      return `MP-${rid}-MATH-${maths.length - 1}-`;
    });
    text = text.replace(/(?<![\\$])\$(?!\$)([^$\n]+?)\$(?!\$)/g, (_, m) => {
      maths.push({ block: false, tex: m.trim() });
      return `MP-${rid}-MATH-${maths.length - 1}-`;
    });

    // Caratteri con la barra davanti (\$ \* \_): da parte in area privata, per non scambiarli per Markdown
    text = text.replace(/\\([!-/:-@[-`{-~])/g, (_, ch) => String.fromCharCode(0xE100 + ch.charCodeAt(0)));

    // Markdown → plain
    text = text
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^>\s?/gm, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1$2')
      .replace(/~~(.+?)~~/g, '$1')
      .replace(LINK_RX, (_, t, u) => {
        const clean = u.replace(/\s+"[^"]*"$/, '').trim();
        return `${t} (${clean})`;
      })
      .replace(/^([ \t]*)[-*+][ \t]+/gm, '$1• ')
      .replace(/<\/?[a-zA-Z][^>]*>/g, ''); // strip tag HTML rimanenti

    text = text.replace(/[\uE121-\uE17E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xE100));

    // Restore formule e codice
    text = text.replace(
      new RegExp(`MP-${rid}-MATH-(\\d+)-`, 'g'),
      (_, i) => (maths[+i].block ? `$$${maths[+i].tex}$$` : `$${maths[+i].tex}$`)
    );
    text = text.replace(
      new RegExp(`MP-${rid}-CODE-(\\d+)-`, 'g'),
      (_, i) => `\n${codeBlocks[+i].code}\n`
    );
    text = text.replace(
      new RegExp(`MP-${rid}-ICODE-(\\d+)-`, 'g'),
      (_, i) => codeBlocks[+i].code
    );

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    download(blob, `${sanitizeFilename(name)}.txt`);
  }

  /* ============================================================
     Export PDF via html2pdf
     ============================================================ */
  async function exportPDF(content, name, options) {
    if (typeof html2pdf === 'undefined') {
      alert(tr('PDF non disponibile: un componente non è stato caricato. Puoi usare "Stampa / Salva PDF".'));
      return;
    }
    const opts = Object.assign({
      margins: 'normal',
      fontFamily: 'sans',
      fontSize: 'normal',
      lineHeight: 'normal',
      orientation: 'portrait',
      theme: 'clean',
      avoidBreaks: true,
      headerTitle: true,
      footerDate: true,
      h1Break: false
    }, options || {});

    const marginMap = {
      compact: [10, 10, 10, 10],
      normal: [15, 15, 15, 15],
      wide: [25, 25, 25, 25],
      zero: [6, 6, 6, 6]
    };
    const marginArr = marginMap[opts.margins] || [15, 15, 15, 15];
    const orient = opts.orientation === 'landscape' ? 'landscape' : 'portrait';

    const fontFamMap = {
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
      mono: 'Consolas, "SF Mono", Monaco, "Liberation Mono", monospace'
    };
    const fontScaleMap = {
      compact: '11px',
      normal: '12.5px',
      large: '14.5px'
    };
    const lineHMap = {
      compact: '1.4',
      normal: '1.6',
      relaxed: '1.85'
    };

    const holder = document.createElement('div');
    holder.className = 'mp-print-sheet theme-' + opts.theme + (orient === 'landscape' ? ' is-landscape' : '');
    holder.style.cssText =
      'background:#fff;color:#111;max-width:820px;padding:0;box-sizing:border-box;' +
      `font-family:${fontFamMap[opts.fontFamily] || fontFamMap.sans};` +
      `font-size:${fontScaleMap[opts.fontSize] || '12.5px'};` +
      `line-height:${lineHMap[opts.lineHeight] || '1.6'};`;

    const body = MiniPadPreview.renderToHTML(content);

    let html = '';
    if (opts.headerTitle) {
      html += `
        <div style="border-bottom:1px solid #ccc;padding-bottom:6px;margin-bottom:18px;display:flex;justify-content:space-between;font-size:0.85em;color:#666;">
          <strong>${escapeHtml(name || 'minipad')}</strong>
          <span>${new Date().toLocaleDateString(uiLocale())}</span>
        </div>
      `;
    }

    html += `<div class="mp-print-sheet-content ${opts.h1Break ? 'h1-break-active' : ''}">${body}</div>`;

    if (opts.footerDate) {
      html += `
        <div style="border-top:1px solid #ccc;padding-top:6px;margin-top:24px;display:flex;justify-content:space-between;font-size:0.8em;color:#777;">
          <span>minipad — ${tr('Documento esportato')}</span>
          <span>${new Date().toLocaleDateString(uiLocale())} ${new Date().toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      `;
    }

    holder.innerHTML = html;
    // Nel PDF, che è un'immagine, il testo nascosto delle formule comparirebbe due volte
    holder.querySelectorAll('.katex-mathml').forEach(el => el.remove());
    document.body.appendChild(holder);

    if (opts.avoidBreaks) {
      const breakAvoidNodes = holder.querySelectorAll('.katex-display, pre, table, blockquote, .mermaid');
      breakAvoidNodes.forEach(node => {
        node.style.breakInside = 'avoid';
        node.style.pageBreakInside = 'avoid';
      });
    }

    const mermaidNodes = holder.querySelectorAll('.mermaid');
    if (typeof mermaid !== 'undefined' && mermaidNodes.length) {
      try {
        await mermaid.run({ nodes: Array.from(mermaidNodes) });
      } catch (e) { console.warn(e); }
    }

    try {
      await html2pdf().set({
        margin: marginArr,
        filename: `${sanitizeFilename(name)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: orient },
        pagebreak: { mode: ['css', 'legacy'] }
      }).from(holder).save();
    } catch (e) {
      console.error('[Export] PDF fallito', e);
      alert(tr("Errore durante l'esportazione PDF:") + ' ' + e.message);
    } finally {
      if (holder.parentNode) document.body.removeChild(holder);
    }
  }

  /* ============================================================
     Stampa avanzata e PDF Vettoriale nativo
     ============================================================ */
  function printDocument(content, name, options) {
    const opts = Object.assign({
      margins: 'normal',
      fontFamily: 'sans',
      fontSize: 'normal',
      lineHeight: 'normal',
      orientation: 'portrait',
      theme: 'clean',
      avoidBreaks: true,
      headerTitle: true,
      footerDate: true,
      h1Break: false
    }, options || {});

    const marginMap = {
      compact: '10mm',
      normal: '15mm',
      wide: '25mm',
      zero: '6mm'
    };
    const fontFamMap = {
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
      mono: 'Consolas, "SF Mono", Monaco, Menlo, "Courier New", monospace'
    };
    const fontMap = {
      compact: '10.5pt',
      normal: '12pt',
      large: '13.5pt'
    };
    const lineHeightMap = {
      compact: '1.4',
      normal: '1.6',
      relaxed: '1.85'
    };

    const marginVal = marginMap[opts.margins] || '15mm';
    const fontFamVal = fontFamMap[opts.fontFamily] || fontFamMap.sans;
    const fontVal = fontMap[opts.fontSize] || '12pt';
    const lineHVal = lineHeightMap[opts.lineHeight] || '1.6';
    const orientationVal = opts.orientation === 'landscape' ? 'landscape' : 'portrait';

    let themeHeaderBorder = '#ccc';
    let themeCodeBg = '#f4f4f4';
    let themeQuoteBorder = '#0067c0';
    let themeThBg = '#f0f0f0';

    if (opts.theme === 'academic') {
      themeHeaderBorder = '#000';
      themeCodeBg = '#fcfcfc';
      themeQuoteBorder = '#333';
      themeThBg = '#e8e8e8';
    } else if (opts.theme === 'formal') {
      themeHeaderBorder = '#444';
      themeCodeBg = '#f6f8fa';
      themeQuoteBorder = '#555';
      themeThBg = '#ececec';
    }

    const body = MiniPadPreview.renderToHTML(content, { anchors: true });
    const w = window.open('', '_blank');
    if (!w) {
      alert(tr('Il browser ha bloccato la finestra: consenti i popup per stampare o salvare in PDF.'));
      return;
    }

    w.document.write(`<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(name || 'minipad')}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css">
${MERMAID_SCRIPTS}
<style>
  @page {
    size: A4 ${orientationVal};
    margin: ${marginVal};
  }
  * { box-sizing: border-box; }
  body {
    font-family: ${fontFamVal};
    font-size: ${fontVal};
    line-height: ${lineHVal};
    color: #1a1a1a;
    background: #fff;
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .mp-print-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid ${themeHeaderBorder};
    padding-bottom: 5px;
    margin-bottom: 20px;
    font-size: 8.5pt;
    color: #666;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  .mp-print-header strong {
    color: #222;
  }
  .mp-print-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #ddd;
    padding-top: 6px;
    margin-top: 25px;
    font-size: 8pt;
    color: #888;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  h1, h2, h3, h4, h5, h6 {
    color: #111;
    margin-top: 1.5em;
    margin-bottom: 0.5em;
    font-weight: 700;
    ${opts.avoidBreaks ? 'break-after: avoid-page !important; break-after: avoid !important; page-break-after: avoid !important; break-inside: avoid !important;' : ''}
  }
  ${opts.h1Break ? 'h1 { break-before: page !important; page-break-before: always !important; } h1:first-of-type { break-before: auto !important; page-break-before: auto !important; }' : ''}
  h1 { font-size: 1.85em; border-bottom: 2px solid #222; padding-bottom: 4px; }
  h2 { font-size: 1.45em; border-bottom: 1px solid #ccc; padding-bottom: 3px; }
  h3 { font-size: 1.2em; }
  h4 { font-size: 1.05em; }
  p {
    margin: 0.6em 0 0.9em 0;
    orphans: 3;
    widows: 3;
  }
  ul, ol {
    margin: 0.5em 0 0.9em 1.4em;
    padding: 0;
  }
  li {
    margin-bottom: 0.35em;
    ${opts.avoidBreaks ? 'break-inside: avoid !important; page-break-inside: avoid !important;' : ''}
  }
  pre {
    background: ${themeCodeBg};
    padding: 0.85em 1em;
    border-radius: 4px;
    border: 1px solid #ddd;
    overflow-x: auto;
    font-family: Consolas, "SF Mono", Monaco, Menlo, monospace;
    font-size: 0.88em;
    line-height: 1.45;
    margin: 1em 0;
    ${opts.avoidBreaks ? 'break-inside: avoid !important; page-break-inside: avoid !important;' : ''}
  }
  code {
    background: ${themeCodeBg};
    padding: .15em .35em;
    border-radius: 3px;
    font-family: Consolas, "SF Mono", Monaco, Menlo, monospace;
    font-size: 0.88em;
  }
  pre code { background: transparent; padding: 0; border: none; font-size: 1em; }
  blockquote {
    border-left: 4px solid ${themeQuoteBorder};
    margin: 1em 0;
    padding: 0.4em 1em;
    background: #f8f9fa;
    color: #444;
    ${opts.avoidBreaks ? 'break-inside: avoid !important; page-break-inside: avoid !important;' : ''}
  }
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 1.2em 0;
    font-size: 0.92em;
  }
  thead {
    display: table-header-group !important;
  }
  tr {
    ${opts.avoidBreaks ? 'break-inside: avoid !important; page-break-inside: avoid !important;' : ''}
  }
  th, td {
    border: 1px solid #ccc;
    padding: .45em .75em;
    text-align: left;
  }
  th { background: ${themeThBg}; font-weight: 600; }
  .mermaid {
    background: #fafafa;
    padding: 1em;
    border: 1px solid #eee;
    border-radius: 4px;
    text-align: center;
    margin: 1.2em 0;
    ${opts.avoidBreaks ? 'break-inside: avoid !important; page-break-inside: avoid !important;' : ''}
  }
  .mermaid svg {
    max-width: 100%;
    height: auto !important;
  }
  .katex-display {
    margin: 1em 0;
    overflow-x: visible !important;
    overflow-y: visible !important;
    ${opts.avoidBreaks ? 'break-inside: avoid !important; page-break-inside: avoid !important;' : ''}
  }
  .page-break {
    break-after: page !important;
    page-break-after: always !important;
    break-before: page !important;
    page-break-before: always !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    display: block !important;
    visibility: hidden !important;
  }
  @media print {
    .katex-mathml { display: none !important; }
    .katex-html { display: inline !important; }
    body { width: 100% !important; margin: 0 !important; padding: 0 !important; }
  }
</style>
</head>
<body>
${opts.headerTitle ? `
  <div class="mp-print-header">
    <strong>${escapeHtml(name || tr('Documento'))}</strong>
    <span>${new Date().toLocaleDateString(uiLocale())}</span>
  </div>
` : ''}
${body}
${opts.footerDate ? `
  <div class="mp-print-footer">
    <span>minipad — ${tr('Documento formattato')}</span>
    <span>${tr('Generato il')} ${new Date().toLocaleDateString(uiLocale())}${getStr('status_at')}${new Date().toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' })}</span>
  </div>
` : ''}
<script>
  (function() {
    async function init() {
      if (typeof mermaid !== 'undefined') {
        try {
          mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'strict', htmlLabels: true });
          const nodes = document.querySelectorAll('.mermaid');
          if (nodes.length > 0) {
            await mermaid.run({ nodes: Array.from(nodes) });
          }
        } catch(e) { console.warn('Mermaid print error', e); }
      }
      setTimeout(function() {
        window.focus();
        window.print();
      }, 500);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  })();
<\/script>
</body>
</html>`);
    w.document.close();
  }

  /* ============================================================
     Anteprima Live nel Modale di Stampa & PDF
     ============================================================ */
  function updatePrintPreview() {
    const sheetEl = document.getElementById('print-sheet-preview');
    if (!sheetEl) return;

    let content = '';
    if (typeof MiniPadEditor !== 'undefined' && MiniPadEditor.getValue) {
      content = MiniPadEditor.getValue();
    } else if (typeof getEditorContent === 'function') {
      content = getEditorContent();
    } else if (window.editorInstance) {
      content = window.editorInstance.value();
    }

    const margins = document.getElementById('print-opt-margins')?.value || 'normal';
    const fontFamily = document.getElementById('print-opt-fontfamily')?.value || 'sans';
    const fontSize = document.getElementById('print-opt-fontsize')?.value || 'normal';
    const lineHeight = document.getElementById('print-opt-lineheight')?.value || 'normal';
    const orientation = document.getElementById('print-opt-orientation')?.value || 'portrait';
    const theme = document.getElementById('print-opt-theme')?.value || 'clean';
    const headerTitle = document.getElementById('print-opt-header-title')?.checked ?? true;
    const footerDate = document.getElementById('print-opt-footer-date')?.checked ?? true;
    const h1Break = document.getElementById('print-opt-h1-break')?.checked ?? false;

    const title = typeof getCurrentTabName === 'function' ? getCurrentTabName() : 'minipad';

    const marginPaddingMap = {
      compact: '16px 20px',
      normal: '24px 28px',
      wide: '34px 40px',
      zero: '10px 12px'
    };

    const fontFamMap = {
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      serif: 'Georgia, Cambria, "Times New Roman", serif',
      mono: 'Consolas, "SF Mono", Monaco, monospace'
    };

    const fontScaleMap = {
      compact: '11px',
      normal: '12.5px',
      large: '14px'
    };

    const lineHMap = {
      compact: '1.4',
      normal: '1.6',
      relaxed: '1.85'
    };

    sheetEl.className = 'mp-print-sheet' + (orientation === 'landscape' ? ' is-landscape' : '') + ' theme-' + theme;
    sheetEl.style.padding = marginPaddingMap[margins] || '24px 28px';
    sheetEl.style.fontFamily = fontFamMap[fontFamily] || fontFamMap.sans;
    sheetEl.style.fontSize = fontScaleMap[fontSize] || '12.5px';
    sheetEl.style.lineHeight = lineHMap[lineHeight] || '1.6';

    const body = MiniPadPreview.renderToHTML(content);

    let html = '';
    if (headerTitle) {
      html += `
        <div class="mp-print-sheet-header">
          <strong>${escapeHtml(title)}</strong>
          <span>${new Date().toLocaleDateString(uiLocale())}</span>
        </div>
      `;
    }

    html += `<div class="mp-print-sheet-content ${h1Break ? 'h1-break-active' : ''}">${body}</div>`;

    if (footerDate) {
      html += `
        <div class="mp-print-sheet-footer">
          <span>minipad — ${tr('Anteprima di stampa')}</span>
          <span>${new Date().toLocaleDateString(uiLocale())} ${new Date().toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      `;
    }

    sheetEl.innerHTML = html;

    const badge = document.getElementById('print-preview-badge');
    if (badge) {
      const orientLabel = orientation === 'landscape' ? tr('A4 orizzontale') : tr('A4 verticale');
      const marginLabel = margins === 'compact' ? '10 mm' : (margins === 'wide' ? '25 mm' : (margins === 'zero' ? '6 mm' : '15 mm'));
      badge.textContent = `${orientLabel}, ${marginLabel}`;
    }

    const mermaidNodes = sheetEl.querySelectorAll('.mermaid');
    if (typeof mermaid !== 'undefined' && mermaidNodes.length > 0) {
      try {
        mermaid.run({ nodes: Array.from(mermaidNodes) });
      } catch (e) { /* ignore */ }
    }
  }

  /* ============================================================
     Modale Impostazioni Stampa & PDF
     ============================================================ */
  let _currentPrintMode = 'print';

  function setPrintModalMode(mode) {
    _currentPrintMode = mode === 'pdf' ? 'pdf' : 'print';
    const tabPdf = document.getElementById('mode-tab-pdf');
    const tabPrint = document.getElementById('mode-tab-print');
    const titleEl = document.getElementById('print-modal-title');
    const btnDirectPdf = document.getElementById('btn-print-direct-pdf');
    const btnPrintConfirm = document.getElementById('btn-print-confirm');
    const tipEl = document.getElementById('print-modal-tip');

    if (tabPdf && tabPrint) {
      if (_currentPrintMode === 'pdf') {
        tabPdf.classList.add('is-active');
        tabPrint.classList.remove('is-active');
      } else {
        tabPrint.classList.add('is-active');
        tabPdf.classList.remove('is-active');
      }
    }

    if (titleEl) {
      titleEl.textContent = _currentPrintMode === 'pdf'
        ? tr('Esporta PDF')
        : tr('Stampa');
    }

    if (btnDirectPdf && btnPrintConfirm) {
      if (_currentPrintMode === 'pdf') {
        btnDirectPdf.classList.add('is-primary');
        btnPrintConfirm.classList.remove('is-primary');
      } else {
        btnPrintConfirm.classList.add('is-primary');
        btnDirectPdf.classList.remove('is-primary');
      }
    }

    if (tipEl) {
      tipEl.textContent = _currentPrintMode === 'pdf'
        ? tr('A sinistra vedi il PDF in formato A4. Premi "Scarica PDF" per salvarlo con lo stile scelto.')
        : tr('A sinistra vedi il foglio A4. Per la qualità migliore premi "Stampa / Salva PDF".');
    }
  }

  function openPrintModal(mode) {
    const modal = document.getElementById('print-modal-overlay');
    if (modal) {
      setPrintModalMode(mode || 'print');
      modal.classList.add('is-open');
      document.body.classList.add('mp-modal-open');
      updatePrintPreview();
    }
  }

  function closePrintModal() {
    const modal = document.getElementById('print-modal-overlay');
    if (modal) {
      modal.classList.remove('is-open');
      document.body.classList.remove('mp-modal-open');
    }
  }

  function confirmPrintDocument(action) {
    const margins = document.getElementById('print-opt-margins')?.value || 'normal';
    const fontFamily = document.getElementById('print-opt-fontfamily')?.value || 'sans';
    const fontSize = document.getElementById('print-opt-fontsize')?.value || 'normal';
    const lineHeight = document.getElementById('print-opt-lineheight')?.value || 'normal';
    const orientation = document.getElementById('print-opt-orientation')?.value || 'portrait';
    const theme = document.getElementById('print-opt-theme')?.value || 'clean';
    const avoidBreaks = document.getElementById('print-opt-avoid-breaks')?.checked ?? true;
    const headerTitle = document.getElementById('print-opt-header-title')?.checked ?? true;
    const footerDate = document.getElementById('print-opt-footer-date')?.checked ?? true;
    const h1Break = document.getElementById('print-opt-h1-break')?.checked ?? false;

    closePrintModal();

    let content = '';
    if (typeof MiniPadEditor !== 'undefined' && MiniPadEditor.getValue) {
      content = MiniPadEditor.getValue();
    } else if (typeof getEditorContent === 'function') {
      content = getEditorContent();
    } else if (window.editorInstance) {
      content = window.editorInstance.value();
    }

    const title = typeof getCurrentTabName === 'function' ? getCurrentTabName() : 'minipad';

    if (action === 'direct-pdf') {
      exportPDF(content, title, {
        margins,
        fontFamily,
        fontSize,
        lineHeight,
        orientation,
        theme,
        avoidBreaks,
        headerTitle,
        footerDate,
        h1Break
      });
    } else {
      printDocument(content, title, {
        margins,
        fontFamily,
        fontSize,
        lineHeight,
        orientation,
        theme,
        avoidBreaks,
        headerTitle,
        footerDate,
        h1Break
      });
    }
  }

  // Bridge su window per retrocompatibilità ed eventi DOM inline
  window.openPrintModal = openPrintModal;
  window.closePrintModal = closePrintModal;
  window.setPrintModalMode = setPrintModalMode;
  window.confirmPrintDocument = confirmPrintDocument;
  window.exportMarkdown = function() {
    const content = typeof getEditorContent === 'function' ? getEditorContent() : (window.editorInstance ? window.editorInstance.value() : '');
    const name = typeof promptExportName === 'function' ? promptExportName() : 'minipad';
    if (name) exportMarkdown(content, name);
  };
  window.exportHTML = function() {
    const content = typeof getEditorContent === 'function' ? getEditorContent() : (window.editorInstance ? window.editorInstance.value() : '');
    const name = typeof promptExportName === 'function' ? promptExportName() : 'minipad';
    if (name) exportHTML(content, name);
  };
  window.exportTXT = function() {
    const content = typeof getEditorContent === 'function' ? getEditorContent() : (window.editorInstance ? window.editorInstance.value() : '');
    const name = typeof promptExportName === 'function' ? promptExportName() : 'minipad';
    if (name) exportTxt(content, name);
  };
  window.exportTeX = function() {
    const content = typeof getEditorContent === 'function' ? getEditorContent() : (window.editorInstance ? window.editorInstance.value() : '');
    const name = typeof promptExportName === 'function' ? promptExportName() : 'minipad';
    if (name) exportLaTeX(content, name);
  };
  window.exportPDF = function() {
    openPrintModal('pdf');
  };
  window.updatePrintPreview = updatePrintPreview;
  window.printDocument = printDocument;

  return {
    exportMarkdown,
    exportHTML,
    exportLaTeX,
    exportPDF,
    exportTxt,
    printDocument,
    openPrintModal,
    closePrintModal,
    setPrintModalMode,
    confirmPrintDocument,
    updatePrintPreview,
    markdownToLatex,
    sanitizeFilename
  };
})();
