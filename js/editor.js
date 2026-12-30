// ===== EasyMDE Integration =====
let easyMDE = null;

function initEasyMDE(initialContent = '') {
    const editorContainer = document.getElementById('editor-container');
    if (!editorContainer) return;

    easyMDE = new EasyMDE({
        element: editorContainer,
        initialValue: initialContent,
        spellChecker: false,
        autosave: { enabled: false },
        toolbar: false,
        status: false,
        renderingConfig: {
            codeSyntaxHighlighting: true
        },
        previewRender: function(text) {
            return null; // We use our own preview pane
        },
        placeholder: getStr('placeholder')
    });

    window.easyMDE = easyMDE;

    // CodeMirror usa Ctrl+U per annullare la selezione: qui sottolinea, come dice il pulsante
    const underline = () => insertMarkdown('<u>', '</u>');
    easyMDE.codemirror.addKeyMap({ 'Ctrl-U': underline, 'Cmd-U': underline, Enter: continueList });

    easyMDE.codemirror.on('beforeChange', trackVersion);

    // Listen for content changes
    easyMDE.codemirror.on('change', (cm, change) => {
        foldPhotos(cm, change);
        if (_loadingNote) return; // cambio nota: non è l'utente che scrive
        handleInput();
        refreshFindCount();
    });

    // Listen for scroll to sync with preview
    easyMDE.codemirror.on('scroll', syncScrollFromEditor);

    // Setup paste handler for LaTeX
    setupPasteHandler();
}

// ===== Elenchi =====
const LIST_LINE = /^((?:[ \t]|>)*)([-*+]|(\d{1,9})([.)]))([ \t]+)(\[[ xX]\](?:[ \t]+|$))?(.*)$/;

