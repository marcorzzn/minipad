
        // Stato sidebar — var per compatibilità cross-script
        var sidebarVisible = false;

        // Helper to handle z-index of modals correctly
        document.querySelectorAll('.modal').forEach(m => {
            m.addEventListener('click', (e) => {
                if (e.target === m) m.style.display = 'none';
            });
        });

        /* --- MATH TOOLBAR LOGIC (v1.5.6) --- */
        let currentMathCat = 'Greco min.';
        let mathSearchQuery = '';

        const mathGroups = [
            {
                group: 'Alfabeto Greco',
                cats: ['Greco min.', 'Greco mai.', 'Greco var.']
            },
            {
                group: 'Analisi & Calcolo',
                cats: ['Integrali', 'Derivate', 'Limiti', 'Serie', 'Eq. Diff.', 'Analisi Compl.']
            },
            {
                group: 'Algebra & Geometria',
                cats: ['Trigon.', 'Funz. Spec.', 'Algebra Lin.', 'Strutture', 'Combinatoria']
            },
            {
                group: 'Fisica & Scienze',
                cats: ['Fisica', 'Quantistica']
            },
            {
                group: 'Logica & Insiemi',
                cats: ['Probabilità', 'Logica', 'Relazioni', 'Insiemi Num.']
            },
            {
                group: 'Simboli & Notazione',
                cats: ['Operatori', 'Frecce', 'Parentesi', 'Font', 'Decoratori', 'Spaziatura']
            }
        ];

        function initMathToolbar() {
            const tabsContainer = document.getElementById('math-tabs-container');
            const selectEl = document.getElementById('math-category-select');

            if (tabsContainer) {
                tabsContainer.innerHTML = '';
            }
            if (selectEl) {
                selectEl.innerHTML = '';
                mathGroups.forEach(grp => {
                    const optgroup = document.createElement('optgroup');
                    optgroup.label = tr(grp.group);
                    grp.cats.forEach(c => {
                        if (typeof mathCategories !== 'undefined' && mathCategories[c]) {
                            const opt = document.createElement('option');
                            opt.value = c;
                            opt.textContent = tr(c);
                            optgroup.appendChild(opt);
                        }
                    });
                    selectEl.appendChild(optgroup);
                });
            }

            // Quick category chips
            if (tabsContainer && typeof mathCategories !== 'undefined') {
                Object.keys(mathCategories).forEach((catName, index) => {
                    const btn = document.createElement('div');
                    btn.className = `math-tab ${index === 0 ? 'active' : ''}`;
                    btn.textContent = tr(catName);
                    btn.dataset.cat = catName;
                    btn.onclick = () => switchMathTab(catName);
                    tabsContainer.appendChild(btn);
                });
            }

            switchMathTab(currentMathCat);
        }

        function switchMathTab(catName) {
            currentMathCat = catName;
            mathSearchQuery = '';
            const searchInput = document.getElementById('math-search-input');
            const clearBtn = document.getElementById('math-search-clear');
            if (searchInput) searchInput.value = '';
            if (clearBtn) clearBtn.style.display = 'none';

            const selectEl = document.getElementById('math-category-select');
            if (selectEl && selectEl.value !== catName) {
                selectEl.value = catName;
            }

            document.querySelectorAll('.math-tab').forEach(t => {
                t.classList.toggle('active', t.dataset.cat === catName);
            });

            if (typeof mathCategories !== 'undefined' && mathCategories[catName]) {
                renderMathGrid(mathCategories[catName], `${mathCategories[catName].length} ${tr('simboli')}`);
            }
        }

        function onMathCategorySelect(catName) {
            switchMathTab(catName);
        }

        function onMathSearch(query) {
            mathSearchQuery = String(query || '').trim().toLowerCase();
            const clearBtn = document.getElementById('math-search-clear');
            if (clearBtn) clearBtn.style.display = mathSearchQuery ? 'inline-block' : 'none';

            if (!mathSearchQuery) {
                switchMathTab(currentMathCat);
                return;
            }

            // Deselect tabs visually when searching across all categories
            document.querySelectorAll('.math-tab').forEach(t => t.classList.remove('active'));

            const results = [];
            const seen = new Set();

            if (typeof mathCategories !== 'undefined') {
                Object.keys(mathCategories).forEach(cat => {
                    mathCategories[cat].forEach(item => {
                        const key = item.cmd;
                        if (seen.has(key)) return;
                        const matchCmd = item.cmd.toLowerCase().includes(mathSearchQuery);
                        const matchHtml = (item.html || '').toLowerCase().includes(mathSearchQuery);
                        const matchCat = tr(cat).toLowerCase().includes(mathSearchQuery);
                        if (matchCmd || matchHtml || matchCat) {
                            seen.add(key);
                            results.push(item);
                        }
                    });
                });
            }

            renderMathGrid(results, `${results.length} ${tr('risultati per')} "${query}"`);
        }

        function clearMathSearch() {
            const searchInput = document.getElementById('math-search-input');
            if (searchInput) {
                searchInput.value = '';
                if (typeof searchInput.focus === 'function') searchInput.focus();
            }
            onMathSearch('');
        }

        function renderMathGrid(items, badgeText) {
            const grid = document.getElementById('math-grid');
            const badge = document.getElementById('math-count-badge');
            if (badge && badgeText) {
                badge.textContent = badgeText;
            }

            if (!grid) return;
            grid.innerHTML = '';

            if (!items || items.length === 0) {
                grid.innerHTML = '<div class="mp-math-empty">' + tr('Nessun simbolo trovato. Prova con "alpha", "int", "sum", "geq", "to"...') + '</div>';
                return;
            }

            items.forEach(item => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'math-btn';
                btn.title = item.cmd;

                const renderTarget = item.cmd.length < 60 ? item.cmd : item.html;
                let rendered = false;

                if (!renderTarget.trim().startsWith('<')) {
                    try {
                        if (typeof katex !== 'undefined') {
                            btn.innerHTML = katex.renderToString(renderTarget, {
                                throwOnError: true,
                                displayMode: false,
                                strict: false
                            });
                            rendered = true;
                        }
                    } catch (e) {
                        try {
                            btn.innerHTML = katex.renderToString(item.html, {
                                throwOnError: true, displayMode: false, strict: false
                            });
                            rendered = true;
                        } catch (e2) { }
                    }
                } else {
                    btn.innerHTML = renderTarget;
                    rendered = true;
                }

                if (!rendered) {
                    const label = document.createElement('span');
                    label.className = 'math-label';
                    label.textContent = item.html.replace(/\\/g, '').substring(0, 12);
                    btn.appendChild(label);
                }

                btn.addEventListener('mouseenter', (e) => showTooltip(e, item));
                btn.addEventListener('mousemove', moveTooltip);
                btn.addEventListener('mouseleave', hideTooltip);

                btn.onclick = () => insertLatex(item.cmd);
                grid.appendChild(btn);
            });
        }

        function toggleMathBar() {
            const bar = document.getElementById('math-toolbar');
            if (!bar) return;
            bar.classList.toggle('show');
            if (bar.classList.contains('show')) {
                const search = document.getElementById('math-search-input');
                if (search && window.innerWidth >= 768) {
                    // non forzare focus su mobile per evitare tastiera virtuale indesiderata
                }
            }
        }

        window.initMathToolbar = initMathToolbar;
        window.toggleMathBar = toggleMathBar;
        window.onMathCategorySelect = onMathCategorySelect;
        window.onMathSearch = onMathSearch;
        window.clearMathSearch = clearMathSearch;
        window.switchMathTab = switchMathTab;

        // insertLatex moved to editor.js to work with EasyMDE


        /* --- TOOLTIP FUNCTIONS --- */
        const tooltip = document.getElementById('math-tooltip');

        function showTooltip(e, item) {
            tooltip.innerHTML = '';
            // Render the FULL cmd expression for the preview
            const previewDiv = document.createElement('div');
            previewDiv.style.cssText = 'font-size:16px; padding: 4px 0 8px 0;';

            if (item.html.trim().startsWith('<')) {
                previewDiv.innerHTML = item.html;
                const svg = previewDiv.querySelector('svg');
                if (svg) { svg.style.width = '40px'; svg.style.height = '40px'; }
            } else {
                try {
                    // Render the full cmd in display mode for maximum clarity
                    previewDiv.innerHTML = katex.renderToString(
                        item.cmd.length < 120 ? item.cmd : item.html,
                        { throwOnError: false, displayMode: true, strict: false }
                    );
                } catch (ex) {
                    try {
                        previewDiv.innerHTML = katex.renderToString(item.html, { throwOnError: false, displayMode: true });
                    } catch (ex2) {
                        previewDiv.textContent = item.cmd;
                    }
                }
            }
            tooltip.appendChild(previewDiv);

            // Show the raw LaTeX command below
            const cmdDiv = document.createElement('div');
            cmdDiv.style.cssText = 'font-family:monospace; font-size:10px; color:#aaa; border-top:1px solid #444; padding-top:4px; margin-top:2px; word-break:break-all;';
            cmdDiv.textContent = item.cmd;
            tooltip.appendChild(cmdDiv);

            tooltip.style.display = 'block';
            moveTooltip(e);
        }

        function moveTooltip(e) {
            const x = e.clientX + 15;
            const y = e.clientY + 15;

            const rect = tooltip.getBoundingClientRect();
            const winWidth = window.innerWidth;
            const winHeight = window.innerHeight;

            let finalX = x;
            let finalY = y;

            if (x + rect.width > winWidth) finalX = x - rect.width - 10;
            if (y + rect.height > winHeight) finalY = y - rect.height - 10;

            tooltip.style.left = finalX + 'px';
            tooltip.style.top = finalY + 'px';
        }

        function hideTooltip() {
            tooltip.style.display = 'none';
        }

        /* --- CORE PREVIEW LOGIC --- */
        function positionDropdown(menuId, btnEl) {
            const menu = document.getElementById(menuId);
            if (!menu || !btnEl) return;
            // Force display block first to get accurate rects if needed, though they are fixed
            const rect = btnEl.getBoundingClientRect();
            menu.style.top = (rect.bottom + 2) + 'px';
            menu.classList.add('show');
            menu.style.left = Math.max(0, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
        }

        function toggleFileMenu(e) {
            if (e) e.stopPropagation();
            const btn = document.getElementById('file-btn');
            const menu = document.getElementById('file-menu');
            if (!menu) return;
            const isShowing = menu.classList.contains('show');
            closeAllMenus();
            if (isShowing) return;
            MiniPadFiles.renderMenu();
            positionDropdown('file-menu', btn);
        }

        /* --- COMANDI FUORI DALLA BARRA --- */
        function renderMoreButton() {
            const bar = document.querySelector('.mp-toolbar');
            const more = document.getElementById('more-btn');
            more.hidden = true;
            more.hidden = bar.scrollWidth <= bar.clientWidth;
        }

        /** I pulsanti che non si vedono per intero, con i gruppi separati come nella barra. */
        function hiddenCommands() {
            const bar = document.querySelector('.mp-toolbar');
            const more = document.getElementById('more-btn');
            const left = bar.getBoundingClientRect().left;
            const right = more.getBoundingClientRect().left;
            const groups = [[]];
            [...bar.children].forEach(el => {
                if (el.matches('.mp-sep, .mp-toolbar-spacer')) { groups.push([]); return; }
                if (el === more || !el.matches('.mp-btn')) return;
                const r = el.getBoundingClientRect();
                if (r.width && (r.right > right || r.left < left)) groups[groups.length - 1].push(el);
            });
            return groups.filter(g => g.length);
        }

        function toggleMoreMenu(e) {
            e.stopPropagation();
            const menu = document.getElementById('more-menu');
            const isShowing = menu.classList.contains('show');
            closeAllMenus();
            if (isShowing) return;
            menu.textContent = '';
            hiddenCommands().forEach((group, i) => {
                if (i) menu.appendChild(document.createElement('div')).className = 'dropdown-divider';
                group.forEach(btn => {
                    const item = document.createElement('div');
                    item.className = 'dropdown-item mp-more-item';
                    const icon = btn.firstElementChild.cloneNode(true);
                    icon.removeAttribute('id');
                    item.append(icon, btn.title);
                    // Il clic non deve arrivare alla pagina, che chiuderebbe il menù aperto dal comando
                    item.onclick = (ev) => { ev.stopPropagation(); closeAllMenus(); btn.click(); };
                    menu.appendChild(item);
                });
            });
            positionDropdown('more-menu', document.getElementById('more-btn'));
        }

        window.addEventListener('DOMContentLoaded', renderMoreButton);
        window.addEventListener('load', renderMoreButton); // con caratteri e stili definitivi
        window.addEventListener('resize', renderMoreButton);

        function toggleFormulaMenu(e) {
            // Disabled: formula menu has been replaced by the Math Toolbar.
            console.log("toggleFormulaMenu disabled in latest version.");
        }

        function toggleTableMenu(e) {
            if (e) e.stopPropagation();
            const btn = e && e.currentTarget ? e.currentTarget : document.querySelector('[onclick*="toggleTableMenu"]');
            const menu = document.getElementById('table-menu');
            if (!menu) return;
            const isShowing = menu.classList.contains('show');
            closeAllMenus();
            if (!isShowing) positionDropdown('table-menu', btn);
        }

        function toggleListMenu(e) {
            if (e) e.stopPropagation();
            const btn = e && e.currentTarget ? e.currentTarget : document.querySelector('[onclick*="toggleListMenu"]');
            const menu = document.getElementById('list-menu');
            if (!menu) return;
            const isShowing = menu.classList.contains('show');
            closeAllMenus();
            if (!isShowing) positionDropdown('list-menu', btn);
        }

        function toggleHeadingsMenu(e) {
            if (e) e.stopPropagation();
            const btn = e && e.currentTarget ? e.currentTarget : document.querySelector('[onclick*="toggleHeadingsMenu"]');
            const menu = document.getElementById('headings-menu');
            if (!menu) return;
            const isShowing = menu.classList.contains('show');
            closeAllMenus();
            if (!isShowing) positionDropdown('headings-menu', btn);
        }

        function toggleDiagramMenu(e) {
            if (e) e.stopPropagation();
            const btn = e && e.currentTarget ? e.currentTarget : document.querySelector('[onclick*="toggleDiagramMenu"]');
            const menu = document.getElementById('diagram-dropdown-menu');
            if (!menu) return;

            // Guard idempotente: costruisce il menu una sola volta
            if (!menu.dataset.built) {
                buildDiagramMenu();
                menu.dataset.built = 'true';
            }

            const isShowing = menu.classList.contains('show');
            closeAllMenus();
            if (!isShowing) positionDropdown('diagram-dropdown-menu', btn);
        }

        function buildDiagramMenu() {
            const menu = document.getElementById('diagram-dropdown-menu');
            if (!menu) return;
            menu.innerHTML = '';

            const categories = [...new Set(diagramTemplates.map(t => t.category || "Altri"))];

            categories.forEach(cat => {
                const catTitle = document.createElement('div');
                catTitle.className = 'dropdown-title';
                catTitle.textContent = cat;
                menu.appendChild(catTitle);

                const items = diagramTemplates.filter(t => (t.category || "Altri") === cat);
                items.forEach(item => {
                    const div = document.createElement('div');
                    div.className = 'dropdown-item';

                    const titleSpan = document.createElement('span');
                    titleSpan.textContent = item.title;

                    div.appendChild(titleSpan);

                    div.onclick = () => {
                        insertDiagramAtCursor(item.code);
                        closeAllMenus();
                    };
                    menu.appendChild(div);
                });
            });
        }

        function insertCustomTable() {
            const rowsInput = document.getElementById('custom-table-rows');
            const colsInput = document.getElementById('custom-table-cols');
            let r = parseInt(rowsInput ? rowsInput.value : 4);
            let c = parseInt(colsInput ? colsInput.value : 4);
            if (isNaN(r) || r < 1 || r > 50) r = 4;
            if (isNaN(c) || c < 1 || c > 50) c = 4;
            insertTable(r, c);
        }

        const ALL_MENUS = ['more-menu', 'file-menu', 'table-menu', 'list-menu', 'headings-menu', 'diagram-dropdown-menu'];

        function closeAllMenus() {
            ALL_MENUS.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.remove('show');
            });
        }

        function closeOtherMenus(exceptId) {
            ALL_MENUS.forEach(id => {
                const el = document.getElementById(id);
                if (el && id !== exceptId) el.classList.remove('show');
            });
        }

        /* --- TABLE BUILDER --- */
        function buildTableMd(rows, cols) {
            const headerRow = '\n|' + Array.from({ length: cols }, (_, i) => ` ${tr('Intestazione')} ${i + 1} |`).join('');
            const separatorRow = '\n|' + ' --- |'.repeat(cols);
            const dataRow = '\n|' + '   |'.repeat(cols);

            return headerRow + separatorRow + dataRow.repeat(rows) + '\n';
        }

        function insertTable(rows, cols) {
            if (!rows || !cols || rows < 1 || rows > 50 || cols < 1 || cols > 50) {
                console.warn("insertTable: dimensioni non valide", rows, cols);
                return;
            }
            if (!easyMDE) {
                console.warn("insertTable: EasyMDE non inizializzato");
                return;
            }
            const table = buildTableMd(rows, cols);
            easyMDE.codemirror.replaceSelection(table);
            easyMDE.codemirror.focus();
            closeAllMenus();
        }

        /* --- MENU FIX --- */
        window.addEventListener('click', (e) => {
            // Don't close if clicking inside a dropdown menu or on a designated menu toggle button
            const insideMenu = e.target.closest('.dropdown-menu');
            const isMenuToggle = e.target.closest('.format-btn') || e.target.closest('.menu-btn');
            if (!insideMenu && !isMenuToggle) {
                closeAllMenus();
            }
        });

        // Restore saved theme
        try {
            const savedTheme = localStorage.getItem('minipad_theme');
            if (savedTheme) {
                document.body.setAttribute('data-theme', savedTheme);
            }
            if (localStorage.getItem('minipad_dark_mode') === 'true') {
                document.body.classList.add('dark-mode');
            }
        } catch (e) { }

        /* ─── FIND / REPLACE ─────────────────────────────────────────────── */
        let findBarVisible = false;
        let _findTimer = null;
        function toggleFindBar() {
            const bar = document.getElementById('find-bar');
            const input = document.getElementById('find-input');
            // Ctrl+F con la barra già aperta torna alla barra; premuto lì dentro la chiude
            if (findBarVisible && bar.contains(document.activeElement)) { closeFindBar(); return; }
            findBarVisible = true;
            bar.style.display = 'flex';
            const chosen = easyMDE ? easyMDE.codemirror.getSelection() : '';
            if (chosen && chosen.length < 200 && !chosen.includes('\n')) input.value = chosen;
            highlightFind();
            setTimeout(() => { input.focus(); input.select(); }, 50);
        }
        function closeFindBar() {
            findBarVisible = false;
            document.getElementById('find-bar').style.display = 'none';
            document.getElementById('find-count').textContent = '';
            clearTimeout(_findTimer);
            showMatches(null);
            if (easyMDE) easyMDE.codemirror.focus(); // il risultato trovato resta selezionato
        }
        /** Il testo in cui cercare: le foto incorporate non contano e non vanno mai modificate. */
        function searchableText() {
            const photos = [];
            const cuts = []; // dove stanno le foto, per ritrovare la posizione vera
            const mark = i => String.fromCharCode(0xE200 + i);
            const text = MiniPadPreview.replacePhotos(getEditorContent(), (data, at) => {
                cuts.push({ at, extra: data.length - 1 });
                return mark(photos.push(data) - 1);
            });
            const restore = t => photos.length
                ? t.replace(/[\uE200-\uF8FF]/g, ch => photos[ch.charCodeAt(0) - 0xE200] ?? ch) : t;
            const realIndex = i => {
                for (const c of cuts) { if (c.at >= i) break; i += c.extra; }
                return i;
            };
            return { text, restore, realIndex };
        }
        function findRegExp(query) {
            return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        }

        let _found = null;        // { query, version, spots: [inizio, fine] nel testo vero }
        let _findOverlay = null;
        let _findMark = null;     // il risultato attuale, evidenziato più degli altri

        function findSpots(query) {
            const cm = easyMDE.codemirror;
            if (_found && _found.query === query && cm.isClean(_found.version)) return _found.spots;
            const { text, realIndex } = searchableText();
            const spots = [...text.matchAll(findRegExp(query))]
                .map(m => [realIndex(m.index), realIndex(m.index + m[0].length - 1) + 1]);
            _found = { query, version: cm.changeGeneration(), spots };
            return spots;
        }

        /** Colora i risultati. CodeMirror lo fa solo per le righe sullo schermo: vale anche per note enormi. */
        function showMatches(query) {
            const cm = easyMDE && easyMDE.codemirror;
            if (_findMark) _findMark.clear();
            _findMark = null;
            if (!cm || (_findOverlay && _findOverlay.query === query)) return;
            if (_findOverlay) cm.removeOverlay(_findOverlay);
            _findOverlay = null;
            if (!query) return;
            const re = findRegExp(query);
            _findOverlay = {
                query,
                token(stream) {
                    if (stream.string.length > 5000) { stream.skipToEnd(); return null; }
                    re.lastIndex = stream.pos;
                    const m = re.exec(stream.string);
                    if (m && m.index === stream.pos) { stream.pos += m[0].length; return 'mp-found'; }
                    if (m) stream.pos = m.index; else stream.skipToEnd();
                    return null;
                }
            };
            cm.addOverlay(_findOverlay);
        }

        /** Va a un risultato: 1 successivo, -1 precedente, 0 il primo da dove si trova il cursore. */
        function gotoFind(step) {
            const query = document.getElementById('find-input').value;
            const countEl = document.getElementById('find-count');
            if (!easyMDE) return;
            showMatches(query);
            if (!query) { countEl.textContent = ''; return; }
            const spots = findSpots(query);
            if (!spots.length) { countEl.textContent = tr('Nessun risultato'); return; }

            const cm = easyMDE.codemirror;
            const from = cm.indexFromPos(cm.getCursor('from'));
            const to = cm.indexFromPos(cm.getCursor('to'));
            let at;
            if (step < 0) {
                at = spots.length - 1;
                while (at >= 0 && spots[at][1] > from) at--;
                if (at < 0) at = spots.length - 1; // dall'inizio si riparte dalla fine
            } else {
                // Sul risultato già selezionato "successivo" va oltre; scrivendo, invece, si resta lì
                const start = step && to > from ? to : from;
                at = Math.max(0, spots.findIndex(s => s[0] >= start));
            }
            const a = cm.posFromIndex(spots[at][0]);
            const b = cm.posFromIndex(spots[at][1]);
            cm.setSelection(a, b, { scroll: false });
            _findMark = cm.markText(a, b, { className: 'mp-found-now' });
            cm.scrollIntoView({ from: a, to: b }, 80);
            if (document.getElementById('editor-pane').classList.contains('hidden')) MiniPadPreview.showLine(a.line);
            countEl.textContent = `${at + 1} / ${spots.length}`;
        }
        function highlightFind() { gotoFind(0); }

        /** Mentre si modifica la nota: aggiorna il conteggio senza spostare il cursore. */
        function refreshFindCount() {
            clearTimeout(_findTimer);
            if (!findBarVisible) return;
            _findTimer = setTimeout(() => {
                const query = document.getElementById('find-input').value;
                if (!findBarVisible || !query) return;
                const cm = easyMDE.codemirror;
                const spots = findSpots(query);
                const from = cm.indexFromPos(cm.getCursor('from'));
                const to = cm.indexFromPos(cm.getCursor('to'));
                const at = spots.findIndex(s => s[0] === from && s[1] === to);
                document.getElementById('find-count').textContent = !spots.length ? tr('Nessun risultato')
                    : at >= 0 ? `${at + 1} / ${spots.length}`
                    : `${spots.length} ${spots.length === 1 ? tr('risultato') : tr('risultati')}`;
            }, 400);
        }
        /** Sostituisce il risultato selezionato e passa al successivo; se non ce n'è uno, lo cerca. */
        function replaceOne() {
            const query = document.getElementById('find-input').value;
            if (!query || !easyMDE) return;
            const cm = easyMDE.codemirror;
            const from = cm.indexFromPos(cm.getCursor('from'));
            const to = cm.indexFromPos(cm.getCursor('to'));
            if (findSpots(query).some(s => s[0] === from && s[1] === to)) {
                cm.replaceSelection(document.getElementById('replace-input').value);
            }
            gotoFind(0);
        }
        function findAndReplace() {
            const query = document.getElementById('find-input').value;
            const replace = document.getElementById('replace-input').value;
            if (!query) return;
            if (!easyMDE) return;
            const { text: currentContent, restore } = searchableText();
            const re = findRegExp(query);
            const matches = (currentContent.match(re) || []).length;
            if (matches === 0) { alert(tr('Nessuna occorrenza trovata.')); return; }
            // Funzione e non testo: in replace() "$$" diventerebbe "$"
            const newContent = restore(currentContent.replace(re, () => replace));
            setEditorContent(newContent);
            handleInput(newContent);
            clearTimeout(_findTimer); // resta scritto quante sostituzioni sono state fatte
            document.getElementById('find-count').textContent =
                `${matches} ${matches === 1 ? tr('sostituzione effettuata') : tr('sostituzioni effettuate')}`;
        }

        /* ─── TOC GENERATOR ──────────────────────────────────────────────── */
        function generateTOC() {
            if (!easyMDE) return;
            const content = getEditorContent();
            const headings = MiniPadPreview.headings(content);
            if (headings.length === 0) { alert(tr('Nessun titolo trovato nel documento.')); return; }
            let toc = `## ${tr('Indice')}\n\n`;
            const open = []; // livelli aperti: il rientro cresce di un passo anche se si salta da # a ###
            headings.forEach(h => {
                while (open.length && open[open.length - 1] >= h.level) open.pop();
                const text = h.text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');
                toc += `${'  '.repeat(open.length)}- [${text}](#${h.slug})\n`;
                open.push(h.level);
            });
            toc += '\n';
            const doc = easyMDE.codemirror.getDoc();
            const cursor = doc.getCursor();
            doc.replaceRange(toc, cursor);
            easyMDE.codemirror.focus();
        }

        // Auto-collapse on load
        window.addEventListener('DOMContentLoaded', () => {
            if (!sidebarVisible && !document.getElementById('sidebar').classList.contains('collapsed')) {
                document.getElementById('sidebar').classList.add('collapsed');
            }
        });

        