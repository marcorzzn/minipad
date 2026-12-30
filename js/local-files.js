/**
 * minipad — File .md del computer o del telefono
 * Dove il browser lo permette (Chrome ed Edge, anche su Android) una nota si può collegare a un file:
 * Ctrl+S o il pulsante Salva, oltre a salvare nel browser, riscrivono quel file. Altrove le voci di menù
 * non compaiono. Il file si scrive solo su richiesta, mai con il salvataggio automatico.
 * Con minipad installato i file arrivano anche da fuori: doppio clic su computer, "Condividi" su Android.
 */
window.MiniPadFiles = (function () {
  const KEY = 'minipad_file_';
  const TYPES = [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'], 'text/plain': ['.txt'] } }];
  // Android indica spesso i .md con un tipo generico: con un filtro non si potrebbero scegliere
  const options = (more) => (/Android/i.test(navigator.userAgent) ? { ...more } : { types: TYPES, ...more });
  const _links = new Map(); // id della nota -> { handle, name, modified, crlf, bom }
  let _writing = Promise.resolve();

  const supported = () => typeof window.showOpenFilePicker === 'function' && typeof window.showSaveFilePicker === 'function';
  const cancelled = (err) => err && err.name === 'AbortError';
  const linkOf = (id) => _links.get(id);

  /** All'avvio si ritrovano i collegamenti; quelli di note che non esistono più si tolgono. */
  async function init() {
    if (!supported()) return;
    document.querySelectorAll('.mp-files-only').forEach(el => { el.hidden = false; });
    try {
      const keys = (await idbKeyval.keys()).filter(k => String(k).startsWith(KEY));
      for (const key of keys) {
        const id = key.slice(KEY.length);
        const known = tabs.some(t => t.id === id) || trash.some(t => t.noteId === id);
        if (known) _links.set(id, await idbKeyval.get(key));
        else if (!_archiveUnreadable) await idbKeyval.del(key);
      }
    } catch (err) {
      console.warn('[File] collegamenti non letti', err);
    }
  }

  async function remember(id, link) {
    _links.set(id, link);
    try { await idbKeyval.set(KEY + id, link); } catch (err) { console.warn('[File]', err); } // vale fino alla chiusura
  }

  async function unlink(id = activeTabId) {
    _links.delete(id);
    try { await idbKeyval.del(KEY + id); } catch (err) { console.warn('[File]', err); }
  }

  /** Testo per l'editor, ricordando come il file scrive gli a capo. */
  function decode(buffer) {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
    const bom = text.startsWith('\uFEFF');
    const crlf = /\r\n/.test(text);
    return { text: (bom ? text.slice(1) : text).replace(/\r\n?/g, '\n'), bom, crlf };
  }

  function encode(text, { bom, crlf }) {
    const lf = text.replace(/\r\n?/g, '\n');
    return (bom ? '\uFEFF' : '') + (crlf ? lf.replace(/\n/g, '\r\n') : lf);
  }

  async function open() {
    let handle;
    try {
      [handle] = await window.showOpenFilePicker(options());
    } catch (err) {
      if (!cancelled(err)) alert(tr('Non riesco ad aprire il file.'));
      return;
    }
    await openHandle(handle);
  }

  async function openHandle(handle) {
    let file, content;
    try {
      file = await handle.getFile();
      content = decode(await file.arrayBuffer());
    } catch (err) {
      alert(err.name === 'TypeError'
        ? tr('Il file non è in formato UTF-8: riscriverlo rovinerebbe le lettere accentate. Usa "Apri/Importa File" per copiarlo in una nota.')
        : tr('Non riesco ad aprire il file.'));
      return;
    }
    const link = { handle, name: file.name, modified: file.lastModified, crlf: content.crlf, bom: content.bom };

    // Lo stesso file è già aperto in una nota: se il testo è uguale si torna lì, altrimenti restano entrambi
    syncOpenNote();
    for (const [id, old] of _links) {
      if (!(await old.handle.isSameEntry(handle).catch(() => false))) continue;
      const tab = tabs.find(t => t.id === id);
      if (tab && tab.content === content.text) {
        await remember(id, link);
        switchNote(id);
        return;
      }
      await unlink(id);
    }
    await remember(await noteFrom(file.name, content.text), link);
  }

  /** Una nota nuova che porta il nome del file. */
  async function noteFrom(fileName, text) {
    const name = fileName.replace(/\.[^.]+$/, '');
    await createNote(name, text);
    const tab = tabs.find(t => t.id === activeTabId);
    tab.isTitleManual = true;
    tab.name = name;
    saveToStorage();
    renderSidebar();
    return tab.id;
  }

  /** File arrivati da fuori, a editor pronto. */
  async function receive() {
    if (window.launchQueue) {
      window.launchQueue.setConsumer(async ({ files }) => {
        for (const handle of files || []) if (handle.kind === 'file') await openHandle(handle);
      });
    }
    if (!window.caches) return;
    try {
      // Da "Condividi" arriva una copia, messa da parte da sw.js: diventa una nota senza collegamento
      // Solo le cache di minipad: sullo stesso indirizzo possono vivere altri programmi
      for (const cacheName of (await caches.keys()).filter((name) => name.startsWith('minipad-v'))) {
        const cache = await caches.open(cacheName);
        for (const req of await cache.keys()) {
          if (!req.url.includes('/shared-file/')) continue;
          const res = await cache.match(req);
          if (!res || !(await cache.delete(req))) continue; // già presa da un'altra finestra
          const name = decodeURIComponent(res.headers.get('X-Name') || '') || tr('documento');
          const text = decodeCopy(await res.arrayBuffer());
          if (text === null) alert(`${tr('Questo file non contiene testo:')} ${name}`);
          else await noteFrom(name, text);
        }
      }
    } catch (err) {
      console.error('[File] condivisione', err);
    }
  }

  /** Per una copia va bene anche un testo non UTF-8: il file originale non si tocca. */
  function decodeCopy(buffer) {
    if (new Uint8Array(buffer).includes(0)) return null; // immagini, archivi, programmi
    try {
      return decode(buffer).text;
    } catch (err) {
      return new TextDecoder('windows-1252').decode(buffer).replace(/\r\n?/g, '\n');
    }
  }

  async function saveAs() {
    const id = activeTabId;
    let handle;
    try {
      handle = await window.showSaveFilePicker(options({ suggestedName: MiniPadExport.sanitizeFilename(getCurrentTabName()) + '.md' }));
    } catch (err) {
      if (!cancelled(err)) alert(tr('Non riesco a scrivere il file.'));
      return;
    }
    for (const [other, old] of _links) {
      if (other !== id && await old.handle.isSameEntry(handle).catch(() => false)) await unlink(other);
    }
    await remember(id, { handle, name: handle.name, modified: null, crlf: false, bom: false });
    await save(id);
  }

  /** Riscrive il file collegato alla nota. Restituisce il nome del file, o null se non l'ha scritto. */
  function save(id = activeTabId) {
    const link = _links.get(id);
    if (!link) return Promise.resolve(null);
    syncOpenNote();
    const tab = tabs.find(t => t.id === id);
    if (!tab) return Promise.resolve(null);
    const text = tab.content;
    // Una scrittura alla volta: due Ctrl+S ravvicinati non si pestano i piedi
    return (_writing = _writing.catch(() => {}).then(() => write(id, link, text)));
  }

  async function write(id, link, text) {
    try {
      const { handle } = link;
      if (handle.queryPermission && await handle.queryPermission({ mode: 'readwrite' }) !== 'granted' &&
          await handle.requestPermission({ mode: 'readwrite' }) !== 'granted') {
        showToast(tr('Salvata solo nel browser: manca il permesso di scrivere il file'));
        return null;
      }
      if (link.modified !== null) {
        const now = (await handle.getFile()).lastModified;
        if (now !== link.modified &&
            !confirm(tr('Il file è stato modificato da un altro programma. Vuoi sostituirlo con il testo di questa nota?'))) return null;
      }
      const out = await handle.createWritable(); // il file vecchio resta intatto fino a close()
      try {
        await out.write(encode(text, link));
        await out.close();
      } catch (err) {
        await out.abort().catch(() => {});
        throw err;
      }
      const next = { ...link, modified: (await handle.getFile()).lastModified };
      if (_links.get(id) === link) await remember(id, next);
      showToast(`${tr('Salvato in')} ${link.name}`);
      return link.name;
    } catch (err) {
      console.error('[File]', err);
      alert(`${tr('Non riesco a scrivere il file.')} (${link.name})\n${tr('La nota resta salvata in questo browser.')}`);
      return null;
    }
  }

  /** Prima di aprire il menù File: "Scollega" compare solo se la nota ha un file. */
  function renderMenu() {
    const item = document.getElementById('file-unlink');
    const link = _links.get(activeTabId);
    item.hidden = !link;
    if (link) item.textContent = `${tr('Scollega da')} ${link.name}`;
  }

  return { supported, init, receive, open, saveAs, save, unlink, renderMenu, linkOf, decode, encode };
})();