/** La riga è dentro una formula $$ ... $$? Si guarda dal titolo precedente in poi. */
function insideMath(cm, line) {
    let open = false;
    for (let i = line - 1; i >= 0 && i > line - 200; i--) {
        const text = cm.getLine(i);
        if (/^#{1,6}\s/.test(text)) break;
        if (text.split('$$').length % 2 === 0) open = !open;
    }
    return open;
}

/**
 * Invio in un elenco. EasyMDE continua già gli elenchi semplici: qui solo i casi che sbaglia
 * (caselle numerate o con la X maiuscola, elenchi citati, voci annidate vuote, formule).
 */
function continueList(cm) {
    const pass = cm.constructor.Pass;
    const { line, ch } = cm.getCursor();
    const text = cm.getLine(line);
    const m = cm.listSelections().length === 1 && !cm.somethingSelected() && text.length < 5000 && text.match(LIST_LINE);
    if (!m) return pass;
    const [, indent, marker, num, dot, space, task, rest] = m;
    if (ch < text.length - rest.length) return pass;
    if (cm.constructor.innerMode(cm.getMode(), cm.getStateAfter(line)).state.fencedEndRE) return pass;
    if (insideMath(cm, line)) return cm.replaceSelection('\n');

    if (!rest.trim()) {
        // Voce annidata vuota: torna al livello sopra, come nei programmi di scrittura
        const width = s => s.replace(/\t/g, '    ').length;
        if (!indent || indent.includes('>')) return pass;
        for (let i = line - 1; i >= 0 && i > line - 200; i--) {
            const up = cm.getLine(i).match(LIST_LINE);
            if (!up || width(up[1]) >= width(indent)) continue;
            const next = up[1] + (up[3] ? (+up[3] + 1) + up[4] : up[2]) + up[5] + (up[6] ? '[ ] ' : '');
            return cm.replaceRange(next, { line, ch: 0 }, { line, ch: text.length });
        }
        return pass;
    }

    const quoted = indent.includes('>');
    if (!quoted && !(task && (num || /X/.test(task)))) return pass;
    cm.operation(() => {
        cm.execCommand('newlineAndIndentContinueMarkdownList'); // rinumera anche le voci dopo
        cm.replaceSelection((quoted ? (num ? (+num + 1) + dot : marker) + space : '') + (task ? '[ ] ' : ''));
    });
}

function getEditorContent() {
    return easyMDE ? easyMDE.value() : '';
}

function setEditorContent(content) {
    if (easyMDE) {
        easyMDE.value(content);
    }
}

// ===== Foto incorporate =====
// Una foto è una riga di milioni di caratteri: l'editor ne mostra solo un'etichetta.
// Il testo della nota non cambia.
function foldPhotos(cm, change) {
    if (!cm.markText) return;
    const first = change ? change.from.line : 0;
    const last = change ? first + change.text.length - 1 : cm.lineCount() - 1;
    for (let line = first; line <= last; line++) {
        const text = cm.getLine(line);
        if (!text || text.length < 1000 || !text.includes('data:image/')) continue;
        MiniPadPreview.replacePhotos(text, (data, at) => {
            const from = { line, ch: at }, to = { line, ch: at + data.length };
            if (cm.findMarks(from, to).some(mark => mark.mpPhoto)) return '';
            const label = document.createElement('span');
            label.className = 'mp-photo-fold';
            const mb = data.length * 0.75 / 1048576;
            label.textContent = getStr('photo') + ' ' + (mb >= 0.1 ? mb.toFixed(1) + ' MB' : Math.ceil(mb * 1024) + ' KB');
            cm.markText(from, to, { replacedWith: label, atomic: true }).mpPhoto = true;
            return '';
        });
    }
}

// ===== Undo History (una per nota) =====
let _loadingNote = false;
let _editorNoteId = null;
const _noteHistory = new Map();

function openNoteInEditor(tab) {
    if (!easyMDE || tab.id === _editorNoteId) return;
    const cm = easyMDE.codemirror;
    if (_editorNoteId !== null) {
        _noteHistory.set(_editorNoteId, { content: getEditorContent(), history: cm.getHistory() });
    }
    _editorNoteId = tab.id;
    _loadingNote = true;
    try { setEditorContent(tab.content); } finally { _loadingNote = false; }
    cm.clearHistory();
    // La cronologia vale solo per il testo su cui è nata
    const saved = _noteHistory.get(tab.id);
    if (saved && saved.content === getEditorContent()) cm.setHistory(saved.history);
}

/** Aggiorna l'editor quando la nota aperta cambia fuori dall'editor. */
function refreshOpenNote(tab) {
    const cm = easyMDE.codemirror;
    const cursor = cm.getCursor();
    const scroll = cm.getScrollInfo();
    _loadingNote = true;
    try { setEditorContent(tab.content); } finally { _loadingNote = false; }
    cm.setCursor(cursor);
    cm.scrollTo(scroll.left, scroll.top);
    updatePreviewWithContent(tab.content);
    updateStats();
}

// ===== Versioni precedenti =====
// Ogni nota ha la sua cronologia, in un database a parte: scriverla non fa aspettare le note.
// Si conserva il testo com'era prima della prima modifica, ogni 10 minuti di scrittura
// e prima di ogni cancellazione grossa.
// Chiavi: "<id nota>" -> { versions, photos: { impronta: caratteri } }; "<id nota>/photo/<impronta>" -> foto
const VERSIONS_LIMIT = 30;
const VERSIONS_MAX_SIZE = 100000000;  // caratteri per nota
const VERSION_EVERY = 10 * 60000;
const BIG_DELETE = 100;               // caratteri
const ORPHAN_DAYS = 30;
const _lastVersion = new Map();       // nota -> ora dell'ultima versione in questa sessione
let _erasing = null;                  // cancellazioni piccole una dopo l'altra: { id, name, content, size }
let _versionQueue = Promise.resolve();
let _versionStore = null;

/** Prima di ogni modifica dell'utente decide se il testo attuale va conservato. */
function trackVersion(cm, change) {
    if (_loadingNote) return;
    const tab = tabs.find(t => t.id === _editorNoteId);
    if (!tab) return;
    const { from, to } = change;
    const removed = from.line === to.line ? to.ch - from.ch : cm.getRange(from, to).length;

    if (removed >= BIG_DELETE || change.origin === 'setValue' ||
        Date.now() - (_lastVersion.get(tab.id) || 0) >= VERSION_EVERY) {
        syncOpenNote();
        _erasing = null;
        keepVersion(tab.id, tab.name, tab.content);
    } else if (removed > 0) {
        if (!_erasing || _erasing.id !== tab.id) _erasing = { id: tab.id, name: tab.name, content: tab.content, size: 0 };
        _erasing.size += removed;
        if (_erasing.size >= BIG_DELETE) {
            keepVersion(_erasing.id, _erasing.name, _erasing.content);
            _erasing = null;
        }
    } else {
        _erasing = null;
    }
}

function keepVersion(noteId, name, content) {
    _lastVersion.set(noteId, Date.now());
    if (!content.trim()) return;
    _versionQueue = _versionQueue.then(async () => {
        try {
            // Le versioni non devono togliere spazio alle note
            const space = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
            if (space && space.quota && space.usage / space.quota > 0.8) return;
            await addVersion(noteId, name, content);
        } catch (e) {
            console.warn("Versione non conservata", e);
        }
    });
}

/** Una transazione sulle cronologie; work riceve l'archivio e una lettura con risposta. */
async function onVersions(work) {
    if (!hasArchive()) return;
    if (!_versionStore) _versionStore = idbKeyval.createStore('minipad-versions', 'versions');
    await _versionStore('readwrite', store => new Promise((resolve, reject) => {
        const tx = store.transaction;
        tx.oncomplete = resolve;
        tx.onabort = tx.onerror = () => reject(tx.error || new Error('transazione annullata'));
        work(store, (request, then) => {
            request.onsuccess = () => {
                try { then(request.result); } catch (e) { reject(e); tx.abort(); }
            };
        });
    }));
}

const photoStoreKey = (noteId, key) => noteId + '/photo/' + key;

/** Impronta di tutta la foto: due foto quasi uguali non devono confondersi. */
function photoHash(data) {
    let a = 0x811c9dc5, b = 0x1b873593;
    for (let i = 0; i < data.length; i++) {
        const c = data.charCodeAt(i);
        a = Math.imul(a ^ c, 0x01000193);
        b = Math.imul(b + c, 0x5bd1e995) ^ (b >>> 15);
    }
    return data.length + '-' + (a >>> 0) + '-' + (b >>> 0);
}

let _hashed = new Map(); // impronta veloce -> { data, key }: le foto dell'ultimo testo esaminato

/** Testo con un riferimento al posto di ogni foto, e le foto a parte. Tra una foto e l'altra si può scrivere. */
async function splitPhotos(content) {
    const found = [];
    const marked = MiniPadPreview.replacePhotos(content, data => { found.push(data); return PHOTO_REF + '-;'; });
    const photos = new Map(), hashed = new Map(), keys = [];
    for (const data of found) {
        const quick = photoKey(data);
        const known = _hashed.get(quick);
        let key;
        if (known && known.data === data) {
            key = known.key;
        } else {
            key = photoHash(data);
            await new Promise(resolve => setTimeout(resolve, 0));
        }
        hashed.set(quick, { data, key });
        photos.set(key, data);
        keys.push(key);
    }
    _hashed = hashed;
    let i = 0;
    const text = found.length ? marked.split(PHOTO_REF + '-;').map(part => part + (i < keys.length ? PHOTO_REF + keys[i++] + ';' : '')).join('') : marked;
    return { text, photos };
}

const photoKeysIn = text => (text.match(PHOTO_REFS) || []).map(ref => ref.slice(PHOTO_REF.length, -1));

async function addVersion(noteId, name, content) {
    const { text, photos } = await splitPhotos(content);
    await onVersions((store, read) => read(store.get(noteId), record => {
        const old = record || { versions: [], photos: {} };
        const last = old.versions[old.versions.length - 1];
        if (last && last.content === text) return;
        const now = Date.now();
        let versions = thinVersions([...old.versions, { at: now, name, content: text }], now);

        let used;
        const size = () => {
            used = {};
            versions.forEach(v => photoKeysIn(v.content).forEach(key => {
                used[key] = photos.has(key) ? photos.get(key).length : old.photos[key];
            }));
            return versions.reduce((n, v) => n + v.content.length, 0) +
                Object.values(used).reduce((n, x) => n + (x || 0), 0);
        };
        while (size() > VERSIONS_MAX_SIZE && versions.length > 1) versions = versions.slice(1);

        // Si scrivono solo le foto nuove e si tolgono quelle che nessuna versione usa più
        photos.forEach((data, key) => {
            if (key in used && !(key in old.photos)) store.put(data, photoStoreKey(noteId, key));
        });
        Object.keys(old.photos).forEach(key => { if (!(key in used)) store.delete(photoStoreKey(noteId, key)); });
        store.put({ versions, photos: used }, noteId);
    }));
}

/** Oltre il limite toglie le versioni più ravvicinate: restano fitte le recenti, rade le vecchie. */
function thinVersions(versions, now) {
    const list = [...versions];
    while (list.length > VERSIONS_LIMIT) {
        let drop = 1, least = Infinity;
        for (let i = 1; i < list.length - 5; i++) {
            const gap = (list[i + 1].at - list[i - 1].at) / (now - list[i].at + 1);
            if (gap < least) { least = gap; drop = i; }
        }
        list.splice(drop, 1);
    }
    return list;
}

async function readVersions(noteId) {
    let record;
    await onVersions((store, read) => read(store.get(noteId), result => { record = result; }));
    return record || { versions: [], photos: {} };
}

/** Il testo completo di una versione, con le sue foto. */
async function versionText(noteId, version) {
    const photos = new Map();
    const keys = photoKeysIn(version.content);
    if (keys.length) await onVersions((store, read) => keys.forEach(key =>
        read(store.get(photoStoreKey(noteId, key)), data => { if (data) photos.set(key, data); })));
    return restorePhotos(version.content, photos);
}

/** Eliminazione definitiva: se nessun'altra copia della nota la usa, sparisce anche la cronologia. */
function dropVersions(noteIds) {
    const gone = noteIds.filter(id => !tabs.some(t => t.id === id) && !trash.some(t => t.noteId === id));
    if (gone.length) removeVersions(() => gone);
}

/** Cronologie di note che non esistono più, lasciate in pace per 30 giorni. */
function dropOrphanVersions() {
    const known = new Set([...tabs.map(t => t.id), ...trash.map(t => t.noteId)]);
    removeVersions(ids => ids.filter(id => !known.has(id)), Date.now() - ORPHAN_DAYS * 86400000);
}

function removeVersions(choose, olderThan = Infinity) {
    _versionQueue = _versionQueue.then(async () => {
        try {
            await onVersions((store, read) => read(store.getAllKeys(), keys => {
                const ids = keys.filter(k => !String(k).includes('/photo/'));
                choose(ids).forEach(id => read(store.get(id), record => {
                    const list = (record && record.versions) || [];
                    if (list.length && list[list.length - 1].at >= olderThan) return;
                    keys.filter(k => k === id || String(k).startsWith(id + '/photo/')).forEach(k => store.delete(k));
                }));
            }));
        } catch (e) {
            console.warn("Cronologia non eliminata", e);
        }
    });
}

async function openVersions() {
    const tab = tabs.find(t => t.id === _editorNoteId);
    if (!tab) return;
    syncOpenNote();
    const list = document.getElementById('versions-list');
    list.textContent = '';
    document.getElementById('versions-modal-overlay').classList.add('is-open');
    let record, current;
    try {
        current = (await splitPhotos(tab.content)).text;
        record = await withTimeout(_versionQueue.then(() => readVersions(tab.id)), ARCHIVE_TIMEOUT);
    } catch (e) {
        console.warn("Versioni non lette", e);
    }
    if (tab.id !== _editorNoteId) return;
    renderVersions(list, tab, record, current);
}

function closeVersions() {
    document.getElementById('versions-modal-overlay').classList.remove('is-open');
}

function renderVersions(list, tab, record, current) {
    const add = (parent, tag, className, text) => {
        const el = document.createElement(tag);
        el.className = className;
        el.textContent = text;
        parent.appendChild(el);
        return el;
    };
    list.textContent = '';
    if (!record || !record.versions.length) {
        add(list, 'p', 'mp-trash-empty', getStr(record ? 'versions_none' : 'versions_unreadable'));
        return;
    }
    const locale = currentLang === 'it' ? 'it-IT' : 'en-US';
    const now = new Set(current.split('\n').map(l => l.trim()));
    [...record.versions].reverse().forEach(version => {
        // Si mostra ciò che serve per riconoscerla: le righe che adesso non ci sono
        const missing = version.content.split('\n').map(l => l.trim()).filter(l => l && !now.has(l));
        const text = missing.join(' ').replace(PHOTO_REFS, '[' + getStr('photo') + ']').slice(0, 300);
        const row = add(list, 'div', 'mp-trash-item', '');
        const info = add(row, 'div', 'mp-trash-info', '');
        add(info, 'div', 'mp-trash-name', new Date(version.at).toLocaleString(locale, {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
        }));
        add(info, 'div', 'mp-version-text', text || getStr('versions_same'));
        const use = action => async () => {
            try {
                const text = await withTimeout(versionText(tab.id, version), ARCHIVE_TIMEOUT * 4);
                closeVersions();
                action(text);
            } catch (e) {
                console.warn("Versione non letta", e);
                alert(getStr('versions_unreadable'));
            }
        };
        add(row, 'button', 'mp-modal-btn', getStr('trash_restore')).onclick = use(text => {
            if (tab.id !== _editorNoteId) return;
            setEditorContent(text); // il testo di adesso diventa a sua volta una versione
            saveToStorage();
        });
        add(row, 'button', 'mp-modal-btn', getStr('versions_open')).onclick = use(text => createNote(version.name, text));
    });
}

// ===== Scroll Sync =====
let _scrollSyncRAF = null;
let _previewPaneEl = null;

function syncScrollFromEditor() {
    if (_scrollSyncRAF) return;
    _scrollSyncRAF = requestAnimationFrame(() => {
        _scrollSyncRAF = null;
        if (!_previewPaneEl) _previewPaneEl = document.getElementById('preview-pane');
        if (!_previewPaneEl || !easyMDE) return;

        const scrollInfo = easyMDE.codemirror.getScrollInfo();
        const maxEditorScroll = scrollInfo.height - scrollInfo.clientHeight;
        if (maxEditorScroll <= 0) return;
        // Agli estremi e a metà nota l'anteprima mostra la stessa riga dell'editor
        const cm = easyMDE.codemirror;
        if (scrollInfo.top > 0 && scrollInfo.top < maxEditorScroll && typeof MiniPadPreview !== 'undefined' &&
            MiniPadPreview.showLine(cm.lineAtHeight(scrollInfo.top, 'local'), false)) return;

        const ratio = scrollInfo.top / maxEditorScroll;
        const maxPreviewScroll = _previewPaneEl.scrollHeight - _previewPaneEl.clientHeight;
        _previewPaneEl.scrollTop = ratio * maxPreviewScroll;
    });
}



// ===== Paste Handler for AI LaTeX =====
function setupPasteHandler() {
    if (!easyMDE) return;
    const cm = easyMDE.codemirror;
    cm.getWrapperElement().addEventListener('paste', (event) => {
        if (typeof MiniPadSmartPaste !== 'undefined') {
            if (MiniPadSmartPaste.handlePaste(event, cm)) {
                updateStats();
                updatePreview();
            }
        }
    }, true);
}

// ===== Groups System =====
// Nota: 'groups' è dichiarato in main.js come variabile globale

function createGroup(name) {
    const newGroup = {
        id: 'group-' + Date.now(),
        name: name.trim() || tr('Nuovo Gruppo'),
        collapsed: false,
        createdAt: Date.now()
    };
    groups.push(newGroup);
    saveToStorage();
    renderSidebar();
}

function deleteGroup(groupId) {
    tabs.forEach(tab => {
        if (tab.groupId === groupId) tab.groupId = null;
    });
    groups = groups.filter(g => g.id !== groupId);
    saveToStorage();
    renderSidebar();
}

function renameGroup(groupId, newName) {
    const group = groups.find(g => g.id === groupId);
    if (group) {
        group.name = newName.trim();
        saveToStorage();
        renderSidebar();
    }
}

function toggleGroupCollapse(groupId) {
    const group = groups.find(g => g.id === groupId);
    if (group) {
        group.collapsed = !group.collapsed;
        saveToStorage();
        renderSidebar();
    }
}

function createGroupPrompt() {
    const name = prompt(getStr('new_group_prompt'));
    if (name && name.trim()) {
        createGroup(name);
    }
    closeAllMenus();
}

/** `unpin`: la nota è stata trascinata sul gruppo, quindi lì si deve vedere. */
function moveTabToGroup(tabId, groupId, unpin) {
    const tab = tabs.find(t => t.id === tabId);
    if (tab) {
        tab.groupId = groupId || null;
        if (unpin) delete tab.pinned;
        saveToStorage();
        renderSidebar();
    }
}

// ===== Note CRUD Operations =====
function newNote() {
    createNote(getStr('new_tab_name'), "");
    closeAllMenus();
}

function switchNote(id) {
    syncOpenNote();
    activeTabId = id;
    try {
        localStorage.setItem('minipad_active_tab', id);
    } catch(e) {}
    const tab = tabs.find(t => t.id === id);
    if (tab) {
        openNoteInEditor(tab);
        updatePreviewWithContent(tab.content);
        // Refresh CodeMirror after content change to recalculate scroll bounds
        if (easyMDE) {
            setTimeout(() => easyMDE.codemirror.refresh(), 50);
        }
    }
    renderSidebar();
    updateStats();
    if (findBarVisible) highlightFind();
}

function deleteNote(e, id) {
    e.stopPropagation();
    syncOpenNote();
    if (tabs.length === 1) {
        if (!confirm(getStr('tab_close_confirm'))) return;
        moveToTrash(tabs[0]);
        tabs[0].content = "";
        tabs[0].name = getStr('tab_untitled');
        tabs[0].isTitleManual = false;
        delete tabs[0].pinned;
        if (easyMDE) refreshOpenNote(tabs[0]);
        saveToStorage();
        switchNote(tabs[0].id);
        return;
    }
    if (!confirm(getStr('delete_tab_confirm'))) return;
    const deleted = tabs.find(t => t.id === id);
    if (deleted) moveToTrash(deleted);
    tabs = tabs.filter(t => t.id !== id);
    _noteHistory.delete(id);
    saveToStorage();
    if (activeTabId === id) switchNote(tabs[tabs.length - 1].id);
    else renderSidebar();
}

// ===== Trash =====
const TRASH_LIMIT = 20;

// Le note appena eliminate stanno in cima; le più vecchie oltre il limite escono
function trimTrash() {
    trash = [...trash].sort((a, b) => b.deletedAt - a.deletedAt).slice(0, TRASH_LIMIT);
}

function moveToTrash(tab) {
    if (!tab.content.trim()) return; // nota vuota: niente da conservare
    const deletedAt = Math.max(Date.now(), trash.length ? trash[0].deletedAt + 1 : 0);
    const id = 'trash-' + deletedAt + '-' + Math.random().toString(36).slice(2, 8);
    trash.push({ ...tab, id, noteId: tab.id, deletedAt });
    trimTrash();
}

function restoreFromTrash(trashId) {
    const item = trash.find(t => t.id === trashId);
    if (!item) return;
    const { noteId, deletedAt, ...tab } = item;
    tab.id = tabs.some(t => t.id === noteId) ? noteId + '_' + deletedAt : noteId;
    tabs.push(tab);
    trash = trash.filter(t => t.id !== trashId);
    releaseOrphanTabs();
    saveToStorage();
    switchNote(tab.id);
}

function deleteFromTrash(trashId) {
    if (!confirm(getStr('trash_delete_confirm'))) return;
    const gone = trash.filter(t => t.id === trashId).map(t => t.noteId);
    trash = trash.filter(t => t.id !== trashId);
    dropVersions(gone);
    saveToStorage();
    renderTrash();
}

function emptyTrash() {
    if (trash.length === 0 || !confirm(getStr('trash_empty_confirm'))) return;
    const gone = trash.map(t => t.noteId);
    trash = [];
    dropVersions(gone);
    saveToStorage();
    renderTrash();
}

function openTrash() {
    renderTrash();
    document.getElementById('trash-modal-overlay').classList.add('is-open');
}

function closeTrash() {
    document.getElementById('trash-modal-overlay').classList.remove('is-open');
}

function renderTrash() {
    const label = document.getElementById('trash-label');
    if (label) label.textContent = `${getStr('trash')} (${trash.length})`;
    const list = document.getElementById('trash-list');
    if (!list) return;
    list.textContent = '';
    document.getElementById('trash-empty-btn').disabled = trash.length === 0;

    const add = (parent, tag, className, text) => {
        const el = document.createElement(tag);
        el.className = className;
        el.textContent = text;
        parent.appendChild(el);
        return el;
    };
    if (trash.length === 0) add(list, 'p', 'mp-trash-empty', getStr('trash_empty_state'));
    const locale = currentLang === 'it' ? 'it-IT' : 'en-US';
    trash.forEach(item => {
        const row = add(list, 'div', 'mp-trash-item', '');
        const info = add(row, 'div', 'mp-trash-info', '');
        add(info, 'div', 'mp-trash-name', item.name || getStr('tab_untitled'));
        add(info, 'div', 'mp-trash-text', item.content.trim().slice(0, 200));
        add(info, 'div', 'mp-trash-date', getStr('trash_deleted_on') + new Date(item.deletedAt).toLocaleString(locale, {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
        }));
        add(row, 'button', 'mp-modal-btn', getStr('trash_restore')).onclick = () => restoreFromTrash(item.id);
        add(row, 'button', 'mp-modal-btn', getStr('trash_delete')).onclick = () => deleteFromTrash(item.id);
    });
}

async function createNote(name, content) {
    const id = addNote(name, content);
    await saveToStorage();
    switchNote(id);
}

function addNote(name, content) {
    const id = Date.now().toString();
    const dateStr = new Date().toLocaleString(currentLang === 'it' ? 'it-IT' : 'en-US', { 
        day: '2-digit', 
        month: 'short', 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    tabs.push({ 
        id, 
        name, 
        content, 
        groupId: null,
        isTitleManual: false,
        updatedAt: dateStr 
    });
    return id;
}

/** Copia la nota subito sotto l'originale e la apre. */
function duplicateNote(tabId) {
    syncOpenNote();
    const original = tabs.find(t => t.id === tabId);
    if (!original) return;
    const id = addNote(`${original.name} ${tr('(copia)')}`, original.content);
    const copy = tabs.pop();
    copy.groupId = original.groupId;
    copy.isTitleManual = true; // altrimenti riprenderebbe il titolo dell'originale
    tabs.splice(tabs.indexOf(original) + 1, 0, copy);
    saveToStorage();
    switchNote(id);
}

function pinNote(tabId, pinned) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;
    if (pinned) tab.pinned = true;
    else delete tab.pinned;
    saveToStorage();
    renderSidebar();
}

// ===== Title Management =====
function updateTabTitleFromContent(tab) {
    if (tab.isTitleManual) return; // Don't overwrite manual titles

    // Solo la prima riga con del testo: la nota può essere enorme
    const start = tab.content.search(/\S/);
    const end = tab.content.indexOf('\n', start);
    const lines = [start < 0 ? '' : tab.content.slice(start, end < 0 ? undefined : end).trimEnd()];
    let newTitle = '';
    
    // Check for markdown headings
    if (lines[0].startsWith('# ')) {
        newTitle = lines[0].substring(2).trim();
    } else if (lines[0].startsWith('## ')) {
        newTitle = lines[0].substring(3).trim();
    } else {
        // Use first line or fallback (fino a 120 caratteri per evitare troncamenti)
        newTitle = lines[0].trim().substring(0, 120) || getStr('new_tab_name');
    }
    
    // Note create dall'indice chat: il nome è la domanda, senza fumetto e "Turno 1 —"
    newTitle = newTitle.replace(/^\u{1F4AC}\s*(?:Turno|Turn)\s+\d+\s*[—–-]\s*(?=\S)/u, '');

    tab.name = newTitle.substring(0, 120);
}

function renameTab(tabId) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    const newName = prompt(getStr('rename_tab_prompt'), tab.name);
    if (newName && newName.trim()) {
        tab.name = newName.trim().substring(0, 120);
        tab.isTitleManual = true;
        saveToStorage();
        renderSidebar();
    }
}

function resetTabTitle(tabId) {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;
    
    tab.isTitleManual = false;
    updateTabTitleFromContent(tab);
    saveToStorage();
    renderSidebar();
}

// ===== Sidebar Rendering with Groups =====
function renderSidebar() {
    const list = document.getElementById('tabs-list');
    const searchEl = document.getElementById('sidebar-search');
    const query = searchEl ? searchEl.value.toLowerCase() : '';
    if (!list) return;
    renderTrash();
    list.innerHTML = '';

    // Create uncategorized group
    const uncategorizedGroup = { 
        id: null, 
        name: getStr('uncategorized_group'), 
        collapsed: false 
    };
    
    // Combine all groups
    const pinnedGroup = { id: 'pinned', name: tr('Fissate'), collapsed: false };
    const allGroups = [...(tabs.some(t => t.pinned) ? [pinnedGroup] : []), uncategorizedGroup, ...groups];

    allGroups.forEach(group => {
        // Filter tabs for this group
        const groupTabs = tabs.filter(t => {
            if (group === pinnedGroup || t.pinned) return group === pinnedGroup && !!t.pinned;
            if (group.id === null) return !t.groupId;
            return t.groupId === group.id;
        });

        // Apply search filter
        const filteredTabs = groupTabs.filter(tab => {
            if (!query) return true;
            return tab.name.toLowerCase().includes(query) || 
                   tab.content.toLowerCase().includes(query);
        });

        // Skip empty groups when searching
        if (query && filteredTabs.length === 0) return;

        // Group header
        const groupHeader = document.createElement('div');
        groupHeader.className = 'sidebar-group-header';
        
        let headerDragEvents = '';
        if (group === pinnedGroup) {
            headerDragEvents = `
                ondragover="event.preventDefault(); this.classList.add('drag-over');"
                ondragleave="this.classList.remove('drag-over');"
                ondrop="event.preventDefault(); this.classList.remove('drag-over'); pinNote(event.dataTransfer.getData('text/plain'), true);"
            `;
        } else if (group.id !== null) {
            headerDragEvents = `
                ondragover="event.preventDefault(); this.classList.add('drag-over');"
                ondragleave="this.classList.remove('drag-over');"
                ondrop="event.preventDefault(); this.classList.remove('drag-over'); moveTabToGroup(event.dataTransfer.getData('text/plain'), '${group.id}', true);"
            `;
        } else {
            headerDragEvents = `
                ondragover="event.preventDefault(); this.classList.add('drag-over');"
                ondragleave="this.classList.remove('drag-over');"
                ondrop="event.preventDefault(); this.classList.remove('drag-over'); moveTabToGroup(event.dataTransfer.getData('text/plain'), null, true);"
            `;
        }

        const isUncategorized = group.id === null || group === pinnedGroup; // sezione fissa, senza pulsanti
        const icon = (name) => `<svg class="mp-i"><use href="#${name}"/></svg>`;
        
        groupHeader.innerHTML = `
            <div style="display:flex; width:100%; align-items:center;" ${headerDragEvents}>
                <span class="group-toggle${group.collapsed ? ' is-collapsed' : ''}">${isUncategorized ? '' : icon('i-caret')}</span>
                <span class="group-name">${escapeHtml(group.name)}</span>
                ${!isUncategorized ? `
                    <span class="group-actions">
                        <button class="group-btn" title="${tr('Rinomina')}">${icon('i-rename')}</button>
                        <button class="group-btn" title="${tr('Elimina')}">${icon('i-trash')}</button>
                    </span>
                ` : ''}
            </div>
        `;

        // Toggle collapse
        const toggleBtn = groupHeader.querySelector('.group-toggle');
        if (toggleBtn && !isUncategorized) {
            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleGroupCollapse(group.id);
            });
        }

        // Group action buttons
        const actionBtns = groupHeader.querySelectorAll('.group-btn');
        if (!isUncategorized) {
            actionBtns[0]?.addEventListener('click', (e) => {
                e.stopPropagation();
                const newName = prompt(getStr('rename_group_prompt'), group.name);
                if (newName) renameGroup(group.id, newName);
            });
            actionBtns[1]?.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(getStr('delete_group_confirm'))) {
                    deleteGroup(group.id);
                }
            });
        }

        list.appendChild(groupHeader);

        // Render tabs if not collapsed
        const isCollapsed = isUncategorized ? false : group.collapsed;
        if (!isCollapsed) {
            filteredTabs.forEach(tab => {
                const tabElement = createTabElement(tab);
                list.appendChild(tabElement);
            });
        }
    });
}

