const diagramTemplates = [
    { category: "Mermaid (Visuale)", title: "Diagramma di Flusso", code: "```mermaid\ngraph TD\n    A[Inizio] --> B{Condizione}\n    B -->|Sì| C[Azione 1]\n    B -->|No| D[Azione 2]\n    C --> E[Fine]\n    D --> E\n```" },
    { category: "Mermaid (Visuale)", title: "Diagramma di Sequenza", code: "```mermaid\nsequenceDiagram\n    autonumber\n    Utente->>Client: Invia richiesta\n    Client->>Server: POST /api/data\n    Server-->>Client: 200 OK (JSON)\n    Client-->>Utente: Visualizza risultato\n```" },
    { category: "Mermaid (Visuale)", title: "Mappa Mentale (Mindmap)", code: "```mermaid\nmindmap\n  root((Progetto))\n    Pianificazione\n      Obiettivi\n      Milestone\n    Sviluppo\n      Editor\n      Anteprima\n    Rilascio\n```" },
    { category: "Mermaid (Visuale)", title: "Diagramma delle Classi", code: "```mermaid\nclassDiagram\n    class Documento {\n        +String titolo\n        +String contenuto\n        +salva()\n        +esporta()\n    }\n```" },
    { category: "Mermaid (Visuale)", title: "Grafico a Torta (Pie)", code: "```mermaid\npie title Distribuzione Ore\n    \"Sviluppo\" : 55\n    \"Design\" : 25\n    \"Test\" : 20\n```" },
    { category: "Blocchi", title: "Riquadro Testo", code: "+-------+\n| testo |\n+-------+" },
    { category: "Blocchi", title: "Etichetta", code: "[concetto]" },
    { category: "Blocchi", title: "Bolla", code: "(_____)" },
    { category: "Frecce", title: "Destra", code: "---->" },
    { category: "Frecce", title: "Sinistra", code: "<----" },
    { category: "Frecce", title: "Doppia", code: "<====>" },
    { category: "Frecce", title: "Freccia Curva", code: ".-->" },
    { category: "Frecce", title: "Verticale (Giu')", code: "  |\n  v" },
    { category: "Frecce", title: "Verticale (Su)", code: "  ^\n  |" },
    { category: "Forme", title: "Cerchio", code: " .-. \n(   )\n '-'" },
    { category: "Forme", title: "Rombo", code: "  /\\  \n /  \\ \n \\  / \n  \\/" },
    { category: "Forme", title: "Nuvola", code: "   .-\"\"-.   \n .'      '. \n(          )\n '-.____.-' " },
    { category: "Template rapidi", title: "Catena Dati", code: "```text\n[A] ---> [B] ---> [C]\n```" },
    { category: "Template rapidi", title: "Ciclo di Controllo", code: "```text\n[Inizio] --> [Azione] --> [Controllo] --No--> [Azione]\n                             |\n                            Si\n                             |\n                             v\n                           [Fine]\n```" },
    { category: "Template rapidi", title: "Mappa 3 Nodi", code: "```text\n          [Tema Centrale]\n            /         \\\n      [Ramo 1]      [Ramo 2]\n```" },
    { category: "Template rapidi", title: "Albero Cartelle", code: "```text\nProgetto/\n ├── Src/\n │   ├── index.html\n │   └── style.css\n └── Assets/\n     └── logo.png\n```" }
];

const i18n = {
    'it': {
        'file': 'File',
        'new': 'Nuova Scheda',
        'open': 'Apri/Importa File',
        'save_as': 'Salva con nome...',
        'print_doc': 'Stampa…',
        'export_pdf': 'Esporta PDF',
        'export_html': 'Esporta .html',
        'export_md': 'Esporta .md',
        'export_tex': 'Esporta .tex (LaTeX)',
        'export_txt': 'Esporta .txt',
        'save_title': 'Salva (Ctrl+S)',
        'clear_editor': 'Svuota Editor',
        'backup_json': 'Backup JSON',
        'restore_backup': 'Ripristina Backup',
        'backup_now': 'Scarica un backup',
        'backup_now_hint': 'Le note sono solo in questo browser. Un backup ne tiene una copia in un file.',
        'backup_later': 'Nascondi per 7 giorni',
        'saved_indicator': 'Salvato',
        'find_label': 'Cerca:',
        'replace_label': 'Sostituisci:',
        'btn_replace': 'Sostituisci tutto',
        'find_placeholder': 'Testo da cercare...',
        'replace_placeholder': 'Sostituisci con...',
        'diagram_title': 'Inserisci Diagramma',
        'tooltip_bold': 'Grassetto (Ctrl+B)',
        'tooltip_italic': 'Corsivo (Ctrl+I)',
        'tooltip_underline': 'Sottolineato',
        'tooltip_strikethrough': 'Barrato',
        'status_ready': 'Pronto',
        'status_saving': 'Salvataggio in corso...',
        'status_saved': 'Salvato in locale',
        'status_at': ' alle ',
        'status_error': 'Errore salvataggio: scarica backup',
        'status_unreadable': 'Archivio non letto: ricarica la pagina',
        'archive_unreadable': 'Non riesco a leggere le note salvate. Non sono state toccate.\n\nOK: ricarica la pagina e riprova.\nAnnulla: continua con una nota provvisoria, che verrà aggiunta alle altre appena l\'archivio torna leggibile.',
        'conflict_suffix': ' (altra versione)',
        'placeholder': 'Scrivi qui... Usa $$ ... $$ per formule.',
        'new_tab_name': 'Nuova Nota',
        'tab_rename_prompt': 'Rinomina scheda:',
        'tab_untitled': 'Senza nome',
        'tab_close_confirm': "Chiudere l'ultima scheda?",
        'btn_guida': 'Informazioni / Guida',
        'help_title': 'Guida a minipad',
        'insert_pagebreak': 'Inserisci Salto Pagina',
        'index_chat': 'Indicizza Conversazione AI…',
        'chat_panel': 'Indice Conversazione (Pannello)',
        'group_btn': 'Gruppo',
        'tab_btn': 'Scheda',
        'open_tabs': 'Schede aperte',
        'btn_find': 'Cerca (Ctrl+F)',
        'btn_toc': 'Genera indice',
        'sidebar_search': 'Cerca nelle note...',
        'install_pwa': 'Installa minipad',
        'delete_tab_confirm': 'Spostare questa nota nel cestino?',
        'photo': 'foto',
        'trash': 'Cestino',
        'versions': 'Versioni precedenti',
        'versions_info': 'Il testo mostrato è quello che nella nota di adesso non c\'è. Ripristinando, anche il testo di adesso resta tra le versioni.',
        'versions_none': 'Ancora nessuna versione: si creano da sole mentre scrivi.',
        'versions_unreadable': 'Non riesco a leggere le versioni. Riprova tra poco.',
        'versions_same': 'Niente in più rispetto ad adesso',
        'versions_open': 'Apri a parte',
        'trash_info': 'Qui restano le ultime 20 note eliminate.',
        'trash_empty_state': 'Il cestino è vuoto.',
        'trash_restore': 'Ripristina',
        'trash_delete': 'Elimina',
        'trash_empty': 'Svuota cestino',
        'trash_close': 'Chiudi',
        'trash_deleted_on': 'Eliminata il ',
        'trash_delete_confirm': 'Eliminare definitivamente questa nota? Non si potrà recuperare.',
        'trash_empty_confirm': 'Eliminare definitivamente tutte le note nel cestino? Non si potranno recuperare.',
        'new_group_prompt': 'Nome del nuovo gruppo:',
        'rename_group_prompt': 'Nuovo nome gruppo:',
        'delete_group_confirm': 'Eliminare il gruppo? Le schede saranno spostate in "Senza Gruppo".',
        'rename_tab_prompt': 'Nuovo titolo:',
        'uncategorized_group': 'Senza Gruppo',
        'clear_editor_confirm': "Sei sicuro di voler svuotare l'editor?\nIl testo resterà in File > Versioni precedenti."
    },
    'en': {
        'file': 'File',
        'new': 'New Note',
        'open': 'Open/Import File',
        'save_as': 'Save as...',
        'print_doc': 'Print…',
        'export_pdf': 'Export PDF',
        'export_html': 'Export .html',
        'export_md': 'Export .md',
        'export_tex': 'Export .tex (LaTeX)',
        'export_txt': 'Export .txt',
        'save_title': 'Save (Ctrl+S)',
        'clear_editor': 'Clear Editor',
        'backup_json': 'JSON Backup',
        'restore_backup': 'Restore Backup',
        'backup_now': 'Download a backup',
        'backup_now_hint': 'Your notes are only in this browser. A backup keeps a copy in a file.',
        'backup_later': 'Hide for 7 days',
        'saved_indicator': 'Saved',
        'find_label': 'Find:',
        'replace_label': 'Replace:',
        'btn_replace': 'Replace All',
        'find_placeholder': 'Search text...',
        'replace_placeholder': 'Replace with...',
        'diagram_title': 'Insert Diagram',
        'tooltip_bold': 'Bold (Ctrl+B)',
        'tooltip_italic': 'Italic (Ctrl+I)',
        'tooltip_underline': 'Underline',
        'tooltip_strikethrough': 'Strikethrough',
        'status_ready': 'Ready',
        'status_saving': 'Saving...',
        'status_saved': 'Saved locally',
        'status_at': ' at ',
        'status_error': 'Save error: download backup',
        'status_unreadable': 'Archive not read: reload the page',
        'archive_unreadable': 'Your saved notes cannot be read. They have not been touched.\n\nOK: reload the page and try again.\nCancel: continue with a temporary note, which will be added to the others once the archive can be read again.',
        'conflict_suffix': ' (other version)',
        'placeholder': 'Type here... Use $$ ... $$ for math.',
        'new_tab_name': 'New Note',
        'tab_rename_prompt': 'Rename tab:',
        'tab_untitled': 'Untitled',
        'tab_close_confirm': "Close the last tab?",
        'btn_guida': 'About / Guide',
        'help_title': 'minipad Guide',
        'insert_pagebreak': 'Insert Page Break',
        'index_chat': 'Index AI Conversation…',
        'chat_panel': 'Conversation Index (Panel)',
        'group_btn': 'Group',
        'tab_btn': 'Tab',
        'open_tabs': 'Open tabs',
        'btn_find': 'Find (Ctrl+F)',
        'btn_toc': 'Generate table of contents',
        'sidebar_search': 'Search notes...',
        'install_pwa': 'Install minipad',
        'delete_tab_confirm': 'Move this note to the trash?',
        'photo': 'photo',
        'trash': 'Trash',
        'versions': 'Previous versions',
        'versions_info': 'The text shown is what is missing from the current note. When you restore, the current text is kept among the versions too.',
        'versions_none': 'No versions yet: they are created as you write.',
        'versions_unreadable': 'The versions cannot be read. Try again shortly.',
        'versions_same': 'Nothing more than the current text',
        'versions_open': 'Open separately',
        'trash_info': 'The last 20 deleted notes are kept here.',
        'trash_empty_state': 'The trash is empty.',
        'trash_restore': 'Restore',
        'trash_delete': 'Delete',
        'trash_empty': 'Empty trash',
        'trash_close': 'Close',
        'trash_deleted_on': 'Deleted on ',
        'trash_delete_confirm': 'Permanently delete this note? It cannot be recovered.',
        'trash_empty_confirm': 'Permanently delete all notes in the trash? They cannot be recovered.',
        'new_group_prompt': 'New group name:',
        'rename_group_prompt': 'New group name:',
        'delete_group_confirm': 'Delete group? Tabs will be moved to "Uncategorized".',
        'rename_tab_prompt': 'New title:',
        'uncategorized_group': 'Uncategorized',
        'clear_editor_confirm': 'Are you sure you want to clear the editor?\nThe text will stay in File > Previous versions.'
    }
};

