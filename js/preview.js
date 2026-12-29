/**
 * MiniPad Preview v1.6.1.4
 * - marked + marked-katex-extension; il codice (fenced/inline) è gestito nativamente da marked
 * - Mermaid tramite renderer dedicato per i blocchi ```mermaid
 * - Normalizzazione matematica conservativa (MiniPadSmartPaste.normalizeForRender)
 * - Salti pagina riconosciuti solo fuori dai blocchi di codice
 * - DOMPurify su output finale
 * - Anteprima a blocchi: si ridisegna solo la parte cambiata
 */
window.MiniPadPreview = (function () {
  let _el = null;
  let _debounceTimer = null;
  let _initialized = false;

  function generateRenderId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return 'r' + crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    }
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Accanto a ogni formula KaTeX scrive il MathML: lo leggono i lettori di schermo e contiene il
   * sorgente LaTeX. DOMPurify lo toglierebbe, e permetterlo a tutto l'HTML delle note sarebbe un
   * rischio: quello scritto da KaTeX (che protegge il testo dell'utente) si mette da parte qui e
   * si rimette dopo la pulizia. L'HTML della nota passa sempre dal filtro.
   */
  let _mathml = null; // { key, list } durante un renderToHTML
  function setMathmlAside(html) {
    if (!_mathml) return html;
    return html.replace(/(<span class="katex-mathml">)([\s\S]*?<\/math>)(?=<\/span>)/, (_, open, math) =>
      `${open}mpmath-${_mathml.key}-${_mathml.list.push(math) - 1}-`);
  }

  function init() {
    if (_initialized) return;
    _initialized = true;

    if (typeof marked === 'undefined') {
      console.error('[Preview] marked non caricato');
      return;
    }

    if (typeof markedKatex === 'function') {
      const math = markedKatex({
        throwOnError: false,
        displayMode: false,
        output: 'htmlAndMathml',
        nonStandard: true,
        strict: false
      });
      math.extensions.forEach(ext => {
        const render = ext.renderer;
        ext.renderer = function (token) { return setMathmlAside(render.call(this, token)); };
      });
      marked.use(math);
    }

    // Blocchi ```mermaid → <pre class="mermaid"> (gli altri blocchi usano il renderer standard).
    // Il codice è gestito nativamente da marked: nessun placeholder, nessuna alterazione.
    marked.use({
      renderer: {
        code(token, langArg) {
          const lang = (typeof token === 'object' && token !== null ? token.lang : langArg) || '';
          const text = typeof token === 'object' && token !== null ? token.text : token;
          if (String(lang).trim().split(/\s+/)[0] === 'mermaid') {
            return `<pre class="mermaid">${escapeHtml(text)}</pre>\n`;
          }
          return false;
        },
        checkbox({ checked }) {
          return `<input class="mp-task" type="checkbox" disabled=""${checked ? ' checked=""' : ''}>`;
        },
        heading(token) {
          return `<h${token.depth} data-slug="${escapeHtml(slugOf(token.text))}">${this.parser.parseInline(token.tokens)}</h${token.depth}>\n`;
        }
      }
    });

    if (typeof mermaid !== 'undefined') {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'strict',
        fontFamily: 'inherit',
        htmlLabels: true // servono per le formule dentro i diagrammi
      });
    }
  }

  /* =====================================================================
     TITOLI E COLLEGAMENTI INTERNI (#titolo)
     ===================================================================== */
  function slugOf(text) {
    return String(text || '')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/<\/?[a-zA-Z][^>]*>/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
      .trim()
      .replace(/\s+/g, '-') || 'titolo';
  }

  /** Due titoli uguali: il secondo diventa "titolo-1". */
  function uniqueSlug(slug, used) {
    let name = slug;
    for (let n = 1; used.has(name); n++) name = slug + '-' + n;
    used.add(name);
    return name;
  }

  /** I titoli "# ..." della nota, fuori dal codice: { line, level, text, base, slug }. */
  function headings(markdown) {
    const used = new Set();
    const out = [];
    let line = 0;
    MiniPadSmartPaste.splitFenced(String(markdown || '').replace(/\r\n?/g, '\n')).forEach(seg => {
      const lines = seg.value.split('\n');
      if (seg.type !== 'code') lines.forEach((l, i) => {
        const m = l.length < LONG_LINE && l.match(/^ {0,3}(#{1,6})[ \t]+(.+)$/);
        const text = m && m[2].replace(/(?:^|[ \t]+)#+[ \t]*$/, '').trim();
        if (!text) return;
        const base = slugOf(text);
        out.push({ line: line + i, level: m[1].length, text, base, slug: uniqueSlug(base, used) });
      });
      line += lines.length;
    });
    return out;
  }

  /** Nella pagina esportata o stampata i titoli hanno un id, così i collegamenti funzionano da soli. */
  function addHeadingIds(html) {
    const used = new Set();
    return html.replace(/<(h[1-6]) data-slug="([^"]*)"/g, (_, tag, slug) => `<${tag} id="${uniqueSlug(slug, used)}"`);
  }

  /** Clic su un collegamento interno: editor e anteprima vanno a quel titolo. */
  function openAnchor(hash) {
    let name = hash.replace(/^#/, '');
    try { name = decodeURIComponent(name); } catch (e) { /* resta com'è */ }
    const list = headings(getEditorContent());
    // Gli indici creati fino alla 1.6.1.1 toglievano le lettere accentate
    const oldName = h => h.text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    const target = list.find(h => h.slug === name) || list.find(h => oldName(h) === name);
    if (!target) return false;

    const cm = typeof easyMDE !== 'undefined' && easyMDE ? easyMDE.codemirror : null;
    if (cm && cm.charCoords) cm.scrollTo(null, Math.max(0, cm.charCoords({ line: target.line, ch: 0 }, 'local').top - 8));
    // Dopo lo scorrimento sincronizzato, l'anteprima si allinea esattamente al titolo
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const box = showLine(target.line);
      if (!box) return;
      const from = box._mpChunk.line;
      const before = list.filter(h => h.base === target.base && h.line >= from && h.line < target.line).length;
      const el = Array.from(box.querySelectorAll('[data-slug]')).filter(h => h.getAttribute('data-slug') === target.base)[before];
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
    }));
    return true;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const link = e.target.closest && e.target.closest('#preview-content a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      openAnchor(link.getAttribute('href'));
    });
  }

  const PAGEBREAK_RX = /^[ \t]*(?:\\pagebreak|<!--\s*pagebreak\s*-->|---pagebreak---|===pagebreak===)[ \t]*$/gim;
  const PAGEBREAK_HTML = '\n\n<div class="page-break"></div>\n\n';

  /** Prepara il sorgente: salti pagina e normalizzazione matematica, mai dentro il codice. */
  function prepareSource(markdown) {
    let source = String(markdown || '');
    const SP = typeof MiniPadSmartPaste !== 'undefined' ? MiniPadSmartPaste : null;
    if (SP && SP.mapProse) {
      source = SP.mapProse(source, t => t.replace(PAGEBREAK_RX, PAGEBREAK_HTML));
    } else {
      source = source.replace(PAGEBREAK_RX, PAGEBREAK_HTML);
    }
    if (SP && SP.normalizeForRender) source = SP.normalizeForRender(source);
    return source;
  }

  /**
   * Trova le foto incorporate (data:image/...;base64,...) e le passa a fn. Niente regex sul
   * contenuto: su una foto di molti MB esaurirebbe la memoria del motore.
   */
  function replacePhotos(text, fn) {
    let out = '', done = 0, at = text.indexOf('data:image/');
    if (at < 0) return text;
    const stop = /[^A-Za-z0-9+/=]/g;
    while (at >= 0) {
      const comma = text.indexOf(';base64,', at);
      if (comma < 0) break;
      let end = at + 11;
      if (comma - at < 40) {
        stop.lastIndex = comma + 8;
        const m = stop.exec(text);
        end = m ? m.index : text.length;
        if (end - at > 1000) {
          out += text.slice(done, at) + fn(text.slice(at, end), at);
          done = end;
        }
      }
      at = text.indexOf('data:image/', end);
    }
    return done ? out + text.slice(done) : text;
  }

  function renderToHTML(markdown, { anchors = false } = {}) {
    init();
    if (typeof marked === 'undefined') return escapeHtml(markdown || '');

    // Le foto saltano tutta la lavorazione: al loro posto un segnaposto, rimesse alla fine
    const photos = [];
    const source = prepareSource(replacePhotos(String(markdown || ''), data => {
      photos.push(data);
      return 'data:image/png;base64,MiniPadPhoto' + (photos.length - 1) + 'x';
    }));

    let html;
    const mathml = _mathml = { key: generateRenderId(), list: [] };
    try {
      html = marked.parse(source);
    } catch (e) {
      console.error('[Preview] parse error', e);
      html = `<pre>${escapeHtml(source)}</pre>`;
    }
    _mathml = null;

    if (typeof DOMPurify !== 'undefined') {
      html = DOMPurify.sanitize(html, {
        ADD_ATTR: ['class', 'style', 'data-tex'],
        ADD_TAGS: ['use'],
        USE_PROFILES: { html: true, svg: true, svgFilters: true }
      });
    }

    if (mathml.list.length) {
      // Solo come contenuto del suo <span>: dentro un attributo le virgolette sarebbero &quot;
      html = html
        .replace(new RegExp(`(<span class="katex-mathml">)mpmath-${mathml.key}-(\\d+)-(?=</span>)`, 'g'), (_, open, n) => open + mathml.list[+n])
        .replace(new RegExp(`mpmath-${mathml.key}-\\d+-`, 'g'), '');
    }
    if (anchors) html = addHeadingIds(html);
    if (photos.length) html = html.replace(/data:image\/png;base64,MiniPadPhoto(\d+)x/g, (t, n) => photos[+n] || t);
    return html;
  }

  function getEl() {
    if (!_el) _el = document.getElementById('preview-content');
    return _el;
  }

  function updatePreviewWithContent(content) {
    init();
    const el = getEl();
    if (!el) return;

    if (content === undefined || content === null) {
      el.innerHTML = '';
      _chunks = [];
      return;
    }

    const started = Date.now();
    renderChunks(el, String(content));
    _lastCost = Date.now() - started;
  }

  function runMermaid(el) {
    if (typeof mermaid !== 'undefined') {
      const nodes = el.querySelectorAll('pre.mermaid');
      if (nodes.length) {
        try {
          mermaid.run({ nodes: Array.from(nodes) });
        } catch (e) {
          console.warn('[Preview] mermaid.render failed', e);
        }
      }
    }
  }

  /* =====================================================================
     ANTEPRIMA A BLOCCHI
     Il testo è diviso in blocchi indipendenti: a ogni modifica si ridisegna solo
     il blocco cambiato, e quelli lontani dallo schermo si disegnano quando servono.
     ===================================================================== */
  const MIN_CHUNK = 800;
  const MAX_CHUNK = 3000;
  const LONG_LINE = 5000;      // foto incorporate
  const MAX_RENDERED = 150;    // oltre, i blocchi lontani si svuotano
  const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
  const HTML_TAG = /<(\/?)(div|table|details|section|article|center|figure|blockquote|ul|ol|pre|aside|header|footer|main|nav)\b[^>]*>/gi;
  const REF_DEF = /^ {0,3}\[([^\]]+)\]:\s*\S/;
  let _chunks = [];            // { text, line, lines, el, rendered }
  let _observer = null;
  let _lastCost = 0;

  function hashLine(s) {
    let h = 0;
    for (let i = 0; i < s.length && i < 80; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h >>> 0;
  }

  /**
   * Divide il Markdown dove un blocco finisce di sicuro: mai dentro codice, formule,
   * HTML aperto o elenchi. I tagli dipendono dal testo e non dalla posizione, così una
   * modifica in cima non sposta tutti gli altri.
   */
  function splitChunks(markdown) {
    let lines = (markdown.includes('\r') ? markdown.replace(/\r\n?/g, '\n') : markdown).split('\n');
    const SP = typeof MiniPadSmartPaste !== 'undefined' ? MiniPadSmartPaste : null;
    // Questa riparazione si decide guardando la nota intera
    if (SP && SP.overEscapeScore) {
      const words = lines.filter(l => l.length <= LONG_LINE).join('\n'); // le foto non contano
      if (SP.overEscapeScore(words) >= 3) lines = SP.cleanOverEscapedMarkdown(lines.join('\n')).split('\n');
    }
    const chunks = [];
    const refs = [];
    let start = 0, size = 0;
    let fence = null, math = false, bracket = false, html = 0, comment = false, openedAt = 0;
    const cut = (end) => {
      if (end <= start) return;
      chunks.push({ text: lines.slice(start, end).join('\n'), line: start, lines: end - start });
      start = end;
      size = 0;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const heading = !fence && /^#{1,6}\s/.test(line);
      // Un $$ o un tag mai chiuso non deve trascinarsi dietro tutto il resto della nota
      if (heading || i - openedAt > 60) math = bracket = false;
      if (i - openedAt > 400) { html = 0; comment = false; }

      const free = !fence && !math && !bracket && html <= 0 && !comment;
      if (free && i > start && line.trim() && (heading || !lines[i - 1].trim())) {
        const list = /^(?:[-*+]|\d+[.)])\s/.test(line);
        const long = line.length > LONG_LINE || lines[i - 2 >= start ? i - 2 : i - 1].length > LONG_LINE;
        if (!/^\s/.test(line) && !list &&
            (long || (size >= MIN_CHUNK && (heading || size >= MAX_CHUNK || hashLine(line) % 3 === 0)))) cut(i);
      } else if (free && size > MAX_CHUNK * 3 && /^[-*+]\s/.test(line) && lines[i - 1].trim()) {
        cut(i); // elenco lunghissimo
      }
      size += line.length + 1;

      const f = line.length < LONG_LINE && line.match(FENCE);
      if (fence) {
        if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !f[2].trim()) fence = null;
        continue;
      }
      if (f && !(f[1][0] === '`' && f[2].includes('`'))) { fence = f[1]; continue; }
      const def = line.match(REF_DEF);
      if (def) refs.push({ label: '[' + def[1].toLowerCase() + ']', line });
      if (line.length > LONG_LINE) continue;

      const wasFree = !math && !bracket && html <= 0 && !comment;
      const prose = line.includes('`') ? line.replace(/(`+)[^`]*\1/g, '') : line;
      if (prose.includes('$$') && prose.split('$$').length % 2 === 0) math = !math;
      if (prose.includes('\\[') || prose.includes('\\]')) bracket = prose.lastIndexOf('\\[') > prose.lastIndexOf('\\]');
      if (prose.includes('<')) {
        prose.replace(HTML_TAG, (_, close) => { html = Math.max(0, html + (close ? -1 : 1)); return ''; });
        if (prose.includes('<!--')) comment = true;
      }
      if (comment && prose.includes('-->')) comment = false;
      if (wasFree) openedAt = i;
    }
    cut(lines.length);

    // I collegamenti [testo][rif] funzionano anche se la definizione è in un altro blocco
    if (refs.length) {
      chunks.forEach(c => {
        if (!c.text.includes('[')) return;
        const low = c.text.length < 200000 ? c.text.toLowerCase() : '';
        const extra = refs.filter(r => low.includes(r.label) && !c.text.includes(r.line)).map(r => r.line);
        if (extra.length) c.text += '\n\n' + extra.join('\n');
      });
    }
    return chunks;
  }

  function fillChunk(chunk) {
    if (chunk.rendered) return;
    chunk.rendered = true;
    chunk.el.innerHTML = renderToHTML(chunk.text);
    chunk.el.style.minHeight = '';
    // Solo qui le caselle si possono spuntare: in stampa e nelle esportazioni restano ferme
    chunk.el.querySelectorAll('input.mp-task').forEach(box => {
      box.disabled = false;
      box.setAttribute('aria-label', box.parentElement.textContent.trim().split('\n')[0].slice(0, 100));
    });
    runMermaid(chunk.el);
  }

  /* =====================================================================
     CASELLE "- [ ]" CLICCABILI
     ===================================================================== */
  const TASK = /^((?:[ \t]|>)*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)+\[)([ xX])\](?=\s)/;

  function taskStates(markdown) {
    const box = document.createElement('template');
    box.innerHTML = renderToHTML(markdown);
    return Array.from(box.content.querySelectorAll('input.mp-task'), b => b.hasAttribute('checked'));
  }

  /**
   * Scrive nella nota la casella appena cliccata. Cambia un solo carattere, e solo se rifacendo
   * il blocco risulta cambiata quella casella e nessun'altra (una riga uguale può stare nel codice).
   */
  function toggleTask(box) {
    if (_debounceTimer) updatePreviewWithContent(getEditorContent()); // testo appena scritto
    const holder = box.closest('#preview-content > div');
    const chunk = holder && holder._mpChunk;
    const cm = typeof easyMDE !== 'undefined' && easyMDE ? easyMDE.codemirror : null;
    if (!chunk || !cm) return false;

    const n = Array.from(holder.querySelectorAll('input.mp-task')).indexOf(box);
    const before = taskStates(chunk.text);
    const lines = chunk.text.split('\n');
    const found = [];
    for (let i = 0; i < chunk.lines; i++) {
      const m = lines[i].length < LONG_LINE && lines[i].match(TASK);
      if (m && cm.getLine(chunk.line + i) === lines[i]) found.push({ i, ch: m[1].length, mark: m[2] === ' ' ? 'x' : ' ' });
    }
    if (found[n]) found.unshift(found.splice(n, 1)[0]); // di solito è lei
    for (const { i, ch, mark } of found) {
      const line = lines[i].slice(0, ch) + mark + lines[i].slice(ch + 1);
      const text = [...lines.slice(0, i), line, ...lines.slice(i + 1)].join('\n');
      const after = taskStates(text);
      if (after.length !== before.length || !after.every((on, k) => (on !== before[k]) === (k === n))) continue;
      chunk.text = text; // il blocco è già giusto: non va ridisegnato
      box.checked = after[n];
      box.toggleAttribute('checked', after[n]);
      cm.replaceRange(mark, { line: chunk.line + i, ch }, { line: chunk.line + i, ch: ch + 1 });
      return true;
    }
    return false;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('change', (e) => {
      const box = e.target;
      if (!box.matches || !box.matches('#preview-content input.mp-task')) return;
      if (!toggleTask(box)) box.checked = box.hasAttribute('checked');
    });
  }

  function emptyChunk(chunk) {
    chunk.el.style.minHeight = chunk.el.offsetHeight + 'px';
    chunk.el.textContent = '';
    chunk.rendered = false;
  }

  function observeChunk(chunk) {
    if (!_observer) {
      _observer = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          const c = e.target._mpChunk;
          if (!c || !c.el.isConnected) return;
          if (e.isIntersecting) fillChunk(c);
          else if (c.rendered && _chunks.filter(x => x.rendered).length > MAX_RENDERED) emptyChunk(c);
        });
      }, { root: document.getElementById('preview-pane'), rootMargin: '600px 0px' });
    }
    _observer.observe(chunk.el);
  }

  function renderChunks(container, content) {
    const next = splitChunks(content);
    // Se qualcuno ha svuotato l'anteprima da fuori si riparte da zero
    if (_chunks.some(c => c.el.parentNode !== container)) { container.textContent = ''; _chunks = []; }
    const same = (a, b) => a.text === b.text;
    let head = 0;
    while (head < next.length && head < _chunks.length && same(next[head], _chunks[head])) head++;
    let tail = 0;
    while (tail < next.length - head && tail < _chunks.length - head &&
           same(next[next.length - 1 - tail], _chunks[_chunks.length - 1 - tail])) tail++;

    const removed = _chunks.slice(head, _chunks.length - tail);
    const after = tail ? _chunks[_chunks.length - tail].el : null;
    const keep = (n, old) => { old.line = n.line; return old; };
    const lazy = typeof IntersectionObserver !== 'undefined';
    const added = next.slice(head, next.length - tail).map(c => {
      c.el = document.createElement('div');
      c.el._mpChunk = c;
      return c;
    });
    // Subito solo ciò che si sta guardando; il resto quando si avvicina allo schermo
    const firstSeen = removed.findIndex(c => c.rendered);
    const from = Math.max(0, Math.min(firstSeen, added.length - 1));
    added.forEach((c, i) => {
      if (!lazy || (i >= from && i < from + 2)) fillChunk(c);
      else c.el.style.minHeight = Math.min(c.lines * 24, 4000) + 'px';
    });
    added.forEach(c => container.insertBefore(c.el, after));
    removed.forEach(c => { if (_observer) _observer.unobserve(c.el); c.el.remove(); });

    _chunks = [
      ...next.slice(0, head).map((n, i) => keep(n, _chunks[i])),
      ...added,
      ...next.slice(next.length - tail).map((n, i) => keep(n, _chunks[_chunks.length - tail + i]))
    ].slice(0, next.length);
    if (lazy) added.forEach(observeChunk);
  }

  /** Porta in vista la riga del sorgente; restituisce l'elemento del blocco che la contiene. */
  function showLine(line, draw = true) {
    const pane = document.getElementById('preview-pane');
    if (!pane || !_chunks.length) return null;
    let lo = 0, hi = _chunks.length - 1;
    while (lo < hi) { // ultimo blocco che inizia entro la riga
      const mid = (lo + hi + 1) >> 1;
      if (_chunks[mid].line <= line) lo = mid; else hi = mid - 1;
    }
    const c = _chunks[lo];
    if (draw) fillChunk(c); // durante lo scorrimento ci pensa l'observer, senza scatti
    const box = c.el.getBoundingClientRect();
    const part = Math.min(1, Math.max(0, (line - c.line) / c.lines));
    pane.scrollTop += box.top - pane.getBoundingClientRect().top + part * box.height;
    return c.el;
  }

  /**
   * Copia di un testo con formule: nel testo semplice ogni formula diventa $LaTeX$.
   * Autosufficiente: finisce anche dentro le pagine HTML esportate.
   */
  function copyWithTex(e) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !e.clipboardData) return;
    const range = sel.getRangeAt(0).cloneRange();
    const formula = (n) => {
      const el = n.nodeType === 1 ? n : n.parentElement;
      return el && (el.closest('.katex-display') || el.closest('.katex'));
    };
    const first = formula(range.startContainer);
    const last = formula(range.endContainer);
    if (first) range.setStartBefore(first);
    if (last) range.setEndAfter(last);

    const box = document.createElement('div');
    box.appendChild(range.cloneContents());
    if (!box.querySelector('.katex annotation')) return;
    const html = box.innerHTML;
    box.querySelectorAll('.katex').forEach(k => {
      const tex = k.querySelector('annotation');
      const mark = k.closest('.katex-display') ? '$$' : '$';
      if (tex) k.replaceWith(document.createTextNode(mark + tex.textContent + mark));
    });
    box.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px';
    document.body.appendChild(box); // innerText mette gli a capo solo se l'elemento è nella pagina
    const text = box.innerText === undefined ? box.textContent : box.innerText;
    box.remove();
    e.clipboardData.setData('text/html', html);
    e.clipboardData.setData('text/plain', text.trim());
    e.preventDefault();
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('copy', (e) => {
      const sel = window.getSelection();
      const el = getEl();
      const typing = e.target && e.target.closest && e.target.closest('textarea, input, .CodeMirror');
      if (!typing && el && sel && el.contains(sel.anchorNode)) copyWithTex(e);
    });
  }

  function renderAll() { _chunks.forEach(fillChunk); }

  if (typeof window !== 'undefined') window.addEventListener('beforeprint', renderAll);

  function updatePreviewDebounced(content, delay = 60) {
    if (_debounceTimer) clearTimeout(_debounceTimer);
    // Se l'ultimo ridisegno è costato molto si aspetta una pausa più lunga
    delay = Math.max(delay, Math.min(1000, _lastCost * 3));
    _debounceTimer = setTimeout(() => {
      _debounceTimer = null;
      updatePreviewWithContent(typeof content === 'function' ? content() : content);
    }, delay);
  }

  return {
    init,
    renderToHTML,
    headings,
    openAnchor,
    copyWithTex,
    replacePhotos,
    updatePreviewWithContent,
    updatePreviewDebounced,
    prepareSource,
    splitChunks,
    showLine,
    renderAll,
    generateRenderId,
    escapeHtml
  };
})();

// Funzioni ponte globali per retrocompatibilità con editor.js e main.js
function updatePreview() {
  if (typeof getEditorContent === 'function') {
    MiniPadPreview.updatePreviewWithContent(getEditorContent());
  }
}

function updatePreviewWithContent(content) {
  MiniPadPreview.updatePreviewWithContent(content);
}

function parseMarkdown(markdown) {
  return MiniPadPreview.renderToHTML(markdown);
}