function createTabElement(tab) {
    const div = document.createElement('div');
    div.className = `sidebar-item ${tab.id === activeTabId ? 'active' : ''}`;
    div.draggable = true;
    div.onclick = () => switchNote(tab.id);

    // Drag events for reordering
    div.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', tab.id);
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => div.classList.add('dragging'), 0);
    });

    div.addEventListener('dragend', () => {
        div.classList.remove('dragging');
        document.querySelectorAll('.sidebar-item').forEach(el => {
            el.classList.remove('drag-over-above', 'drag-over-below');
        });
    });

    div.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const rect = div.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (e.clientY < midY) {
            div.classList.add('drag-over-above');
            div.classList.remove('drag-over-below');
        } else {
            div.classList.add('drag-over-below');
            div.classList.remove('drag-over-above');
        }
    });

    div.addEventListener('dragleave', () => {
        div.classList.remove('drag-over-above', 'drag-over-below');
    });

    div.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation(); // prevent group header from catching it
        div.classList.remove('drag-over-above', 'drag-over-below');
        
        const draggedId = e.dataTransfer.getData('text/plain');
        if (draggedId === tab.id) return;
        
        const rect = div.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const insertAfter = e.clientY >= midY;

        reorderTab(draggedId, tab.id, insertAfter);
    });

    const leftDiv = document.createElement('div');
    leftDiv.style.display = 'flex';
    leftDiv.style.flexDirection = 'column';
    leftDiv.style.flex = '1';
    leftDiv.style.overflow = 'hidden';
    leftDiv.style.pointerEvents = 'none'; // so drag events hit the parent

    const nameSpan = document.createElement('span');
    nameSpan.textContent = tab.name;
    nameSpan.style.whiteSpace = 'nowrap';
    nameSpan.style.overflow = 'hidden';
    nameSpan.style.textOverflow = 'ellipsis';
    nameSpan.title = tr('Doppio clic per rinominare');
    nameSpan.style.pointerEvents = 'auto';
    nameSpan.ondblclick = (e) => {
        e.stopPropagation();
        renameTab(tab.id);
    };

    if (tab.isTitleManual) {
        nameSpan.style.fontWeight = 'bold';
    }

    const dateSpan = document.createElement('span');
    dateSpan.className = 'sidebar-item-date';
    dateSpan.textContent = localDate(tab.updatedAt) || tr('Ora');

    leftDiv.appendChild(nameSpan);
    leftDiv.appendChild(dateSpan);

    const closeBtn = document.createElement('div');
    closeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    closeBtn.style.opacity = '0.5';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.marginLeft = '8px';
    closeBtn.onmouseenter = () => closeBtn.style.color = '#e81123';
    closeBtn.onmouseleave = () => closeBtn.style.color = '';
    closeBtn.onclick = (e) => deleteNote(e, tab.id);

    div.oncontextmenu = (e) => {
        e.preventDefault();
        showTabContextMenu(e, tab.id, tab.name);
    };

    // Sugli schermi touch il clic destro non c'è: questo pulsante apre lo stesso menù
    const menuBtn = document.createElement('button');
    menuBtn.className = 'sidebar-item-menu';
    menuBtn.type = 'button';
    menuBtn.setAttribute('aria-label', tr('Menù della nota'));
    menuBtn.innerHTML = '<svg class="mp-i"><use href="#i-menu"/></svg>';
    menuBtn.onclick = (e) => {
        e.stopPropagation(); // il clic sulla pagina chiude il menù
        showTabContextMenu(e, tab.id, tab.name);
    };

    div.appendChild(leftDiv);
    div.appendChild(menuBtn);
    if (!tab.pinned) div.appendChild(closeBtn); // una nota fissata si elimina solo dal menù
    
    return div;
}