/** Testi in inglese dell'interfaccia, partendo dalla frase italiana scritta in pagina o nel codice. */
const EN_TEXT = {
    // Barra
    'Formattazione': 'Formatting',
    'Menu File': 'File menu',
    'Schede e Gruppi di note': 'Note tabs and groups',
    'Corsivo (Ctrl+I)': 'Italic (Ctrl+I)',
    'Sottolineato (Ctrl+U)': 'Underline (Ctrl+U)',
    'Dimensione': 'Size',
    'Apice': 'Superscript',
    'Pedice': 'Subscript',
    'Colore del testo': 'Text color',
    'Evidenziatore': 'Highlighter',
    'Allinea a sinistra': 'Align left',
    'Centra': 'Center',
    'Allinea a destra': 'Align right',
    'Giustifica': 'Justify',
    'Titolo': 'Heading',
    'Elenco': 'List',
    'Codice nella riga': 'Inline code',
    'Simboli matematici (π)': 'Math symbols (π)',
    'Tabella': 'Table',
    'Citazione': 'Quote',
    'Riga orizzontale': 'Horizontal rule',
    'HTML nella riga': 'Inline HTML',
    'Salto pagina (stampa)': 'Page break (print)',
    'Diagrammi Mermaid': 'Mermaid diagrams',
    'Indicizza conversazione AI': 'Index AI conversation',
    'Vista divisa': 'Split view',
    'Solo editor': 'Editor only',
    'Solo anteprima': 'Preview only',
    'Cambia colori (tema)': 'Change colors (theme)',
    'Modalità scura': 'Dark mode',
    'Schermo intero (Zen)': 'Full screen (Zen)',
    'Esci dallo schermo intero': 'Exit full screen',
    // Menù
    'Titolo H1': 'Heading H1',
    'Titolo H2': 'Heading H2',
    'Titolo H3': 'Heading H3',
    'Titolo H4': 'Heading H4',
    'Titolo H5': 'Heading H5',
    'Titolo H6': 'Heading H6',
    'Paragrafo normale': 'Normal paragraph',
    'Elenco puntato': 'Bulleted list',
    'Elenco con asterisco': 'Asterisk list',
    'Elenco con più': 'Plus list',
    'Elenco numerato': 'Numbered list',
    'Casella vuota': 'Empty checkbox',
    'Casella spuntata': 'Checked checkbox',
    'Tabella 2×2': '2×2 table',
    'Tabella 3×3': '3×3 table',
    'Tabella 4×4': '4×4 table',
    'Tabella 3×5': '3×5 table',
    'Righe': 'Rows',
    'Colonne': 'Columns',
    'Inserisci': 'Insert',
    'Rinomina': 'Rename',
    'Sposta in:': 'Move to:',
    '(Senza Gruppo)': '(Uncategorized)',
    'Nuovo Gruppo': 'New Group',
    'Doppio clic per rinominare': 'Double-click to rename',
    'Ora': 'Now',
    // Formule
    'Funzioni e formule matematiche': 'Math functions and formulas',
    'Categoria:': 'Category:',
    'Cerca simbolo (es. alpha, int, sum)...': 'Search symbol (e.g. alpha, int, sum)...',
    'Cancella ricerca': 'Clear search',
    'Nessun simbolo trovato. Prova con "alpha", "int", "sum", "geq", "to"...': 'No symbols found. Try "alpha", "int", "sum", "geq", "to"...',
    'simboli': 'symbols',
    'Alfabeto Greco': 'Greek Alphabet',
    'Analisi & Calcolo': 'Calculus & Analysis',
    'Algebra & Geometria': 'Algebra & Geometry',
    'Fisica & Scienze': 'Physics & Science',
    'Logica & Insiemi': 'Logic & Sets',
    'Simboli & Notazione': 'Symbols & Notation',
    'Greco min.': 'Greek lower',
    'Greco mai.': 'Greek upper',
    'Greco var.': 'Greek var.',
    'Integrali': 'Integrals',
    'Derivate': 'Derivatives',
    'Limiti': 'Limits',
    'Serie': 'Series',
    'Trigon.': 'Trig.',
    'Funz. Spec.': 'Special Func.',
    'Probabilità': 'Probability',
    'Fisica': 'Physics',
    'Quantistica': 'Quantum',
    'Eq. Diff.': 'Diff. Eq.',
    'Algebra Lin.': 'Linear Algebra',
    'Analisi Compl.': 'Complex Analysis',
    'Strutture': 'Structures',
    'Combinatoria': 'Combinatorics',
    'Logica': 'Logic',
    'Relazioni': 'Relations',
    'Frecce': 'Arrows',
    'Operatori': 'Operators',
    'Parentesi': 'Brackets',
    'Insiemi Num.': 'Number Sets',
    'Font': 'Font',
    'Decoratori': 'Accents',
    'Spaziatura': 'Spacing',
    // Cerca e sostituisci, indice
    'risultato': 'result',
    'risultati': 'results',
    'risultati per': 'results for',
    'Nessun risultato': 'No results',
    'Nessuna occorrenza trovata.': 'No matches found.',
    'sostituzione effettuata': 'replacement made',
    'sostituzioni effettuate': 'replacements made',
    'Nessun titolo trovato nel documento.': 'No headings found in the document.',
    'Indice': 'Table of Contents',
    // Testo inserito nella nota
    'Intestazione': 'Header',
    'Testo del link': 'Link text',
    'URL del link:': 'Link URL:',
    'Testo': 'Text',
    // Avvisi
    'Modalità: Scura': 'Mode: Dark',
    'Modalità: Chiara': 'Mode: Light',
    'Tema: Predefinito': 'Theme: Default',
    'Tema: Seppia': 'Theme: Sepia',
    'Tema: Hacker': 'Theme: Hacker',
    'documento': 'document',
    'Inserisci il nome del file:': 'Enter the file name:',
    'Questo unirà le note salvate in questo browser con quelle del backup. Continuare?': 'This will merge the notes saved in this browser with those in the backup. Continue?',
    'Backup importato con successo!': 'Backup imported successfully!',
    'File di backup non valido o vuoto.': 'The backup file is invalid or empty.',
    'Errore nella lettura del file JSON di backup.': 'The JSON backup file could not be read.',
    'Non posso colorare più righe insieme: si romperebbe la formattazione. Seleziona una sola riga o parola.': 'Multiple lines cannot be colored at once: it would break the formatting. Select a single line or word.',
    'Non posso applicare questo stile a più righe insieme.': 'This style cannot be applied to multiple lines at once.',
    // Stampa ed esportazione
    'Stampa': 'Print',
    'Anteprima foglio A4': 'A4 sheet preview',
    'A4 verticale': 'A4 portrait',
    'A4 orizzontale': 'A4 landscape',
    'A4 verticale, 15 mm': 'A4 portrait, 15 mm',
    'Margini:': 'Margins:',
    'Stretti (10 mm)': 'Narrow (10 mm)',
    'Normali (15 mm)': 'Normal (15 mm)',
    'Ampi (25 mm)': 'Wide (25 mm)',
    'Minimi (6 mm)': 'Minimum (6 mm)',
    'Orientamento:': 'Orientation:',
    'Verticale': 'Portrait',
    'Orizzontale': 'Landscape',
    'Carattere:': 'Font:',
    'Moderno (senza grazie)': 'Modern (sans-serif)',
    'Classico (con grazie)': 'Classic (serif)',
    'Monospazio': 'Monospace',
    'Dimensione del testo:': 'Text size:',
    'Compatto (10.5 pt)': 'Compact (10.5 pt)',
    'Normale (12 pt)': 'Normal (12 pt)',
    'Grande (13.5 pt)': 'Large (13.5 pt)',
    'Interlinea:': 'Line spacing:',
    'Compatta (1.4)': 'Compact (1.4)',
    'Normale (1.6)': 'Normal (1.6)',
    'Ampia (1.85)': 'Wide (1.85)',
    'Stile:': 'Style:',
    'Pulito con accenti di colore': 'Clean with color accents',
    'Accademico in bianco e nero': 'Academic black and white',
    'Editoriale formale': 'Formal editorial',
    'Non spezzare formule, diagrammi, tabelle e liste': 'Do not split formulas, diagrams, tables and lists',
    'Mostra il titolo del documento in alto': 'Show the document title at the top',
    'Mostra data e ora in fondo': 'Show date and time at the bottom',
    'Inizia ogni capitolo (titolo H1) su una nuova pagina': 'Start each chapter (H1 heading) on a new page',
    'A sinistra vedi il PDF in formato A4. Premi "Scarica PDF" per salvarlo con lo stile scelto.': 'The A4 PDF is shown on the left. Press "Download PDF" to save it with the chosen style.',
    'A sinistra vedi il foglio A4. Per la qualità migliore premi "Stampa / Salva PDF".': 'The A4 sheet is shown on the left. For the best quality press "Print / Save PDF".',
    'Inserisci un salto pagina nella nota': 'Insert a page break in the note',
    'Annulla': 'Cancel',
    'Scarica PDF': 'Download PDF',
    'Scarica direttamente il file PDF': 'Download the PDF file directly',
    'Stampa / Salva PDF': 'Print / Save PDF',
    'Apri la finestra di stampa del browser, da cui puoi anche salvare in PDF': 'Open the browser print window, where you can also save as PDF',
    'Documento': 'Document',
    'Documento esportato': 'Exported document',
    'Documento formattato': 'Formatted document',
    'Anteprima di stampa': 'Print preview',
    'Generato il': 'Generated on',
    'PDF non disponibile: un componente non è stato caricato. Puoi usare "Stampa / Salva PDF".': 'PDF not available: a component was not loaded. You can use "Print / Save PDF".',
    "Errore durante l'esportazione PDF:": 'PDF export error:',
    'Il browser ha bloccato la finestra: consenti i popup per stampare o salvare in PDF.': 'The browser blocked the window: allow popups to print or save as PDF.',
    // Conversazioni AI
    'Incolla qui la chat (Ctrl+V)…': 'Paste the chat here (Ctrl+V)…',
    "Dove mostrare l'indice:": 'Where to show the index:',
    'Pannello laterale (consigliato)': 'Side panel (recommended)',
    "Nel testo, all'inizio": 'In the text, at the beginning',
    'Entrambi': 'Both',
    'Dove mettere la conversazione:': 'Where to put the conversation:',
    'Al posto della nota corrente': 'Replace the current note',
    'In fondo alla nota corrente': 'At the end of the current note',
    'In una nuova nota': 'In a new note',
    'Dividi il testo in turni Utente / Assistente': 'Split the text into User / Assistant turns',
    'Analizza e indicizza': 'Analyze and index',
    'Indice della conversazione': 'Conversation index',
    'Indice chat': 'Chat index',
    'Turno precedente (Alt+↑)': 'Previous turn (Alt+↑)',
    'Turno precedente': 'Previous turn',
    'Turno successivo (Alt+↓)': 'Next turn (Alt+↓)',
    'Turno successivo': 'Next turn',
    'Formatta la nota come conversazione (un titolo per turno)': 'Format the note as a conversation (one heading per turn)',
    "Aggiorna l'indice": 'Refresh the index',
    "Copia l'indice in Markdown": 'Copy the index as Markdown',
    'Cerca nella conversazione…': 'Search the conversation…',
    'Cerca nella conversazione': 'Search the conversation',
    // Diagrammi
    'Modelli': 'Templates',
    'Codice Mermaid': 'Mermaid code',
    'Anteprima': 'Preview',
    "Inserisci nell'editor": 'Insert into editor',
    "L'anteprima apparirà qui": 'The preview will appear here',
    'Mermaid non è caricato.': 'Mermaid is not loaded.',
    'Mermaid non ha restituito un diagramma': 'Mermaid did not return a diagram',
    'Errore di sintassi Mermaid': 'Mermaid syntax error',
    'Impossibile inserire: nessun editor attivo trovato.': 'Cannot insert: no active editor found.',
    'Flusso': 'Flowchart',
    'Sequenza': 'Sequence',
    'Classi': 'Class',
    'Stati': 'State',
    'Torta': 'Pie',
    'Mappa mentale': 'Mindmap',
    'Dall\'alto in basso': 'Top to bottom',
    'Immagine': 'Image',
    'Da sinistra a destra': 'Left to right',
    'Con sottoprocessi': 'With subprocesses',
    'Base': 'Basic',
    'Con attivazione': 'With activation',
    'Errori': 'Errors',
    'Interfacce': 'Interfaces',
    'Con scelte': 'With choices',
    'Con percentuali': 'With percentages',
    'Progetto': 'Project',
    'Ramo di sviluppo': 'Feature branch'
};
// Le frasi che hanno già una chiave non vanno tradotte due volte
Object.keys(i18n.it).forEach(k => { if (!(i18n.it[k] in EN_TEXT)) EN_TEXT[i18n.it[k]] = i18n.en[k]; });

