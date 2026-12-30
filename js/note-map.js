/**
 * minipad — Mappa della nota
 * I titoli della nota (e, se richiesto, le prime voci degli elenchi) disegnati con Mermaid.
 * Un clic su un nodo porta a quel punto della nota. La nota non viene modificata.
 */
window.MiniPadMap = (function () {
  const MAX_NODES = 120; // oltre, il disegno blocca la pagina per secondi ed è illeggibile
  const PREFS = 'minipad_map';
  let _nodes = [];
  let _zoom = 1;
  let _size = null;   // misure naturali del disegno
  let _drawing = 0;

  const $ = (id) => document.getElementById(id);

  /**
   * Punti della nota in ordine: { line, level, text, slug }. Il codice è escluso.
   * depth: livello massimo dei titoli. lists: anche i primi due livelli degli elenchi.
   */
  function outline(markdown, { depth = 6, lists = false } = {}) {
    const source = String(markdown || '').replace(/\r\n?/g, '\n');
    const all = MiniPadPreview.headings(source);
    const heads = all.filter(h => h.level <= depth);
    if (!lists) return heads;

    const items = [];
    let line = 0, next = 0, level = 0;
    let indents = [];
    MiniPadSmartPaste.splitFenced(source).forEach(seg => {
      const lines = seg.value.split('\n');
      if (seg.type !== 'code') lines.forEach((text, i) => {
        const at = line + i;
        while (next < all.length && all[next].line <= at) { level = Math.min(all[next++].level, depth); indents = []; }
        const m = text.length < 5000 && text.match(/^([ \t]*)(?:[-*+]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?(\S.*)$/);
        if (!m) { if (/^\S/.test(text)) indents = []; return; }
        const width = m[1].replace(/\t/g, '    ').length;
        while (indents.length && indents[indents.length - 1] >= width) indents.pop();
        indents.push(width);
        if (indents.length <= 2) items.push({ line: at, level: level + indents.length, text: m[2].trim() });
      });
      line += lines.length;
    });
    return [...heads, ...items].sort((a, b) => a.line - b.line);
  }

  /** Albero con una sola radice: il titolo principale se è unico, altrimenti il nome della nota. */
  function tree(points, name) {
    const nodes = points.slice(0, MAX_NODES).map(p => ({ ...p, children: [] }));
    const top = { text: name, line: 0, level: 0, children: [] };
    const open = [top];
    nodes.forEach(n => {
      while (open.length > 1 && open[open.length - 1].level >= n.level) open.pop();
      open[open.length - 1].children.push(n);
      open.push(n);
    });
    return top.children.length === 1 ? top.children[0] : top;
  }

  /** Testo di un nodo. plain: per il file SVG, dove le formule restano scritte in LaTeX. */
  function label(text, plain) {
    const math = [];
    let s = String(text)
      .replace(/\$\$?([^$\n]+)\$\$?/g, (_, tex) => `\uE000${math.push(tex.trim()) - 1}\uE001`)
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/<\/?[a-zA-Z][^>]*>/g, '')
      .replace(/(\*\*|__|~~|==)(.+?)\1/g, '$2')
      .replace(/(^|[^\w*])[*_](\S(?:.*?\S)?)[*_](?![\w*])/g, '$1$2')
      .replace(/`+/g, '')
      .replace(/%%/g, '% %') // %%{...}%% per Mermaid è un'impostazione
      .replace(/\\([\\*_#[\](){}.!+-])/g, '$1')
      .replace(/\s+/g, ' ').trim();
    if (s.replace(/\uE000\d+\uE001/g, '').length > 80) {
      s = s.slice(0, 80).replace(/\uE000\d*$/, '').trimEnd() + '…';
    }
    // "1. Titolo" sarebbe letto da Mermaid come un elenco: lo spazio unificatore lo evita
    s = s.replace(/^(\d+[.)]|[-+*]) /, '$1\u00a0');
    s = plain
      ? s.replace(/"/g, '\u201d').replace(/#(?=\w+;)/g, '# ')
      : s.replace(/[#"<>&\\]/g, c => ({ '#': '#35;', '"': '#quot;', '<': '#lt;', '>': '#gt;', '&': '#amp;', '\\': '#92;' })[c]);
    s = s.replace(/\uE000(\d+)\uE001/g, (_, i) => {
      const tex = (math[i] || '').replace(/"/g, "''");
      return plain ? tex : `$$${tex}$$`;
    });
    return s || '…';
  }

  /** Codice Mermaid e nodi nell'ordine dei loro numeri (n0, n1, ...). */
  function toMermaid(root, shape, plain) {
    const nodes = [];
    const out = [];
    const walk = (n, depth, parent) => {
      const id = 'n' + (nodes.push(n) - 1);
      const text = `"${label(n.text, plain)}"`;
      if (shape === 'mindmap') {
        out.push('  '.repeat(depth + 1) + id + (depth ? `[${text}]` : `((${text}))`));
      } else {
        out.push(`  ${parent ? parent + ' --> ' : ''}${id}[${text}]`);
      }
      n.children.forEach(c => walk(c, depth + 1, id));
    };
    walk(root, 0, '');
    return { code: [shape === 'mindmap' ? 'mindmap' : 'flowchart ' + shape, ...out].join('\n'), nodes };
  }

  /* ===== Finestra ===== */
  function options() {
    return { shape: $('map-shape').value, depth: Number($('map-depth').value), lists: $('map-lists').checked };
  }

  function current(plain) {
    const { shape, depth, lists } = options();
    const points = outline(getEditorContent(), { depth, lists });
    if (!points.length) return null;
    return { ...toMermaid(tree(points, getCurrentTabName()), shape, plain), total: points.length };
  }

  const isDark = () => document.body.classList.contains('dark-mode') || document.body.classList.contains('force-dark');
  const setup = (config) => `%%{init: ${JSON.stringify(config)}}%%\n`;

  async function draw() {
    const box = $('map-drawing');
    const info = $('map-info');
    const turn = ++_drawing;
    const buttons = document.querySelectorAll('#map-modal-overlay [data-needs-map]');
    const map = current(false);
    buttons.forEach(b => { b.disabled = !map; });
    _nodes = map ? map.nodes : [];
    info.textContent = !map ? '' : map.total > MAX_NODES
      ? tr('La nota è molto lunga: qui ci sono solo i primi 120 punti. Con meno livelli di titoli ne entrano di più.')
      : tr('Fai clic su un punto per raggiungerlo nella nota.');
    if (!map) {
      box.textContent = tr('Questa nota non ha ancora titoli. Scrivi per esempio "# Titolo" all\'inizio di una riga.');
      return;
    }
    if (typeof mermaid === 'undefined') { box.textContent = tr('Mermaid non è caricato.'); return; }
    box.textContent = tr('Disegno la mappa...');
    await new Promise(r => setTimeout(r, 30)); // il tempo di mostrare la scritta
    try {
      const { svg } = await mermaid.render('mp-map-' + turn, setup({ theme: isDark() ? 'dark' : 'default' }) + map.code);
      if (turn !== _drawing) return; // nel frattempo è cambiata una scelta
      box.innerHTML = svg;
    } catch (err) {
      if (turn !== _drawing) return;
      console.error('[Mappa]', err);
      box.textContent = tr('Non riesco a disegnare la mappa di questa nota.');
      return;
    }
    const el = box.querySelector('svg');
    const view = el.viewBox.baseVal;
    _size = { w: view.width, h: view.height };
    el.style.maxWidth = 'none';
    box.querySelectorAll('g.node').forEach(g => {
      const m = g.id.match(/(?:node_|flowchart-n)(\d+)/);
      const node = m && _nodes[m[1]];
      if (!node) return;
      g.classList.add('mp-map-node');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.onclick = () => goTo(node);
      g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTo(node); } };
    });
    fit();
  }

  /** Tutta la mappa nella finestra, ma mai così piccola da non leggersi. */
  function fit() {
    const box = $('map-drawing');
    zoomTo(Math.max(0.5, Math.min(1.2, (box.clientWidth - 24) / _size.w, (box.clientHeight - 24) / _size.h)));
    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
  }

  function zoomTo(z) {
    const el = $('map-drawing').querySelector('svg');
    if (!el || !_size) return;
    _zoom = Math.max(0.2, Math.min(4, z));
    el.style.width = _size.w * _zoom + 'px';
    el.style.height = _size.h * _zoom + 'px';
  }

  function goTo(node) {
    close();
    if (!easyMDE) return;
    const cm = easyMDE.codemirror;
    cm.setCursor({ line: node.line, ch: 0 });
    if (node.slug) { MiniPadPreview.openAnchor('#' + encodeURIComponent(node.slug)); return; }
    cm.scrollTo(null, Math.max(0, cm.charCoords({ line: node.line, ch: 0 }, 'local').top - 8));
    requestAnimationFrame(() => requestAnimationFrame(() => MiniPadPreview.showLine(node.line)));
  }

  function changed() {
    try { localStorage.setItem(PREFS, JSON.stringify(options())); } catch (e) { /* solo una comodità */ }
    draw();
  }

  function open() {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS)) || {};
      if (saved.shape) $('map-shape').value = saved.shape;
      if (saved.depth) $('map-depth').value = String(saved.depth);
      $('map-lists').checked = !!saved.lists;
    } catch (e) { /* si parte dalle scelte iniziali */ }
    if (document.activeElement) document.activeElement.blur(); // sul telefono chiude la tastiera
    $('map-drawing').textContent = '';
    $('map-modal-overlay').classList.add('is-open');
    return draw();
  }

  function close() {
    _drawing++;
    $('map-modal-overlay').classList.remove('is-open');
    $('map-drawing').textContent = '';
  }

  const isOpen = () => $('map-modal-overlay').classList.contains('is-open');

  function copyCode() {
    const map = current(false);
    if (!map) return;
    const done = () => showToast(tr('Codice copiato'));
    const byHand = () => prompt(tr('Copia il codice:'), map.code);
    if (navigator.clipboard) navigator.clipboard.writeText(map.code).then(done, byHand); else byHand();
  }

  function insertCode() {
    const map = current(false);
    if (!map) return;
    close();
    insertDiagramAtCursor('```mermaid\n' + map.code + '\n```');
  }

  /** Nel file i testi sono testo SVG vero: si apre anche in Word e nei programmi di disegno. */
  async function downloadSvg() {
    const map = current(true);
    if (!map) return;
    try {
      const { svg } = await mermaid.render('mp-map-file', setup({ theme: 'default', htmlLabels: false }) + map.code);
      const box = document.createElement('div');
      box.innerHTML = svg;
      const el = box.querySelector('svg');
      el.setAttribute('width', el.viewBox.baseVal.width);
      el.setAttribute('height', el.viewBox.baseVal.height);
      downloadFile(MiniPadExport.sanitizeFilename(getCurrentTabName()) + '.svg', new XMLSerializer().serializeToString(el), 'image/svg+xml');
    } catch (err) {
      console.error('[Mappa]', err);
      alert(tr('Non riesco a disegnare la mappa di questa nota.'));
    }
  }

  return { outline, tree, label, toMermaid, open, close, isOpen, changed, copyCode, insertCode, downloadSvg,
    zoom: (by) => (by ? zoomTo(_zoom * by) : fit()) };
})();