function reorderTab(draggedId, targetId, insertAfter) {
    const draggedIndex = tabs.findIndex(t => t.id === draggedId);
    let targetIndex = tabs.findIndex(t => t.id === targetId);
    
    if (draggedIndex === -1 || targetIndex === -1) return;
    
    const [draggedTab] = tabs.splice(draggedIndex, 1);
    
    // Update target index if it shifted during splice
    targetIndex = tabs.findIndex(t => t.id === targetId);
    
    // Tra le fissate la nota conserva il suo gruppo; altrove prende quello della nota vicina
    if (tabs[targetIndex].pinned) {
        draggedTab.pinned = true;
    } else {
        delete draggedTab.pinned;
        draggedTab.groupId = tabs[targetIndex].groupId;
    }
    
    if (insertAfter) {
        tabs.splice(targetIndex + 1, 0, draggedTab);
    } else {
        tabs.splice(targetIndex, 0, draggedTab);
    }
    
    saveToStorage();
    renderSidebar();
}

let contextMenuEl = null;

function hideTabContextMenu() {
    if (contextMenuEl) {
        contextMenuEl.style.display = 'none';
    }
}

document.addEventListener('click', hideTabContextMenu);

function showTabContextMenu(e, tabId, tabName) {
    if (!contextMenuEl) {
        contextMenuEl = document.createElement('div');
        contextMenuEl.id = 'custom-context-menu';
        document.body.appendChild(contextMenuEl);
    }
    
    const { pinned = false, groupId } = tabs.find(t => t.id === tabId) || {};
    const groupOptions = groups.map(g => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('');
    
    contextMenuEl.innerHTML = `
        <div class="dropdown-item" id="ctx-pin">${pinned ? tr('Non fissare più') : tr('Fissa in alto')}</div>
        <div class="dropdown-item" id="ctx-rename">${tr('Rinomina')}</div>
        <div class="dropdown-item" id="ctx-duplicate">${tr('Duplica')}</div>
        <div class="dropdown-row" onclick="event.stopPropagation()">
            <label for="ctx-group-select">${tr('Sposta in:')}</label>
            <select id="ctx-group-select" class="mp-field">
                <option value="">${tr('(Senza Gruppo)')}</option>
                ${groupOptions}
            </select>
        </div>
        <div class="dropdown-item" id="ctx-delete">${tr('Elimina')}</div>
    `;
    
    contextMenuEl.style.display = 'block';
    // Vicino ai bordi il menù si sposta per restare tutto visibile
    contextMenuEl.style.left = `${Math.max(8, Math.min(e.pageX, window.innerWidth - contextMenuEl.offsetWidth - 8))}px`;
    contextMenuEl.style.top = `${Math.max(8, Math.min(e.pageY, window.innerHeight - contextMenuEl.offsetHeight - 8))}px`;
    
    document.getElementById('ctx-pin').onclick = () => {
        hideTabContextMenu();
        pinNote(tabId, !pinned);
    };

    document.getElementById('ctx-duplicate').onclick = () => {
        hideTabContextMenu();
        duplicateNote(tabId);
    };

    document.getElementById('ctx-rename').onclick = () => {
        hideTabContextMenu();
        renameTab(tabId);
    };
    
    const groupSelect = document.getElementById('ctx-group-select');
    groupSelect.value = groupId || '';
    groupSelect.onchange = (e) => {
        hideTabContextMenu();
        moveTabToGroup(tabId, e.target.value || null);
    };
    
    document.getElementById('ctx-delete').onclick = (ev) => {
        hideTabContextMenu();
        deleteNote(ev, tabId);
    };
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== Input Handler =====
let _statsTimeout = null;

const HUGE_NOTE = 2000000;
let _textPending = false; // l'editor è più avanti di tab.content (solo note enormi)

/**
 * Porta il testo dell'editor nella nota. Per le note enormi (foto) ricostruirlo a ogni
 * tasto rallenterebbe la scrittura: chi legge o salva le note chiama prima questa.
 */
function syncOpenNote() {
    if (!_textPending) return;
    _textPending = false;
    const tab = tabs.find(t => t.id === _editorNoteId);
    if (!tab) return;
    tab.content = getEditorContent();
    updateTabTitleFromContent(tab);
}

function handleInput() {
    const tab = tabs.find(t => t.id === activeTabId);
    if (tab) {
        _textPending = true;
        if (tab.content.length < HUGE_NOTE) syncOpenNote();
        updateTabTitleFromContent(tab);
        tab.updatedAt = new Date().toLocaleString(currentLang === 'it' ? 'it-IT' : 'en-US', { 
            day: '2-digit', 
            month: 'short', 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    noteBackupNeeded();
    renderSaveStatus('saving');
    clearTimeout(autoSaveTimeout);
    // Dopo una pausa di un secondo, ma mai più di tre anche se si scrive senza fermarsi
    if (!_unsavedSince) _unsavedSince = Date.now();
    autoSaveTimeout = setTimeout(saveInBrowser, Math.max(0, Math.min(1000, _unsavedSince + 3000 - Date.now())));

    // Live preview a 60 FPS con debounce rapido (60ms)
    if (typeof MiniPadPreview !== 'undefined') {
        MiniPadPreview.updatePreviewDebounced(() => { syncOpenNote(); return tab ? tab.content : getEditorContent(); }, 60);
    } else {
        clearTimeout(previewTimeout);
        previewTimeout = setTimeout(() => { 
            updatePreview(); 
        }, 60);
    }

    // Debounce stats update
    clearTimeout(_statsTimeout);
    _statsTimeout = setTimeout(updateStats, 200);
}

// ===== Storage Functions =====
// L'archivio sta in IndexedDB. Se IndexedDB non scrive, o la pagina si sta chiudendo,
// tutto finisce in una copia locale (localStorage), recuperata al prossimo avvio.
const LOCAL_COPY_PREFIX = 'minipad_copy_';
let _copyKey = LOCAL_COPY_PREFIX + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
let _recoveredCopies = {};               // copie già riprese all'avvio: chiave -> testo
let _base = { tabs: [], groups: [], trash: [] }; // ultimo stato in comune con l'archivio
let _persisted = _base;                  // ultimo stato scritto da qualche parte
let _savedAt = 0;
let _archiveUnreadable = false;
let _saveQueue = Promise.resolve();
let _storageChannel = null;
let _archiveStore = null;
let _unsavedSince = 0;
const ARCHIVE_TIMEOUT = 4000;
const ARCHIVE_STUCK = 'archivio bloccato';

/** Un archivio che non risponde vale come un archivio guasto. */
function withTimeout(promise, ms) {
    let timer;
    const expired = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(ARCHIVE_STUCK)), ms);
    });
    return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

function snapshotState() {
    syncOpenNote();
    const copy = list => list.map(x => ({ ...x }));
    return { tabs: copy(tabs), groups: copy(groups), trash: copy(trash) };
}

function sameItem(a, b) {
    return Object.keys({ ...a, ...b }).every(k => a[k] === b[k]);
}

function sameList(a, b) {
    return a.length === b.length && a.every((x, i) => sameItem(x, b[i]));
}

function differsFrom(state) {
    syncOpenNote();
    return !sameList(tabs, state.tabs) || !sameList(groups, state.groups) || !sameList(trash, state.trash);
}

/**
 * Unisce due versioni dell'elenco partite dalla stessa base. Se la stessa nota è stata
 * riscritta da entrambe le parti si tengono tutti e due i testi.
 */
function mergeLists(base, mine, theirs) {
    const index = list => new Map(list.map(x => [x.id, x]));
    const B = index(base), M = index(mine), T = index(theirs);
    const pick = (id) => {
        const b = B.get(id), m = M.get(id), t = T.get(id);
        if (!t) return b && sameItem(m, b) ? [] : [m];
        if (!m) return b && sameItem(t, b) ? [] : [t];
        if (sameItem(m, t) || (b && sameItem(t, b))) return [m];
        if (b && sameItem(m, b)) return [t];
        if (m.content === t.content || (b && t.content === b.content)) return [m];
        if (b && m.content === b.content) return [t];
        const suffix = Math.random().toString(36).slice(2, 8);
        return [m, { ...t, id: t.id + '_copia_' + suffix, name: t.name + getStr('conflict_suffix'), isTitleManual: true }];
    };
    const ids = list => list.map(x => x.id);
    const reordered = ids(mine).join('\n') !== ids(base).join('\n');
    const order = reordered ? [...ids(mine), ...ids(theirs)] : [...ids(theirs), ...ids(mine)];
    return [...new Set(order)].flatMap(pick).map(x => ({ ...x }));
}

// Una nota legata a un gruppo che non esiste non comparirebbe nella barra laterale
function releaseOrphanTabs() {
    tabs.forEach(tab => {
        if (tab.groupId && !groups.some(g => g.id === tab.groupId)) tab.groupId = null;
    });
}

function hasArchive() {
    if (typeof idbKeyval !== 'undefined' && idbKeyval.createStore) return true;
    // Il browser ha IndexedDB ma la libreria non è arrivata: le note ci sono, ma non si leggono
    if (window.indexedDB) throw new Error('idb-keyval non caricata');
    return false;
}

const ARCHIVE_KEYS = ['minipad_tabs', 'minipad_groups', 'minipad_trash', 'minipad_saved_at'];

function toArchive([t, g, bin, savedAt]) {
    const list = x => Array.isArray(x) ? x : [];
    return { tabs: list(t), groups: list(g), trash: list(bin), savedAt: savedAt || 0 };
}

async function readArchive() {
    return toArchive(hasArchive() ? await idbKeyval.getMany(ARCHIVE_KEYS) : []);
}

/** Porta in questa finestra ciò che le altre hanno scritto nell'archivio. */
function absorbArchive(archive) {
    if (archive.tabs.length === 0) return; // archivio svuotato da fuori: teniamo le note aperte
    const theirs = { tabs: archive.tabs, groups: archive.groups, trash: archive.trash };
    const previous = snapshotState();
    const before = tabs.find(t => t.id === activeTabId);
    const merged = mergeLists(_base.tabs, tabs, theirs.tabs);
    if (merged.length > 0) tabs = merged;
    groups = mergeLists(_base.groups, groups, theirs.groups);
    trash = mergeLists(_base.trash, trash, theirs.trash);
    trimTrash();
    releaseOrphanTabs();
    _base = theirs;
    _savedAt = archive.savedAt;

    if (!easyMDE || !differsFrom(previous)) return;
    const active = tabs.find(t => t.id === activeTabId);
    if (!active) {
        switchNote(tabs[tabs.length - 1].id);
    } else {
        if (before && before.content !== active.content) refreshOpenNote(active);
        renderSidebar();
    }
}

/**
 * Legge, unisce e scrive in un'unica transazione: due finestre che salvano nello stesso
 * istante si mettono in fila e nessuna cancella le modifiche dell'altra.
 */
function archiveStore() {
    if (!_archiveStore) _archiveStore = idbKeyval.createStore('keyval-store', 'keyval'); // archivio predefinito di idb-keyval
    return _archiveStore;
}

async function writeArchive() {
    let state, savedAt;
    await archiveStore()('readwrite', store => new Promise((resolve, reject) => {
        const tx = store.transaction;
        tx.oncomplete = resolve;
        tx.onabort = tx.onerror = () => reject(tx.error || new Error('transazione annullata'));
        const guard = fn => () => {
            try { fn(); } catch (e) { reject(e); tx.abort(); }
        };
        const write = (current) => {
            state = snapshotState();
            savedAt = Math.max(Date.now(), _savedAt + 1);
            // Se l'archivio è come lo ricordiamo si riscrivono solo gli elenchi cambiati
            ['tabs', 'groups', 'trash'].forEach((name, i) => {
                if (!current || !sameList(state[name], _base[name])) store.put(state[name], ARCHIVE_KEYS[i]);
            });
            store.put(savedAt, 'minipad_saved_at');
        };
        const stamp = store.get('minipad_saved_at');
        stamp.onsuccess = guard(() => {
            // Nessun'altra finestra ha scritto: inutile rileggere tutto
            if (_savedAt && stamp.result === _savedAt) return write(true);
            const requests = ARCHIVE_KEYS.map(k => store.get(k));
            requests[requests.length - 1].onsuccess = guard(() => {
                absorbArchive(toArchive(requests.map(r => r.result)));
                write(false);
            });
        });
    }));
    _base = _persisted = state;
    _savedAt = savedAt;
}

const PHOTO_REF = 'data:minipad/photo,';
const PHOTO_REFS = /data:minipad\/photo,[\d-]+;/g;

/** Sostituisce le foto già presenti in photos con un riferimento breve. */
function lightenPhotos(text, photos) {
    return MiniPadPreview.replacePhotos(text, data => {
        const key = photoKey(data);
        return photos.get(key) === data ? PHOTO_REF + key + ';' : data;
    });
}

function restorePhotos(text, photos) {
    return text.replace(PHOTO_REFS, ref => photos.get(ref.slice(PHOTO_REF.length, -1)) || ref);
}

function photoKey(data) {
    let h = data.length;
    const step = Math.max(1, Math.floor(data.length / 997));
    for (let i = 0; i < data.length; i += step) h = (h * 31 + data.charCodeAt(i)) | 0;
    return data.length + '-' + (h >>> 0);
}

function photosOf(list) {
    const photos = new Map();
    list.forEach(x => {
        MiniPadPreview.replacePhotos(x.content, data => { photos.set(photoKey(data), data); return ''; });
    });
    return photos;
}

/** Scrittura immediata in localStorage: funziona anche mentre la pagina si chiude. */
function writeLocalCopy() {
    const state = snapshotState();
    // Lo spazio qui è poco: si copiano solo le note diverse dall'archivio, più l'ordine di tutte
    const changed = (list, base) => {
        const known = new Map(base.map(x => [x.id, x]));
        return list.filter(x => !known.has(x.id) || !sameItem(x, known.get(x.id)));
    };
    // Le foto già in archivio non si ricopiano: basta un riferimento
    const archived = photosOf([..._base.tabs, ..._base.trash]);
    const light = list => list.map(x => ({ ...x, content: lightenPhotos(x.content, archived) }));
    const copy = {
        base: _archiveUnreadable ? null : _savedAt, // null: da unire, mai da sostituire
        savedAt: Date.now(),
        tabs: light(changed(state.tabs, _base.tabs)),
        tabIds: state.tabs.map(t => t.id),
        groups: state.groups,
        trash: light(changed(state.trash, _base.trash)),
        trashIds: state.trash.map(t => t.id)
    };
    // Foto nuove troppo grandi per localStorage: inutile provare, ci pensa solo l'archivio
    if (copy.tabs.reduce((n, t) => n + t.content.length, 0) > 10000000) return false;
    // Se manca spazio per una copia nuova si riscrive una di quelle già riprese,
    // e come ultima risorsa si salvano le note aperte senza il cestino
    for (const data of [copy, { ...copy, trash: undefined, trashIds: undefined }].map(c => JSON.stringify(c))) {
        for (const key of [_copyKey, ...Object.keys(_recoveredCopies)]) {
            try {
                localStorage.setItem(key, data);
                _copyKey = key;
                delete _recoveredCopies[key];
                _persisted = state;
                dropRecoveredCopies();
                return true;
            } catch (e) {
                console.error("Copia locale fallita", e);
            }
        }
    }
    return false;
}

function dropRecoveredCopies() {
    try {
        Object.keys(_recoveredCopies).forEach(key => {
            if (localStorage.getItem(key) === _recoveredCopies[key]) localStorage.removeItem(key);
        });
        _recoveredCopies = {};
    } catch (e) { }
}

/** Restituisce true solo se le note sono state scritte davvero. */
function saveToStorage() {
    _unsavedSince = 0;
    renderSaveStatus('saving');
    _saveQueue = _saveQueue.then(async () => {
        let ok = false;
        try {
            if (!_archiveUnreadable && hasArchive()) {
                const writing = writeArchive();
                // Scrittura lenta ma riuscita: l'avviso d'errore non deve restare
                writing.then(() => { if (_saveState === 'error' && !differsFrom(_base)) renderSaveStatus('saved'); }, () => { });
                await withTimeout(writing, ARCHIVE_TIMEOUT);
                ok = true;
                if (!differsFrom(_base)) {
                    try { localStorage.removeItem(_copyKey); } catch (e) { }
                    dropRecoveredCopies();
                }
                notifyOtherWindows();
            }
        } catch (e) {
            console.warn("Archivio non scritto, uso la copia locale", e);
        }
        if (!ok) ok = writeLocalCopy();
        if (!ok) renderSaveStatus('error');
        else renderSaveStatus(differsFrom(_persisted) ? 'saving' : 'saved');
        return ok;
    });
    return _saveQueue;
}

/** Da chiamare quando la pagina può sparire. False se resta qualcosa di non scritto. */
function flushPendingChanges() {
    if (!differsFrom(_persisted)) return true;
    clearTimeout(autoSaveTimeout);
    const ok = writeLocalCopy();
    saveToStorage();
    return ok;
}

function notifyOtherWindows() {
    if (_storageChannel) {
        _storageChannel.postMessage('saved');
    } else {
        try { localStorage.setItem('minipad_ping', String(_savedAt)); } catch (e) { }
    }
}

function syncFromOtherWindow() {
    _saveQueue = _saveQueue.then(async () => {
        if (_archiveUnreadable) return;
        try {
            const pending = differsFrom(_persisted);
            absorbArchive(await readArchive());
            if (!pending) _persisted = _base;
        } catch (e) {
            console.warn("Aggiornamento dall'altra finestra fallito", e);
        }
    });
}

function initStorageEvents() {
    if (typeof BroadcastChannel !== 'undefined') {
        _storageChannel = new BroadcastChannel('minipad_storage');
        _storageChannel.onmessage = syncFromOtherWindow;
    } else {
        window.addEventListener('storage', (e) => { if (e.key === 'minipad_ping') syncFromOtherWindow(); });
    }
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushPendingChanges();
        else renderBackupReminder();
    });
    window.addEventListener('pagehide', flushPendingChanges);
    window.addEventListener('beforeunload', (e) => {
        if (!flushPendingChanges()) {
            e.preventDefault();
            e.returnValue = '';
        }
    });
    window.addEventListener('online', () => renderSaveStatus());
    window.addEventListener('offline', () => renderSaveStatus());
    // Chiede al browser di non cancellare le note quando manca spazio
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
}