/** Testo nella lingua scelta; quello italiano fa da originale. */
function tr(text) {
    return currentLang === 'en' && Object.hasOwn(EN_TEXT, text) ? EN_TEXT[text] : text;
}

function uiLocale() {
    return currentLang === 'it' ? 'it-IT' : 'en-US';
}

const _pageTexts = [];

/** Raccoglie i testi fissi di una parte di pagina, prima che vi compaiano le note. */
function trackTexts(root) {
    const add = (text, set) => {
        const it = text.trim().replace(/\s+/g, ' ');
        if (it in EN_TEXT) _pageTexts.push(() => set(tr(it)));
    };
    const walker = document.createTreeWalker(root, 4); // 4 = solo testo
    while (walker.nextNode()) {
        const node = walker.currentNode;
        add(node.data, v => { node.data = v; });
    }
    ['title', 'placeholder', 'aria-label'].forEach(name => {
        root.querySelectorAll(`[${name}]`).forEach(el => add(el.getAttribute(name), v => el.setAttribute(name, v)));
    });
}

function translatePage() {
    document.documentElement.lang = currentLang;
    _pageTexts.forEach(update => update());
}

const MONTHS = {
    it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
    en: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
};

/** Le note conservano la data già scritta ("29 dic, 14:33" o "Dec 29, 02:33 PM"): la mostra nella lingua scelta. */
function localDate(text) {
    const m = /^(?:(\d{1,2}) ([a-z]{3})|([a-z]{3}) (\d{1,2})),? (\d{1,2}):(\d{2})(?:\s*([ap])m)?$/i.exec(text || '');
    if (!m) return text;
    const month = MONTHS[m[2] ? 'it' : 'en'].indexOf((m[2] || m[3]).toLowerCase());
    if (month < 0) return text;
    const hour = m[7] ? (m[5] % 12) + (m[7].toLowerCase() === 'p' ? 12 : 0) : Number(m[5]);
    return new Date(2024, month, m[1] || m[4], hour, m[6])
        .toLocaleString(uiLocale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
const mathCategories = {
            // ── GREEK ──
            "Greco min.": [
                { cmd: "\\alpha", html: "\\alpha" }, { cmd: "\\beta", html: "\\beta" },
                { cmd: "\\gamma", html: "\\gamma" }, { cmd: "\\delta", html: "\\delta" },
                { cmd: "\\epsilon", html: "\\epsilon" }, { cmd: "\\zeta", html: "\\zeta" },
                { cmd: "\\eta", html: "\\eta" }, { cmd: "\\theta", html: "\\theta" },
                { cmd: "\\iota", html: "\\iota" }, { cmd: "\\kappa", html: "\\kappa" },
                { cmd: "\\lambda", html: "\\lambda" }, { cmd: "\\mu", html: "\\mu" },
                { cmd: "\\nu", html: "\\nu" }, { cmd: "\\xi", html: "\\xi" },
                { cmd: "\\pi", html: "\\pi" }, { cmd: "\\rho", html: "\\rho" },
                { cmd: "\\sigma", html: "\\sigma" }, { cmd: "\\tau", html: "\\tau" },
                { cmd: "\\upsilon", html: "\\upsilon" }, { cmd: "\\phi", html: "\\phi" },
                { cmd: "\\chi", html: "\\chi" }, { cmd: "\\psi", html: "\\psi" },
                { cmd: "\\omega", html: "\\omega" }
            ],
            "Greco mai.": [
                { cmd: "\\Gamma", html: "\\Gamma" }, { cmd: "\\Delta", html: "\\Delta" },
                { cmd: "\\Theta", html: "\\Theta" }, { cmd: "\\Lambda", html: "\\Lambda" },
                { cmd: "\\Xi", html: "\\Xi" }, { cmd: "\\Pi", html: "\\Pi" },
                { cmd: "\\Sigma", html: "\\Sigma" }, { cmd: "\\Upsilon", html: "\\Upsilon" },
                { cmd: "\\Phi", html: "\\Phi" }, { cmd: "\\Psi", html: "\\Psi" },
                { cmd: "\\Omega", html: "\\Omega" }
            ],
            "Greco var.": [
                { cmd: "\\varepsilon", html: "\\varepsilon" }, { cmd: "\\varphi", html: "\\varphi" },
                { cmd: "\\varpi", html: "\\varpi" }, { cmd: "\\varrho", html: "\\varrho" },
                { cmd: "\\varsigma", html: "\\varsigma" }, { cmd: "\\vartheta", html: "\\vartheta" },
                { cmd: "\\varkappa", html: "\\varkappa" }
            ],
            // ── INTEGRALI ──
            "Integrali": [
                { cmd: "\\int", html: "\\int" },
                { cmd: "\\int_{a}^{b}", html: "\\int_{a}^{b}" },
                { cmd: "\\int_{a}^{b} f(x)\\,dx", html: "\\int_{a}^{b} f(x)\\,dx" },
                { cmd: "\\int_{0}^{\\infty} f(x)\\,dx", html: "\\int_{0}^{\\infty} f(x)\\,dx" },
                { cmd: "\\int_{-\\infty}^{+\\infty} f(x)\\,dx", html: "\\int_{-\\infty}^{+\\infty} f(x)\\,dx" },
                { cmd: "\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}", html: "\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}" },
                { cmd: "\\iint_{D}", html: "\\iint_{D}" },
                { cmd: "\\iint_{D} f(x,y)\\,dA", html: "\\iint_{D} f(x,y)\\,dA" },
                { cmd: "\\iiint_{V}", html: "\\iiint_{V}" },
                { cmd: "\\iiint_{V} f(x,y,z)\\,dV", html: "\\iiint_{V} f(x,y,z)\\,dV" },
                { cmd: "\\oint_{C}", html: "\\oint_{C}" },
                { cmd: "\\oint_{C} \\mathbf{F} \\cdot d\\mathbf{r}", html: "\\oint_{C} \\mathbf{F} \\cdot d\\mathbf{r}" },
                { cmd: "\\int_0^{2\\pi}", html: "\\int_0^{2\\pi}" },
                { cmd: "\\int_0^1", html: "\\int_0^1" },
                { cmd: "\\int_C f\\,ds", html: "\\int_C f\\,ds" },
                { cmd: "\\int_a^b u\\,dv = [uv]_a^b - \\int_a^b v\\,du", html: "\\int_a^b u\\,dv = [uv]_a^b - \\int_a^b v\\,du" }
            ],
            // ── DERIVATE ──
            "Derivate": [
                { cmd: "\\frac{d}{dx}", html: "\\frac{d}{dx}" },
                { cmd: "\\frac{dy}{dx}", html: "\\frac{dy}{dx}" },
                { cmd: "\\frac{d^2y}{dx^2}", html: "\\frac{d^2y}{dx^2}" },
                { cmd: "\\frac{d^n y}{dx^n}", html: "\\frac{d^n y}{dx^n}" },
                { cmd: "\\frac{d}{dx}\\left[f(x)\\right]", html: "\\frac{d}{dx}\\left[f(x)\\right]" },
                { cmd: "\\frac{\\partial}{\\partial x}", html: "\\frac{\\partial}{\\partial x}" },
                { cmd: "\\frac{\\partial f}{\\partial x}", html: "\\frac{\\partial f}{\\partial x}" },
                { cmd: "\\frac{\\partial^2 f}{\\partial x^2}", html: "\\frac{\\partial^2 f}{\\partial x^2}" },
                { cmd: "\\frac{\\partial^2 f}{\\partial x \\partial y}", html: "\\frac{\\partial^2 f}{\\partial x \\partial y}" },
                { cmd: "\\frac{\\partial^n f}{\\partial x^n}", html: "\\frac{\\partial^n f}{\\partial x^n}" },
                { cmd: "f'(x)", html: "f'(x)" }, { cmd: "f''(x)", html: "f''(x)" },
                { cmd: "f^{(n)}(x)", html: "f^{(n)}(x)" },
                { cmd: "\\dot{x}", html: "\\dot{x}" }, { cmd: "\\ddot{x}", html: "\\ddot{x}" },
                { cmd: "\\nabla f", html: "\\nabla f" }, { cmd: "\\nabla^2 f", html: "\\nabla^2 f" },
                { cmd: "\\frac{Df}{Dt}", html: "\\frac{Df}{Dt}" },
                { cmd: "\\left. \\frac{df}{dx} \\right|_{x=a}", html: "\\left. \\frac{df}{dx} \\right|_{x=a}" }
            ],
            // ── LIMITI ──
            "Limiti": [
                { cmd: "\\lim_{x \\to a}", html: "\\lim_{x \\to a}" },
                { cmd: "\\lim_{x \\to 0}", html: "\\lim_{x \\to 0}" },
                { cmd: "\\lim_{x \\to \\infty}", html: "\\lim_{x \\to \\infty}" },
                { cmd: "\\lim_{x \\to -\\infty}", html: "\\lim_{x \\to -\\infty}" },
                { cmd: "\\lim_{n \\to \\infty}", html: "\\lim_{n \\to \\infty}" },
                { cmd: "\\lim_{h \\to 0} \\frac{f(x+h)-f(x)}{h}", html: "\\lim_{h \\to 0} \\frac{f(x+h)-f(x)}{h}" },
                { cmd: "\\lim_{x \\to a^+}", html: "\\lim_{x \\to a^+}" },
                { cmd: "\\lim_{x \\to a^-}", html: "\\lim_{x \\to a^-}" },
                { cmd: "\\limsup_{n \\to \\infty}", html: "\\limsup_{n \\to \\infty}" },
                { cmd: "\\liminf_{n \\to \\infty}", html: "\\liminf_{n \\to \\infty}" },
                { cmd: "\\lim_{(x,y) \\to (0,0)}", html: "\\lim_{(x,y) \\to (0,0)}" },
                { cmd: "\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1", html: "\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1" },
                { cmd: "\\lim_{n \\to \\infty} \\left(1+\\frac{1}{n}\\right)^n = e", html: "\\lim_{n \\to \\infty} \\left(1+\\frac{1}{n}\\right)^n = e" }
            ],
            // ── SERIE ──
            "Serie": [
                { cmd: "\\sum_{n=0}^{\\infty} a_n", html: "\\sum_{n=0}^{\\infty} a_n" },
                { cmd: "\\sum_{n=1}^{N} a_n", html: "\\sum_{n=1}^{N} a_n" },
                { cmd: "\\sum_{n=0}^{\\infty} \\frac{x^n}{n!}", html: "\\sum_{n=0}^{\\infty} \\frac{x^n}{n!}" },
                { cmd: "\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}", html: "\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}" },
                { cmd: "\\sum_{n=0}^{\\infty} r^n = \\frac{1}{1-r}", html: "\\sum_{n=0}^{\\infty} r^n = \\frac{1}{1-r}" },
                { cmd: "f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(a)}{n!}(x-a)^n", html: "f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(a)}{n!}(x-a)^n" },
                { cmd: "e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}", html: "e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}" },
                { cmd: "\\sin x = \\sum_{n=0}^{\\infty} \\frac{(-1)^n x^{2n+1}}{(2n+1)!}", html: "\\sin x = \\sum_{n=0}^{\\infty} \\frac{(-1)^n x^{2n+1}}{(2n+1)!}" },
                { cmd: "\\prod_{i=1}^{n} a_i", html: "\\prod_{i=1}^{n} a_i" },
                { cmd: "\\sum_{k=0}^{n} \\binom{n}{k} a^k b^{n-k}", html: "\\sum_{k=0}^{n} \\binom{n}{k} a^k b^{n-k}" }
            ],
            // ── TRIGONOMETRIA ──
            "Trigon.": [
                { cmd: "\\sin(x)", html: "\\sin(x)" }, { cmd: "\\cos(x)", html: "\\cos(x)" },
                { cmd: "\\tan(x)", html: "\\tan(x)" }, { cmd: "\\cot(x)", html: "\\cot(x)" },
                { cmd: "\\sec(x)", html: "\\sec(x)" }, { cmd: "\\csc(x)", html: "\\csc(x)" },
                { cmd: "\\arcsin(x)", html: "\\arcsin(x)" }, { cmd: "\\arccos(x)", html: "\\arccos(x)" },
                { cmd: "\\arctan(x)", html: "\\arctan(x)" },
                { cmd: "\\sinh(x)", html: "\\sinh(x)" }, { cmd: "\\cosh(x)", html: "\\cosh(x)" },
                { cmd: "\\tanh(x)", html: "\\tanh(x)" }, { cmd: "\\coth(x)", html: "\\coth(x)" },
                { cmd: "\\sin^2 x + \\cos^2 x = 1", html: "\\sin^2 x + \\cos^2 x = 1" },
                { cmd: "\\sin(A \\pm B) = \\sin A\\cos B \\pm \\cos A\\sin B", html: "\\sin(A \\pm B) = \\sin A\\cos B \\pm \\cos A\\sin B" },
                { cmd: "\\cos(A \\pm B) = \\cos A\\cos B \\mp \\sin A\\sin B", html: "\\cos(A \\pm B) = \\cos A\\cos B \\mp \\sin A\\sin B" },
                { cmd: "\\tan(A+B) = \\frac{\\tan A + \\tan B}{1 - \\tan A\\tan B}", html: "\\tan(A+B) = \\frac{\\tan A + \\tan B}{1 - \\tan A\\tan B}" }
            ],
            // ── FUNZIONI SPECIALI ──
            "Funz. Spec.": [
                { cmd: "\\Gamma(n) = (n-1)!", html: "\\Gamma(n) = (n-1)!" },
                { cmd: "\\Gamma(z) = \\int_0^{\\infty} t^{z-1} e^{-t}\\,dt", html: "\\Gamma(z) = \\int_0^{\\infty} t^{z-1} e^{-t}\\,dt" },
                { cmd: "B(x,y) = \\frac{\\Gamma(x)\\Gamma(y)}{\\Gamma(x+y)}", html: "B(x,y) = \\frac{\\Gamma(x)\\Gamma(y)}{\\Gamma(x+y)}" },
                { cmd: "\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s}", html: "\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s}" },
                { cmd: "\\text{erf}(x) = \\frac{2}{\\sqrt{\\pi}}\\int_0^x e^{-t^2}\\,dt", html: "\\text{erf}(x) = \\frac{2}{\\sqrt{\\pi}}\\int_0^x e^{-t^2}\\,dt" },
                { cmd: "\\text{erfc}(x) = 1 - \\text{erf}(x)", html: "\\text{erfc}(x) = 1 - \\text{erf}(x)" },
                { cmd: "J_n(x)", html: "J_n(x)" },
                { cmd: "P_n(x)", html: "P_n(x)" },
                { cmd: "H_n(x)", html: "H_n(x)" },
                { cmd: "\\text{Li}_2(x) = -\\int_0^x \\frac{\\ln(1-t)}{t}\\,dt", html: "\\text{Li}_2(x) = -\\int_0^x \\frac{\\ln(1-t)}{t}\\,dt" },
                { cmd: "\\psi(x) = \\frac{\\Gamma'(x)}{\\Gamma(x)}", html: "\\psi(x) = \\frac{\\Gamma'(x)}{\\Gamma(x)}" }
            ],
            // ── PROBABILITÀ ──
            "Probabilità": [
                { cmd: "P(A)", html: "P(A)" },
                { cmd: "P(A \\mid B)", html: "P(A \\mid B)" },
                { cmd: "P(A \\cap B) = P(A)P(B\\mid A)", html: "P(A \\cap B) = P(A)P(B\\mid A)" },
                { cmd: "P(A \\cup B) = P(A)+P(B)-P(A\\cap B)", html: "P(A \\cup B) = P(A)+P(B)-P(A\\cap B)" },
                { cmd: "\\mathbb{E}[X]", html: "\\mathbb{E}[X]" },
                { cmd: "\\mathbb{E}[X] = \\sum_x x\\, P(X=x)", html: "\\mathbb{E}[X] = \\sum_x x\\, P(X=x)" },
                { cmd: "\\operatorname{Var}(X) = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2", html: "\\operatorname{Var}(X) = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2" },
                { cmd: "\\bar{X} = \\frac{1}{n}\\sum_{i=1}^n X_i", html: "\\bar{X} = \\frac{1}{n}\\sum_{i=1}^n X_i" },
                { cmd: "X \\sim \\mathcal{N}(\\mu, \\sigma^2)", html: "X \\sim \\mathcal{N}(\\mu, \\sigma^2)" },
                { cmd: "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}", html: "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}" },
                { cmd: "X \\sim \\text{Bin}(n,p)", html: "X \\sim \\text{Bin}(n,p)" },
                { cmd: "X \\sim \\text{Pois}(\\lambda)", html: "X \\sim \\text{Pois}(\\lambda)" },
                { cmd: "\\rho_{XY} = \\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X \\sigma_Y}", html: "\\rho_{XY} = \\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X \\sigma_Y}" }
            ],
            // ── FISICA ──
            "Fisica": [
                { cmd: "\\nabla \\cdot \\mathbf{F}", html: "\\nabla \\cdot \\mathbf{F}" },
                { cmd: "\\nabla \\times \\mathbf{F}", html: "\\nabla \\times \\mathbf{F}" },
                { cmd: "\\nabla^2 f", html: "\\nabla^2 f" },
                { cmd: "\\mathbf{F} = m\\mathbf{a}", html: "\\mathbf{F} = m\\mathbf{a}" },
                { cmd: "\\mathbf{v} = \\frac{d\\mathbf{r}}{dt}", html: "\\mathbf{v} = \\frac{d\\mathbf{r}}{dt}" },
                { cmd: "\\mathcal{L} = T - V", html: "\\mathcal{L} = T - V" },
                { cmd: "\\mathcal{H} = T + V", html: "\\mathcal{H} = T + V" },
                { cmd: "E = mc^2", html: "E = mc^2" },
                { cmd: "\\hbar = \\frac{h}{2\\pi}", html: "\\hbar = \\frac{h}{2\\pi}" },
                { cmd: "\\frac{d}{dt}\\frac{\\partial \\mathcal{L}}{\\partial \\dot{q}} - \\frac{\\partial \\mathcal{L}}{\\partial q} = 0", html: "\\frac{d}{dt}\\frac{\\partial \\mathcal{L}}{\\partial \\dot{q}} - \\frac{\\partial \\mathcal{L}}{\\partial q} = 0" },
                { cmd: "\\oint \\mathbf{E} \\cdot d\\mathbf{A} = \\frac{Q}{\\varepsilon_0}", html: "\\oint \\mathbf{E} \\cdot d\\mathbf{A} = \\frac{Q}{\\varepsilon_0}" },
                { cmd: "\\nabla \\times \\mathbf{E} = -\\frac{\\partial \\mathbf{B}}{\\partial t}", html: "\\nabla \\times \\mathbf{E} = -\\frac{\\partial \\mathbf{B}}{\\partial t}" }
            ],
            // ── QUANTISTICA ──
            "Quantistica": [
                { cmd: "|\\psi\\rangle", html: "|\\psi\\rangle" },
                { cmd: "\\langle\\psi|", html: "\\langle\\psi|" },
                { cmd: "\\langle\\phi|\\psi\\rangle", html: "\\langle\\phi|\\psi\\rangle" },
                { cmd: "\\hat{H}|\\psi\\rangle = E|\\psi\\rangle", html: "\\hat{H}|\\psi\\rangle = E|\\psi\\rangle" },
                { cmd: "i\\hbar\\frac{\\partial}{\\partial t}|\\psi\\rangle = \\hat{H}|\\psi\\rangle", html: "i\\hbar\\frac{\\partial}{\\partial t}|\\psi\\rangle = \\hat{H}|\\psi\\rangle" },
                { cmd: "[\\hat{x},\\hat{p}] = i\\hbar", html: "[\\hat{x},\\hat{p}] = i\\hbar" },
                { cmd: "\\langle\\hat{A}\\rangle = \\langle\\psi|\\hat{A}|\\psi\\rangle", html: "\\langle\\hat{A}\\rangle = \\langle\\psi|\\hat{A}|\\psi\\rangle" },
                { cmd: "\\Delta x \\Delta p \\geq \\frac{\\hbar}{2}", html: "\\Delta x \\Delta p \\geq \\frac{\\hbar}{2}" }
            ],
            // ── EQ. DIFFERENZIALI ──
            "Eq. Diff.": [
                { cmd: "y' + p(x)y = q(x)", html: "y' + p(x)y = q(x)" },
                { cmd: "y'' + py' + qy = 0", html: "y'' + py' + qy = 0" },
                { cmd: "\\frac{d^2y}{dx^2} + \\omega^2 y = 0", html: "\\frac{d^2y}{dx^2} + \\omega^2 y = 0" },
                { cmd: "y(x) = C_1 e^{r_1 x} + C_2 e^{r_2 x}", html: "y(x) = C_1 e^{r_1 x} + C_2 e^{r_2 x}" },
                { cmd: "\\frac{\\partial u}{\\partial t} = k\\frac{\\partial^2 u}{\\partial x^2}", html: "\\frac{\\partial u}{\\partial t} = k\\frac{\\partial^2 u}{\\partial x^2}" },
                { cmd: "\\nabla^2 u = 0", html: "\\nabla^2 u = 0" },
                { cmd: "\\frac{\\partial^2 u}{\\partial t^2} = c^2\\nabla^2 u", html: "\\frac{\\partial^2 u}{\\partial t^2} = c^2\\nabla^2 u" },
                { cmd: "\\begin{cases} \\dot{x} = f(x,y) \\\\ \\dot{y} = g(x,y) \\end{cases}", html: "\\begin{cases} \\dot{x} = f(x,y) \\\\ \\dot{y} = g(x,y) \\end{cases}" }
            ],
            // ── ALGEBRA LINEARE ──
            "Algebra Lin.": [
                { cmd: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", html: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}" },
                { cmd: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}", html: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}" },
                { cmd: "\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}", html: "\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}" },
                { cmd: "\\det(A) = ad - bc", html: "\\det(A) = ad - bc" },
                { cmd: "\\operatorname{tr}(A)", html: "\\operatorname{tr}(A)" },
                { cmd: "A^{-1}", html: "A^{-1}" }, { cmd: "A^T", html: "A^T" }, { cmd: "A^\\dagger", html: "A^\\dagger" },
                { cmd: "Av = \\lambda v", html: "Av = \\lambda v" },
                { cmd: "\\det(A - \\lambda I) = 0", html: "\\det(A - \\lambda I) = 0" },
                { cmd: "\\ker(A)", html: "\\ker(A)" }, { cmd: "\\operatorname{rank}(A)", html: "\\operatorname{rank}(A)" },
                { cmd: "\\langle u, v \\rangle", html: "\\langle u, v \\rangle" },
                { cmd: "\\|u\\|", html: "\\|u\\|" },
                { cmd: "u \\cdot v = \\|u\\|\\|v\\|\\cos\\theta", html: "u \\cdot v = \\|u\\|\\|v\\|\\cos\\theta" },
                { cmd: "\\begin{pmatrix} a_{11} & \\cdots & a_{1n} \\\\ \\vdots & \\ddots & \\vdots \\\\ a_{m1} & \\cdots & a_{mn} \\end{pmatrix}", html: "\\begin{pmatrix} a_{11} & \\cdots & a_{1n} \\\\ \\vdots & \\ddots & \\vdots \\\\ a_{m1} & \\cdots & a_{mn} \\end{pmatrix}" }
            ],
            // ── ANALISI COMPLESSA ──
            "Analisi Compl.": [
                { cmd: "z = a + bi", html: "z = a + bi" },
                { cmd: "\\bar{z} = a - bi", html: "\\bar{z} = a - bi" },
                { cmd: "|z| = \\sqrt{a^2+b^2}", html: "|z| = \\sqrt{a^2+b^2}" },
                { cmd: "e^{i\\theta} = \\cos\\theta + i\\sin\\theta", html: "e^{i\\theta} = \\cos\\theta + i\\sin\\theta" },
                { cmd: "e^{i\\pi} + 1 = 0", html: "e^{i\\pi} + 1 = 0" },
                { cmd: "\\operatorname{Re}(z)", html: "\\operatorname{Re}(z)" }, { cmd: "\\operatorname{Im}(z)", html: "\\operatorname{Im}(z)" },
                { cmd: "\\frac{1}{2\\pi i} \\oint_\\gamma \\frac{f(z)}{z-a}\\,dz = f(a)", html: "\\frac{1}{2\\pi i} \\oint_\\gamma \\frac{f(z)}{z-a}\\,dz = f(a)" },
                { cmd: "\\text{Res}(f, a)", html: "\\text{Res}(f, a)" },
                { cmd: "\\sum_{n=-\\infty}^{\\infty} c_n z^n", html: "\\sum_{n=-\\infty}^{\\infty} c_n z^n" }
            ],
            // ── STRUTTURE ──
            "Strutture": [
                { cmd: "\\frac{a}{b}", html: "\\frac{a}{b}" }, { cmd: "\\dfrac{a}{b}", html: "\\dfrac{a}{b}" },
                { cmd: "\\sqrt{x}", html: "\\sqrt{x}" }, { cmd: "\\sqrt[n]{x}", html: "\\sqrt[n]{x}" },
                { cmd: "\\binom{n}{k}", html: "\\binom{n}{k}" },
                { cmd: "\\begin{cases} x & \\text{se } x \\geq 0 \\\\ -x & \\text{se } x < 0 \\end{cases}", html: "\\begin{cases} x & \\text{se } x \\geq 0 \\\\ -x & \\text{se } x < 0 \\end{cases}" },
                { cmd: "\\underbrace{a+b}_{\\text{etich.}}", html: "\\underbrace{a+b}_{\\text{etich.}}" },
                { cmd: "\\overbrace{a+b}^{\\text{etich.}}", html: "\\overbrace{a+b}^{\\text{etich.}}" },
                { cmd: "\\overline{AB}", html: "\\overline{AB}" }, { cmd: "\\underline{abc}", html: "\\underline{abc}" },
                { cmd: "\\widehat{abc}", html: "\\widehat{abc}" }, { cmd: "\\widetilde{abc}", html: "\\widetilde{abc}" },
                { cmd: "\\overrightarrow{AB}", html: "\\overrightarrow{AB}" }, { cmd: "\\boxed{x}", html: "\\boxed{x}" }
            ],
            // ── COMBINATORIA ──
            "Combinatoria": [
                { cmd: "n!", html: "n!" }, { cmd: "\\binom{n}{k}", html: "\\binom{n}{k}" },
                { cmd: "P(n,k) = \\frac{n!}{(n-k)!}", html: "P(n,k) = \\frac{n!}{(n-k)!}" },
                { cmd: "\\sum_{k=0}^{n} \\binom{n}{k} = 2^n", html: "\\sum_{k=0}^{n} \\binom{n}{k} = 2^n" },
                { cmd: "(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^k b^{n-k}", html: "(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^k b^{n-k}" },
                { cmd: "\\left\\lfloor x \\right\\rfloor", html: "\\left\\lfloor x \\right\\rfloor" },
                { cmd: "\\left\\lceil x \\right\\rceil", html: "\\left\\lceil x \\right\\rceil" },
                { cmd: "a \\equiv b \\pmod{n}", html: "a \\equiv b \\pmod{n}" },
                { cmd: "\\gcd(a,b)", html: "\\gcd(a,b)" },
                { cmd: "\\phi(n)", html: "\\phi(n)" }, { cmd: "\\mu(n)", html: "\\mu(n)" }
            ],
            // ── LOGICA ──
            "Logica": [
                { cmd: "\\forall", html: "\\forall" }, { cmd: "\\exists", html: "\\exists" },
                { cmd: "\\nexists", html: "\\nexists" }, { cmd: "\\neg", html: "\\neg" },
                { cmd: "\\land", html: "\\land" }, { cmd: "\\lor", html: "\\lor" },
                { cmd: "\\implies", html: "\\implies" }, { cmd: "\\iff", html: "\\iff" },
                { cmd: "\\therefore", html: "\\therefore" }, { cmd: "\\because", html: "\\because" },
                { cmd: "\\top", html: "\\top" }, { cmd: "\\bot", html: "\\bot" },
                { cmd: "A \\cup B", html: "A \\cup B" }, { cmd: "A \\cap B", html: "A \\cap B" },
                { cmd: "A \\setminus B", html: "A \\setminus B" }, { cmd: "\\emptyset", html: "\\emptyset" },
                { cmd: "\\mathcal{P}(A)", html: "\\mathcal{P}(A)" },
                { cmd: "A \\times B", html: "A \\times B" }, { cmd: "\\aleph_0", html: "\\aleph_0" }
            ],
            // ── RELAZIONI ──
            "Relazioni": [
                { cmd: "<", html: "<" }, { cmd: ">", html: ">" },
                { cmd: "\\le", html: "\\le" }, { cmd: "\\ge", html: "\\ge" },
                { cmd: "\\ll", html: "\\ll" }, { cmd: "\\gg", html: "\\gg" },
                { cmd: "\\ne", html: "\\ne" }, { cmd: "\\approx", html: "\\approx" },
                { cmd: "\\equiv", html: "\\equiv" }, { cmd: "\\sim", html: "\\sim" },
                { cmd: "\\simeq", html: "\\simeq" }, { cmd: "\\cong", html: "\\cong" },
                { cmd: "\\propto", html: "\\propto" }, { cmd: "\\perp", html: "\\perp" },
                { cmd: "\\parallel", html: "\\parallel" }, { cmd: "\\mid", html: "\\mid" },
                { cmd: "\\prec", html: "\\prec" }, { cmd: "\\succ", html: "\\succ" },
                { cmd: "\\preceq", html: "\\preceq" }, { cmd: "\\succeq", html: "\\succeq" },
                { cmd: "\\models", html: "\\models" }, { cmd: "\\vdash", html: "\\vdash" },
                { cmd: "\\subset", html: "\\subset" }, { cmd: "\\supset", html: "\\supset" },
                { cmd: "\\subseteq", html: "\\subseteq" }, { cmd: "\\in", html: "\\in" }, { cmd: "\\notin", html: "\\notin" }
            ],
            // ── FRECCE ──
            "Frecce": [
                { cmd: "\\rightarrow", html: "\\rightarrow" }, { cmd: "\\leftarrow", html: "\\leftarrow" },
                { cmd: "\\leftrightarrow", html: "\\leftrightarrow" },
                { cmd: "\\Rightarrow", html: "\\Rightarrow" }, { cmd: "\\Leftarrow", html: "\\Leftarrow" },
                { cmd: "\\Leftrightarrow", html: "\\Leftrightarrow" },
                { cmd: "\\mapsto", html: "\\mapsto" }, { cmd: "\\to", html: "\\to" },
                { cmd: "\\longrightarrow", html: "\\longrightarrow" },
                { cmd: "\\xrightarrow{f}", html: "\\xrightarrow{f}" },
                { cmd: "\\xrightarrow[a]{b}", html: "\\xrightarrow[a]{b}" },
                { cmd: "\\hookleftarrow", html: "\\hookleftarrow" }, { cmd: "\\hookrightarrow", html: "\\hookrightarrow" },
                { cmd: "\\twoheadrightarrow", html: "\\twoheadrightarrow" },
                { cmd: "\\nearrow", html: "\\nearrow" }, { cmd: "\\nwarrow", html: "\\nwarrow" },
                { cmd: "\\searrow", html: "\\searrow" }, { cmd: "\\swarrow", html: "\\swarrow" },
                { cmd: "\\uparrow", html: "\\uparrow" }, { cmd: "\\downarrow", html: "\\downarrow" },
                { cmd: "\\circlearrowleft", html: "\\circlearrowleft" }, { cmd: "\\circlearrowright", html: "\\circlearrowright" }
            ],
            // ── OPERATORI ──
            "Operatori": [
                { cmd: "\\pm", html: "\\pm" }, { cmd: "\\mp", html: "\\mp" },
                { cmd: "\\times", html: "\\times" }, { cmd: "\\div", html: "\\div" },
                { cmd: "\\cdot", html: "\\cdot" }, { cmd: "\\circ", html: "\\circ" },
                { cmd: "\\oplus", html: "\\oplus" }, { cmd: "\\otimes", html: "\\otimes" },
                { cmd: "\\ominus", html: "\\ominus" }, { cmd: "\\oslash", html: "\\oslash" },
                { cmd: "\\odot", html: "\\odot" }, { cmd: "\\wedge", html: "\\wedge" }, { cmd: "\\vee", html: "\\vee" },
                { cmd: "\\cap", html: "\\cap" }, { cmd: "\\cup", html: "\\cup" },
                { cmd: "\\star", html: "\\star" }, { cmd: "\\bullet", html: "\\bullet" },
                { cmd: "\\bigcup_{i=1}^n", html: "\\bigcup_{i=1}^n" },
                { cmd: "\\bigcap_{i=1}^n", html: "\\bigcap_{i=1}^n" },
                { cmd: "\\bigoplus_{i=1}^n", html: "\\bigoplus_{i=1}^n" }
            ],
            // ── PARENTESI ──
            "Parentesi": [
                { cmd: "\\left( \\right)", html: "\\left( \\right)" },
                { cmd: "\\left[ \\right]", html: "\\left[ \\right]" },
                { cmd: "\\left\\{ \\right\\}", html: "\\left\\{ \\right\\}" },
                { cmd: "\\left| \\right|", html: "\\left| \\right|" },
                { cmd: "\\left\\| \\right\\|", html: "\\left\\| \\right\\|" },
                { cmd: "\\langle \\rangle", html: "\\langle \\rangle" },
                { cmd: "\\lfloor \\rfloor", html: "\\lfloor \\rfloor" },
                { cmd: "\\lceil \\rceil", html: "\\lceil \\rceil" },
                { cmd: "\\big( \\big)", html: "\\big( \\big)" },
                { cmd: "\\Big( \\Big)", html: "\\Big( \\Big)" },
                { cmd: "\\bigg( \\bigg)", html: "\\bigg( \\bigg)" },
                { cmd: "\\Bigg( \\Bigg)", html: "\\Bigg( \\Bigg)" },
                { cmd: "\\left. \\frac{df}{dx} \\right|_{x=0}", html: "\\left. \\frac{df}{dx} \\right|_{x=0}" }
            ],
            // ── INSIEMI NUMERICI ──
            "Insiemi Num.": [
                { cmd: "\\mathbb{N}", html: "\\mathbb{N}" }, { cmd: "\\mathbb{Z}", html: "\\mathbb{Z}" },
                { cmd: "\\mathbb{Q}", html: "\\mathbb{Q}" }, { cmd: "\\mathbb{R}", html: "\\mathbb{R}" },
                { cmd: "\\mathbb{C}", html: "\\mathbb{C}" }, { cmd: "\\mathbb{H}", html: "\\mathbb{H}" },
                { cmd: "\\mathbb{R}^n", html: "\\mathbb{R}^n" },
                { cmd: "\\mathbb{R}^{m \\times n}", html: "\\mathbb{R}^{m \\times n}" },
                { cmd: "\\mathbb{Z}/n\\mathbb{Z}", html: "\\mathbb{Z}/n\\mathbb{Z}" },
                { cmd: "\\mathbb{F}_q", html: "\\mathbb{F}_q" },
                { cmd: "\\mathbb{P}", html: "\\mathbb{P}" }
            ],
            // ── STILI FONT ──
            "Font": [
                { cmd: "\\mathbf{v}", html: "\\mathbf{v}" }, { cmd: "\\mathit{x}", html: "\\mathit{x}" },
                { cmd: "\\mathrm{d}", html: "\\mathrm{d}" }, { cmd: "\\mathsf{A}", html: "\\mathsf{A}" },
                { cmd: "\\mathtt{x}", html: "\\mathtt{x}" }, { cmd: "\\mathbb{R}", html: "\\mathbb{R}" },
                { cmd: "\\mathcal{A}", html: "\\mathcal{A}" }, { cmd: "\\mathcal{L}", html: "\\mathcal{L}" },
                { cmd: "\\mathcal{F}", html: "\\mathcal{F}" }, { cmd: "\\mathcal{H}", html: "\\mathcal{H}" },
                { cmd: "\\mathfrak{g}", html: "\\mathfrak{g}" }, { cmd: "\\mathfrak{h}", html: "\\mathfrak{h}" },
                { cmd: "\\text{parola}", html: "\\text{parola}" },
                { cmd: "\\boldsymbol{\\alpha}", html: "\\boldsymbol{\\alpha}" }
            ],
            // ── DECORATORI ──
            "Decoratori": [
                { cmd: "\\hat{x}", html: "\\hat{x}" }, { cmd: "\\check{x}", html: "\\check{x}" },
                { cmd: "\\tilde{x}", html: "\\tilde{x}" }, { cmd: "\\acute{x}", html: "\\acute{x}" },
                { cmd: "\\grave{x}", html: "\\grave{x}" }, { cmd: "\\breve{x}", html: "\\breve{x}" },
                { cmd: "\\dot{x}", html: "\\dot{x}" }, { cmd: "\\ddot{x}", html: "\\ddot{x}" },
                { cmd: "\\dddot{x}", html: "\\dddot{x}" }, { cmd: "\\vec{x}", html: "\\vec{x}" },
                { cmd: "\\bar{x}", html: "\\bar{x}" }, { cmd: "\\widehat{abc}", html: "\\widehat{abc}" },
                { cmd: "\\widetilde{abc}", html: "\\widetilde{abc}" },
                { cmd: "\\overrightarrow{AB}", html: "\\overrightarrow{AB}" },
                { cmd: "\\overline{abc}", html: "\\overline{abc}" }, { cmd: "\\underline{abc}", html: "\\underline{abc}" },
                { cmd: "\\overleftrightarrow{ABC}", html: "\\overleftrightarrow{ABC}" },
                { cmd: "\\boxed{x}", html: "\\boxed{x}" }
            ],
            // ── SPAZIATURA ──
            "Spaziatura": [
                { cmd: "\\quad", html: "\\quad" }, { cmd: "\\qquad", html: "\\qquad" },
                { cmd: "\\,", html: "\\," }, { cmd: "\\;", html: "\\;" },
                { cmd: "\\:", html: "\\:" }, { cmd: "\\!", html: "\\!" },
                { cmd: "\\ldots", html: "\\ldots" }, { cmd: "\\cdots", html: "\\cdots" },
                { cmd: "\\vdots", html: "\\vdots" }, { cmd: "\\ddots", html: "\\ddots" },
                { cmd: "\\ast", html: "\\ast" }, { cmd: "\\dagger", html: "\\dagger" },
                { cmd: "\\ddagger", html: "\\ddagger" }, { cmd: "\\prime", html: "\\prime" },
                { cmd: "^{\\circ}", html: "^{\\circ}" }
            ]
        };

// Stato globale dell'applicazione (definito prima di editor.js e main.js per evitare TDZ)
var tabs = [];
var groups = [];
var trash = [];
var activeTabId = null;
if (typeof window !== 'undefined') {
    window.tabs = tabs;
    window.groups = groups;
    window.activeTabId = activeTabId;
}

        