/**
 * minipad — File .md del computer
 * Dove il browser lo permette (Chrome ed Edge su computer) una nota si può collegare a un file:
 * Ctrl+S, oltre a salvare nel browser, riscrive quel file. Altrove le voci di menù non compaiono.
 * Il file si scrive solo su richiesta, mai con il salvataggio automatico.
 */
window.MiniPadFiles = (function () {
  const KEY = 'minipad_file_';
  const TYPES = [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'], 'text/plain': ['.txt'] } }];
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
      [handle] = await window.showOpenFilePicker({ types: TYPES });
    } catch (err) {
      if (!cancelled(err)) alert(tr('Non riesco ad aprire il file.'));
      return;
    }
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
    await createNote(file.name.replace(/\.[^.]+$/, ''), content.text);
    const tab = tabs.find(t => t.id === activeTabId);
    tab.isTitleManual = true; // la nota porta il nome del file
    tab.name = file.name.replace(/\.[^.]+$/, '');
    saveToStorage();
    renderSidebar();
    await remember(tab.id, link);
  }

  async function saveAs() {
    const id = activeTabId;
    let handle;
    try {
      handle = await window.showSaveFilePicker({ types: TYPES, suggestedName: MiniPadExport.sanitizeFilename(getCurrentTabName()) + '.md' });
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

  return { supported, init, open, saveAs, save, unlink, renderMenu, linkOf, decode, encode };
})();