function readLocalCopies() {
    const copies = [];
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key.startsWith(LOCAL_COPY_PREFIX)) continue;
            const raw = localStorage.getItem(key);
            try {
                const copy = JSON.parse(raw);
                if (!Array.isArray(copy.tabs) || !Array.isArray(copy.groups)) continue;
                // Le copie più vecchie contenevano tutte le note, senza l'elenco a parte
                const tabIds = copy.tabIds || copy.tabs.map(t => t.id);
                const trashIds = copy.trashIds || (copy.trash || []).map(t => t.id);
                copies.push({ ...copy, tabIds, trashIds, key, raw });
            } catch (e) { console.warn("Copia locale illeggibile", key); }
        }
    } catch (e) { }
    return copies.sort((a, b) => b.savedAt - a.savedAt);
}

function readLegacyList(key) {
    try {
        const list = JSON.parse(localStorage.getItem(key));
        return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
}

async function loadFromStorage() {
    let archive = null;
    for (const wait of [0, 200, 600]) {
        if (wait) await new Promise(r => setTimeout(r, wait));
        try {
            archive = await withTimeout(readArchive(), ARCHIVE_TIMEOUT * 4);
            break;
        } catch (e) {
            console.error("Load failed", e);
            if (e.message === ARCHIVE_STUCK) break; // ha già aspettato abbastanza
        }
    }
    if (!archive) {
        _archiveUnreadable = true;
        if (confirm(getStr('archive_unreadable'))) location.reload();
        return;
    }

    _base = _persisted = { tabs: archive.tabs, groups: archive.groups, trash: archive.trash };
    _savedAt = archive.savedAt;
    let current = {
        tabs: archive.tabs.length ? archive.tabs : readLegacyList('minipad_tabs'),
        groups: archive.groups.length ? archive.groups : readLegacyList('minipad_groups'),
        trash: archive.trash
    };

    // Una copia nata da questo stesso archivio lo aggiorna; le altre si uniscono senza cancellare nulla
    const rebuild = (ids, copied, base) => {
        const known = new Map([...base, ...copied].map(x => [x.id, x]));
        return ids.map(id => known.get(id)).filter(Boolean);
    };
    let replaced = false;
    const copies = readLocalCopies();
    const archived = copies.length ? photosOf([...archive.tabs, ...archive.trash]) : null;
    copies.forEach(copy => {
        [...copy.tabs, ...(copy.trash || [])].forEach(x => {
            x.content = restorePhotos(x.content, archived);
        });
        if (!replaced && copy.base === archive.savedAt && copy.tabIds.length > 0) {
            current = {
                tabs: rebuild(copy.tabIds, copy.tabs, archive.tabs),
                groups: copy.groups,
                trash: copy.trash ? rebuild(copy.trashIds, copy.trash, archive.trash) : current.trash
            };
            replaced = true;
        } else {
            current = {
                tabs: mergeLists([], current.tabs, copy.tabs),
                groups: mergeLists([], current.groups, copy.groups),
                trash: mergeLists([], current.trash, copy.trash || [])
            };
        }
        _recoveredCopies[copy.key] = copy.raw;
    });
    tabs = current.tabs.map(t => ({ ...t }));
    groups = current.groups.map(g => ({ ...g }));
    trash = current.trash.map(t => ({ ...t }));
    trimTrash();

    // Migration: ensure all tabs have required fields
    tabs.forEach(tab => {
        if (tab.isTitleManual === undefined) tab.isTitleManual = false;
        if (tab.groupId === undefined) tab.groupId = null;
    });
    releaseOrphanTabs();
    if (archive.tabs.length > 0) dropOrphanVersions();
    if (tabs.length > 0 && differsFrom(_base)) await saveToStorage();
    else renderSaveStatus('saved');
}

// ===== Save Status =====
let _saveState = 'ready';
let _saveTime = null;

function renderSaveStatus(state) {
    if (state) _saveState = state;
    if (state === 'saved' && _savedAt) {
        _saveTime = new Date();
    }
    const el = document.getElementById('status-right');
    if (!el || _saveState === 'ready') return;
    let text = getStr('status_' + _saveState);
    if (_saveState === 'saved') {
        if (_saveTime) text += getStr('status_at') + _saveTime.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        if (navigator.onLine === false) text = 'Offline | ' + text;
    }
    el.textContent = text;
    el.className = 'save-' + _saveState;
    el.onclick = _saveState === 'error' ? exportBackup : null;
}

// ===== View Mode Toggling =====
function toggleView(mode) {
    const eP = document.getElementById('editor-pane');
    const pP = document.getElementById('preview-pane');
    
    if (mode === 'split') {
        eP.classList.remove('hidden'); 
        pP.classList.remove('hidden');
        eP.style.width = '50%'; 
        pP.style.width = '50%';
    } else if (mode === 'editor') {
        eP.classList.remove('hidden'); 
        pP.classList.add('hidden');
        eP.style.width = '100%';
    } else if (mode === 'preview') {
        eP.classList.add('hidden'); 
        pP.classList.remove('hidden');
        pP.style.width = '100%';
    }
    
    // Refresh CodeMirror after layout change to recalculate dimensions
    if (easyMDE && mode !== 'preview') {
        setTimeout(() => easyMDE.codemirror.refresh(), 100);
    }
    
    // Highlight the active view button
    ['view-editor-btn', 'view-split-btn', 'view-preview-btn'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.style.background = '';
    });
    const activeId = `view-${mode}-btn`;
    const activeBtn = document.getElementById(activeId);
    if (activeBtn) activeBtn.style.background = 'var(--hover-color)';
}

// ===== Theme Functions =====
const baseThemes = ['', 'sepia', 'hacker'];

function toggleDarkMode() {
    const isDark = document.body.classList.toggle('dark-mode');
    try { 
        localStorage.setItem('minipad_dark_mode', isDark); 
    } catch (e) { }
    showToast(isDark ? tr('Modalità: Scura') : tr('Modalità: Chiara'));
    
    // Update EasyMDE theme
    if (easyMDE) {
        const wrapper = easyMDE.wrapper;
        if (wrapper) {
            wrapper.classList.toggle('dark-mode', isDark);
        }
    }
}

function cycleTheme() {
    let current = document.body.getAttribute('data-theme') || '';
    let nextIndex = (baseThemes.indexOf(current) + 1) % baseThemes.length;
    let nextTheme = baseThemes[nextIndex];
    document.body.setAttribute('data-theme', nextTheme);
    try { 
        localStorage.setItem('minipad_theme', nextTheme); 
    } catch (e) { }
    showToast([tr('Tema: Predefinito'), tr('Tema: Seppia'), tr('Tema: Hacker')][nextIndex]);
}

function showToast(msg) {
    const el = document.getElementById('save-indicator');
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(window.toastTimeout);
    window.toastTimeout = setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.textContent = getStr('saved_indicator'), 300);
    }, 1500);
}

// ===== Link and HR Insertion =====
function insertLink() {
    if (!easyMDE) return;
    const selected = easyMDE.codemirror.getSelection();
    const linkText = selected || tr('Testo del link');
    const url = prompt(tr('URL del link:'), 'https://');
    if (!url) return;
    
    const md = `[${linkText}](${url})`;
    easyMDE.codemirror.replaceSelection(md);
    easyMDE.codemirror.focus();
}

function insertHR() {
    if (!easyMDE) return;
    easyMDE.codemirror.replaceSelection('\n---\n');
    easyMDE.codemirror.focus();
}

// ===== Zen Mode =====
function toggleZenMode() {
    const isZen = document.body.classList.toggle('zen-mode');
    if (isZen) {
        document.documentElement.requestFullscreen().catch(() => { });
    } else {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => { });
        }
    }
}

document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) {
        document.body.classList.remove('zen-mode');
    }
});

// ===== Help Modal =====
function openHelp() {
    const m = document.getElementById('help-modal');
    m.classList.add('is-open');
}

function closeHelp() { 
    document.getElementById('help-modal').classList.remove('is-open'); 
}

// ===== Keyboard Shortcuts =====
function handleShortcuts(e) {
    // Ctrl+S: Save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { 
        e.preventDefault(); 
        saveNow(); 
        return; 
    }

    // Ctrl+B: Bold
    if ((e.ctrlKey || e.metaKey) && e.key === 'b') { 
        e.preventDefault(); 
        if (easyMDE) easyMDE.toggleBold(); 
        return; 
    }

    // Ctrl+I: Italic
    if ((e.ctrlKey || e.metaKey) && e.key === 'i') { 
        e.preventDefault(); 
        if (easyMDE) easyMDE.toggleItalic(); 
        return; 
    }

    // Ctrl+K: Insert link
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        insertLink();
        return;
    }

    // ESC: Exit Zen Mode only
    if (e.key === 'Escape') {
        if (document.body.classList.contains('zen-mode')) {
            e.preventDefault();
            document.body.classList.remove('zen-mode');
        }
        return;
    }
}

// ===== Utility Functions =====
function toggleFullScreen() { 
    !document.fullscreenElement ? 
        document.documentElement.requestFullscreen() : 
        document.exitFullscreen(); 
}

function showSavedIndicator() {
    const el = document.getElementById('save-indicator');
    if (!el) return;
    el.style.opacity = '1';
    clearTimeout(window.saveIndicatorTimeout);
    window.saveIndicatorTimeout = setTimeout(() => el.style.opacity = '0', 2000);
}

async function saveInBrowser() {
    if (await saveToStorage()) showSavedIndicator();
}

/** Salvataggio chiesto dall'utente: riscrive anche il file .md collegato, che quello automatico non tocca. */
async function saveNow() {
    const file = MiniPadFiles.save(); // subito: il permesso va chiesto durante il gesto dell'utente
    await saveInBrowser();
    await file;
}

function clearEditor() {
    if (confirm(getStr('clear_editor_confirm'))) {
        if (easyMDE) {
            easyMDE.value('');
            handleInput();
        }
    }
}

// ===== Import/Export Functions =====
function getCurrentTabName() {
    const t = tabs.find(x => x.id === activeTabId);
    return (t && t.name) ? t.name : tr('documento');
}

function promptExportName() {
    const defaultName = getCurrentTabName();
    const name = prompt(tr('Inserisci il nome del file:'), defaultName);
    return name ? name.trim() : null;
}

function exportHTML() {
    const name = promptExportName();
    if (!name) return;
    if (typeof MiniPadExport !== 'undefined') {
        MiniPadExport.exportHTML(getEditorContent(), name);
    } else {
        promptExport('html');
    }
    closeAllMenus();
}

function exportMarkdown() {
    const name = promptExportName();
    if (!name) return;
    if (typeof MiniPadExport !== 'undefined') {
        MiniPadExport.exportMarkdown(getEditorContent(), name);
    } else {
        promptExport('md');
    }
    closeAllMenus();
}

function exportTXT() {
    const name = promptExportName();
    if (!name) return;
    if (typeof MiniPadExport !== 'undefined') {
        MiniPadExport.exportTxt(getEditorContent(), name);
    } else {
        promptExport('txt');
    }
    closeAllMenus();
}

function exportTeX() {
    const name = promptExportName();
    if (!name) return;
    if (typeof MiniPadExport !== 'undefined') {
        MiniPadExport.exportLaTeX(getEditorContent(), name);
    } else {
        promptExport('tex');
    }
    closeAllMenus();
}

function printDoc() {
    if (typeof MiniPadExport !== 'undefined') {
        MiniPadExport.printDocument(getEditorContent(), getCurrentTabName());
    } else {
        window.print();
    }
    closeAllMenus();
}

function exportPDF() {
    const name = promptExportName();
    if (!name) return;
    if (typeof MiniPadExport !== 'undefined') {
        MiniPadExport.exportPDF(getEditorContent(), name);
    } else {
        window.print();
    }
    closeAllMenus();
}
function importFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        let text = e.target.result;
        if (typeof MiniPadSmartPaste !== 'undefined' && typeof MiniPadSmartPaste.normalizeLLMMath === 'function') {
            text = MiniPadSmartPaste.normalizeLLMMath(text);
        }
        const name = file.name.replace(/\.[^/.]+$/, "");
        createNote(name, text);
    };
    reader.readAsText(file);
    event.target.value = '';
    closeAllMenus();
}

// Promemoria di backup: una scritta nella barra in basso, mai una finestra.
// Si conserva solo la data della prima modifica non ancora in un backup.
const BACKUP_DUE = 'minipad_backup_due';
const BACKUP_DAYS = 7;

function noteBackupNeeded() {
    try {
        if (!localStorage.getItem(BACKUP_DUE)) localStorage.setItem(BACKUP_DUE, String(Date.now()));
    } catch (e) { }
}

/** Si controlla all'apertura e quando si torna sulla pagina, non mentre si scrive. */
function renderBackupReminder() {
    const el = document.getElementById('backup-reminder');
    if (!el) return;
    let since = 0;
    try { since = Number(localStorage.getItem(BACKUP_DUE)); } catch (e) { }
    el.hidden = !since || Date.now() - since < BACKUP_DAYS * 86400000;
    document.getElementById('backup-now').textContent = getStr('backup_now');
    document.getElementById('backup-now').title = getStr('backup_now_hint');
    document.getElementById('backup-later').title = getStr('backup_later');
}

function postponeBackup() {
    try { localStorage.setItem(BACKUP_DUE, String(Date.now())); } catch (e) { }
    document.getElementById('backup-reminder').hidden = true;
}

function exportBackup() {
    syncOpenNote();
    const dataStr = JSON.stringify({ app: 'minipad', tabs, groups, trash }, null, 2);
    const dateStr = new Date().toISOString().split('T')[0];
    downloadFile(`minipad_backup_${dateStr}.json`, dataStr, "application/json");
    if (!_archiveUnreadable) { // altrimenti nel file mancano le note non lette
        try { localStorage.removeItem(BACKUP_DUE); } catch (e) { }
        renderBackupReminder();
    }
    closeAllMenus();
}

async function importBackup(e) {
    syncOpenNote();
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    try {
        const data = JSON.parse(text);
        // I backup vecchi contengono solo l'elenco delle note
        const importedTabs = (Array.isArray(data) ? data : (data && data.tabs) || [])
            .filter(t => t && t.id && typeof t.content === 'string');
        const importedGroups = ((data && data.groups) || [])
            .filter(g => g && /^group-[\w-]+$/.test(g.id) && typeof g.name === 'string');
        if (importedTabs.length > 0) {
            if (confirm(tr('Questo unirà le note salvate in questo browser con quelle del backup. Continuare?'))) {
                importedTabs.forEach(t => {
                    const existing = tabs.find(localTab => localTab.id === t.id);
                    if (existing) {
                        if (existing.content !== t.content) {
                            const timestamp = Date.now();
                            t.id = t.id + "_imported_" + timestamp;
                            t.name = t.name + " (Backup " + new Date().toLocaleDateString(uiLocale()) + ")";
                            tabs.push(t);
                        }
                    } else {
                        tabs.push(t);
                    }
                });
                importedGroups.forEach(g => {
                    if (!groups.some(local => local.id === g.id)) groups.push(g);
                });
                // Il cestino si riempie solo nei posti liberi: le note già lì non escono
                const importedTrash = ((data && data.trash) || [])
                    .filter(t => t && t.id && t.noteId && Number(t.deletedAt) && typeof t.content === 'string')
                    .filter(t => !trash.some(local => local.id === t.id))
                    .sort((a, b) => b.deletedAt - a.deletedAt);
                trash.push(...importedTrash.slice(0, Math.max(0, TRASH_LIMIT - trash.length)));
                trimTrash();
                releaseOrphanTabs();
                const saved = await saveToStorage();
                renderSidebar();
                alert(saved ? tr('Backup importato con successo!') : getStr('status_error'));
            }
        } else {
            alert(tr('File di backup non valido o vuoto.'));
        }
    } catch (err) {
        alert(tr('Errore nella lettura del file JSON di backup.'));
    }
    e.target.value = '';
    closeAllMenus();
}

function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// ===== Markdown Insertion =====
function insertMarkdown(start, end) {
    if (!easyMDE) return;
    const doc = easyMDE.codemirror.getDoc();
    const selection = doc.getSelection();
    doc.replaceSelection(start + selection + end);
    
    if (!selection) {
        const cursor = doc.getCursor();
        doc.setCursor({ line: cursor.line, ch: cursor.ch - end.length });
    }
    easyMDE.codemirror.focus();
}

function insertColor(prop, color) {
    if (!easyMDE) return;
    const selection = easyMDE.codemirror.getSelection();
    if (selection && selection.includes('\n')) {
        alert(tr('Non posso colorare più righe insieme: si romperebbe la formattazione. Seleziona una sola riga o parola.'));
        return;
    }
    const textToWrap = selection || tr('Testo');
    const insertText = `<span style="${prop}:${color}">` + textToWrap + `</span>`;
    easyMDE.codemirror.replaceSelection(insertText);
    easyMDE.codemirror.focus();
}

function applyStyle(styleStart, styleEnd) {
    if (!easyMDE) return;
    const selection = easyMDE.codemirror.getSelection();
    if (selection && selection.includes('\n')) {
        alert(tr('Non posso applicare questo stile a più righe insieme.'));
        return;
    }
    insertMarkdown(styleStart, styleEnd);
}

function changeFont() {
    const font = document.getElementById('font-family').value;
    if (!easyMDE) return;
    const selection = easyMDE.codemirror.getSelection();
    if (selection && !selection.includes('\n')) {
        applyStyle(`<span style="font-family:${font}">`, `</span>`);
    } else {
        // Nessuna selezione: cambia il font di visualizzazione senza inquinare il markdown con tag vuoti
        const cmEl = easyMDE.codemirror.getWrapperElement();
        if (cmEl) cmEl.style.fontFamily = font;
        const preview = document.getElementById('preview-pane');
        if (preview) preview.style.fontFamily = font;
    }
}

function changeFontSize() {
    const size = document.getElementById('font-size').value;
    if (!easyMDE) return;
    const selection = easyMDE.codemirror.getSelection();
    if (selection && !selection.includes('\n')) {
        applyStyle(`<span style="font-size:${size}px">`, `</span>`);
    } else {
        // Nessuna selezione: cambia la dimensione base di visualizzazione
        const cmEl = easyMDE.codemirror.getWrapperElement();
        if (cmEl) cmEl.style.fontSize = size + 'px';
        if (easyMDE.codemirror.refresh) easyMDE.codemirror.refresh();
    }
}

function insertPageBreak() {
    if (!easyMDE) return;
    easyMDE.codemirror.replaceSelection('\n\n<div class="page-break"></div>\n\n');
    easyMDE.codemirror.focus();
}

function applyHeading(level) {
    if (!easyMDE) return;
    const doc = easyMDE.codemirror.getDoc();
    const cursor = doc.getCursor();
    const line = doc.getLine(cursor.line);
    const cleanLine = line.replace(/^#+\s*/, '');
    const prefix = level > 0 ? '#'.repeat(level) + ' ' : '';
    const newLine = prefix + cleanLine;
    doc.replaceRange(newLine, { line: cursor.line, ch: 0 }, { line: cursor.line, ch: line.length });
    easyMDE.codemirror.focus();
}

function applyList(prefix) {
    if (!easyMDE) return;
    const doc = easyMDE.codemirror.getDoc();
    const selection = doc.getSelection();
    
    if (selection) {
        const lines = selection.split('\n');
        const isOrdered = /^\d+\./.test(prefix);
        const newLines = lines.map((l, i) => {
            const clean = l.replace(/^(\s*)([-*]\s|\d+\.\s|\[\s?[xX]?\]\s)/, '');
            return isOrdered ? `${i + 1}. ${clean}` : prefix + clean;
        });
        doc.replaceSelection(newLines.join('\n'));
    } else {
        const cursor = doc.getCursor();
        doc.replaceRange(prefix, cursor);
    }
    easyMDE.codemirror.focus();
}

/** Un blocco (diagramma) nel punto del cursore, staccato dal testo vicino. */
function insertDiagramAtCursor(code) {
    if (!easyMDE) return;
    const cm = easyMDE.codemirror;
    const from = cm.getCursor('from');
    const to = cm.getCursor('to');
    const before = cm.getLine(from.line).slice(0, from.ch);
    const after = cm.getLine(to.line).slice(to.ch);
    // Su righe sue: attaccato al testo vicino, il blocco non si chiuderebbe
    const start = before.trim() ? '\n\n' : (cm.getLine(from.line - 1) || '').trim() ? '\n' : '';
    const end = after.trim() ? '\n\n' : '\n';
    cm.replaceSelection(start + code.trim() + end);
    cm.focus();
}

function insertFormulaBlock() {
    if (!easyMDE) return;
    easyMDE.codemirror.replaceSelection('\n$$\n\n$$\n');
    easyMDE.codemirror.focus();
}

function insertLatex(code) {
    if (!easyMDE) return;
    const doc = easyMDE.codemirror.getDoc();
    const cursor = doc.getCursor();
    
    let cursorPos = cursor.ch + code.length;
    if (code.includes('\\frac{a}{b}') || code.includes('\\dfrac{a}{b}')) {
        cursorPos = cursor.ch + code.indexOf('{a}') + 1;
    } else if (code.includes('\\sqrt{x}')) {
        cursorPos = cursor.ch + code.indexOf('{x}') + 1;
    } else if (code.includes('\\binom{n}{k}')) {
        cursorPos = cursor.ch + code.indexOf('{n}') + 1;
    }
    
    doc.replaceRange(code, cursor);
    
    if (cursorPos !== cursor.ch + code.length) {
        doc.setCursor({ line: cursor.line, ch: cursorPos });
    }
    easyMDE.codemirror.focus();
}

// ===== Barra touch =====
const TOUCH_BAR = 'minipad_touch_bar';
let _touchBarOn = false;

/** Un titolo di un livello più piccolo a ogni tocco: #, ##, ... poi di nuovo testo normale. */
function touchHeading() {
    if (!easyMDE) return;
    const cm = easyMDE.codemirror;
    const level = cm.getLine(cm.getCursor().line).match(/^#*/)[0].length;
    applyHeading(level >= 6 ? 0 : level + 1);
}

/** La riga del cursore diventa una casella, ovunque sia il cursore; se lo è già, resta com'è. */
function touchTask() {
    if (!easyMDE) return;
    const cm = easyMDE.codemirror;
    const { line } = cm.getCursor();
    const m = cm.getLine(line).match(/^(\s*)((?:[-*+]|\d+[.)])\s+)?(\[[ xX]\]\s)?/);
    if (!m[3]) {
        const from = m[1].length;
        cm.replaceRange((m[2] || '- ') + '[ ] ', { line, ch: from }, { line, ch: from + (m[2] || '').length });
    }
    cm.focus();
}

/** Appoggiata sopra la tastiera, e solo mentre si scrive. */
function placeTouchBar() {
    const bar = document.getElementById('touch-bar');
    bar.hidden = !(_touchBarOn && easyMDE && easyMDE.codemirror.hasFocus());
    const view = window.visualViewport;
    if (view) bar.style.bottom = Math.max(0, window.innerHeight - view.height - view.offsetTop) + 'px';
}

function toggleTouchBar(on = !_touchBarOn) {
    _touchBarOn = on;
    try { localStorage.setItem(TOUCH_BAR, on ? '1' : ''); } catch (e) { }
    document.getElementById('touch-bar-item').textContent = on ? tr('Nascondi la barra touch') : tr('Mostra la barra touch');
    easyMDE.codemirror.setOption('cursorScrollMargin', on ? 48 : 0); // la riga che scrivi non finisce sotto la barra
    placeTouchBar();
}

function initTouchBar() {
    const bar = document.getElementById('touch-bar');
    // Toccare un pulsante non deve togliere il cursore dal testo e chiudere la tastiera
    ['pointerdown', 'mousedown', 'touchend'].forEach(type => bar.addEventListener(type, (e) => {
        e.preventDefault();
        if (type === 'touchend' && e.target.closest('button')) e.target.closest('button').click();
    }));
    easyMDE.codemirror.on('focus', placeTouchBar);
    easyMDE.codemirror.on('blur', () => setTimeout(placeTouchBar, 100));
    if (window.visualViewport) ['resize', 'scroll'].forEach(type => window.visualViewport.addEventListener(type, placeTouchBar));
    let saved = '';
    try { saved = localStorage.getItem(TOUCH_BAR); } catch (e) { }
    if (saved && window.matchMedia && matchMedia('(hover: none)').matches) toggleTouchBar(true);
}

// ===== Sidebar Toggle =====
// Nota: 'sidebarVisible' è dichiarato in ui.js come variabile globale

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebarVisible = !sidebarVisible;
    if (sidebarVisible) {
        sidebar.classList.remove('collapsed');
    } else {
        sidebar.classList.add('collapsed');
    }
}

// ===== Stats Update =====
function updateStats() {
    // Riga per riga, senza ricostruire tutto il testo; una foto vale come una parola
    let chars = -1, words = 0, lines = 0;
    if (easyMDE) easyMDE.codemirror.eachLine(handle => {
        const text = handle.text;
        lines++;
        chars += text.length + 1;
        let inWord = false;
        for (let i = 0; i < text.length; i++) {
            const code = text.charCodeAt(i);
            const space = code <= 32 || (code >= 160 && /\s/.test(text[i]));
            if (!space && !inWord) words++;
            inWord = !space;
            if (code === 44 && text.length > 1000 && text.startsWith(';base64,', i - 7)) {
                const end = text.indexOf(')', i);
                if (end > 0) i = end - 1;
            }
        }
    });
    if (chars <= 0) chars = lines = 0;
    const pages = Math.max(1, Math.ceil(words / 500));
    const sLeft = document.getElementById('status-left');
    const loc = currentLang === 'it' ? 'it-IT' : 'en-US';
    if (sLeft) {
        if (currentLang === 'it') {
            sLeft.textContent = `Caratteri: ${chars.toLocaleString(loc)} | Parole: ${words.toLocaleString(loc)} | Righe: ${lines} | ~${pages} pag.`;
        } else {
            sLeft.textContent = `Characters: ${chars.toLocaleString(loc)} | Words: ${words.toLocaleString(loc)} | Lines: ${lines} | ~${pages} ${pages === 1 ? 'page' : 'pages'}`;
        }
    }
}
