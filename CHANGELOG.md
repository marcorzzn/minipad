# Changelog

Tutte le modifiche significative a questo progetto sono documentate in questo file.

## [v1.6.1.9] - 2026-12-30

Su Chrome ed Edge, anche su Android, una nota si può collegare a un file `.md`: il pulsante Salva o Ctrl+S scrivono nel file, il salvataggio automatico no. Su Android la scelta del file non ha filtri di tipo, perché Android spesso assegna ai `.md` un tipo generico.

Con minipad installata i file `.md` si ricevono anche da fuori. Su computer "Apri con" apre il file collegato alla sua nota, così le modifiche tornano nel file. Su Android "Condividi" manda il file a minipad, che ne crea una copia come nuova nota, senza collegamento al file originale. Un file che non contiene testo viene rifiutato con un avviso.

*English.* On Chrome and Edge, including Android, a note can be linked to an `.md` file: the Save button or Ctrl+S writes to the file, automatic saving does not. On Android the file chooser has no type filter, because Android often gives `.md` files a generic type.

With minipad installed, `.md` files also arrive from outside. On a computer "Open with" opens the file linked to its note, so changes go back to the file. On Android "Share" sends the file to minipad, which creates a copy as a new note, not linked to the original file. A file that contains no text is refused with a warning.

## [v1.6.1.8] - 2026-12-30

Su telefono e nelle finestre strette alcuni pulsanti restavano fuori dalla barra. Ora in fondo compare il pulsante "»", che apre un menu con i comandi rimasti fuori. Quando la barra entra tutta, il pulsante sparisce.

Il conteggio dei risultati della ricerca si aggiorna mentre si modifica la nota. Nel tema scuro la mappa mentale si legge meglio, al centro e nel primo ramo.

*English.* On phones and in narrow windows some buttons did not fit in the toolbar. A "»" button now appears at the end and opens a menu with the commands left out. When the whole toolbar fits, the button disappears.

The number of search results is updated while you edit the note. In the dark theme the mind map is easier to read, at the centre and in the first branch.

## [v1.6.1.7] - 2026-12-30

Il pulsante "Mappa della nota" disegna i titoli della nota, formule comprese, in tre forme. Si può limitare il numero di livelli o aggiungere gli elenchi. Un clic su un punto porta lì nella nota; il disegno si può scaricare in SVG o inserire nella nota. La mappa mostra al massimo 120 punti.

Su Chrome ed Edge per computer una nota si può collegare a un file `.md` dal menu File. Ctrl+S riscrive quel file, il salvataggio automatico no. Se il file è stato modificato da un altro programma, minipad chiede prima di sostituirlo.

Nella ricerca, "Sostituisci" cambia un solo risultato alla volta. Una nota fissata non ha più la × e si elimina solo dal suo menu.

Sugli schermi touch ogni nota ha un pulsante che apre il menu, e dal menu File si può attivare una barra con i segni più usati. Compare solo mentre si scrive.

*English.* The "Note map" button draws the headings of the note, formulas included, in three shapes. You can limit the number of levels or add the lists. Click an item to go to it in the note; the drawing can be downloaded as SVG or inserted into the note. The map shows up to 120 items.

On Chrome and Edge for desktop, a note can be linked to an `.md` file from the File menu. Ctrl+S rewrites that file, automatic saving does not. If another program has changed the file, minipad asks before replacing it.

In search, "Replace" changes one result at a time. A pinned note no longer has the × and can only be deleted from its menu.

On touch screens each note has a button that opens its menu, and a bar with the most used symbols can be turned on from the File menu. It appears only while writing.

## [v1.6.1.6] - 2026-12-29

La ricerca (Ctrl+F) evidenzia i risultati e li raggiunge uno per uno: Invio va al successivo, Maiusc+Invio al precedente, e accanto si legge la posizione, per esempio `2 / 5`. Prima li contava soltanto. Se c'è una parola selezionata, la ricerca parte da quella.

Con un clic destro su una nota la si può fissare in alto o duplicare. Una nota fissata, quando la si libera, torna nel suo gruppo.

Dal menu della nota "Sposta in" ora mostra il gruppo attuale, quindi si può anche scegliere di toglierla dal gruppo. La prima nota di ogni gruppo è allineata alle altre.

*English.* Search (Ctrl+F) highlights the results and moves through them one by one: Enter goes to the next, Shift+Enter to the previous, and the position is shown alongside, for example `2 / 5`. Before, it only counted them. If a word is selected, the search starts from it.

Right-click a note to pin it to the top or duplicate it. When a pinned note is unpinned, it goes back to its group.

In the note menu, "Move to" now shows the current group, so a note can also be taken out of it. The first note in each group is aligned with the others.

## [v1.6.1.5] - 2026-12-29

Le caselle `- [ ]` si spuntano con un clic nell'anteprima, e il testo della nota si aggiorna. Nelle pagine stampate ed esportate restano ferme.

Premendo Invio, le caselle numerate e quelle con la `[X]` maiuscola non si perdono più e gli elenchi dentro una citazione continuano. Una voce annidata vuota torna al livello sopra invece di chiudere tutto l'elenco. Dentro una formula `$$`, una riga che comincia con un meno non aggiunge più un trattino alla riga dopo.

*English.* `- [ ]` checkboxes can be ticked with a click in the preview, and the text of the note is updated. They stay fixed in printed and exported pages.

When you press Enter, numbered checkboxes and those with a capital `[X]` are no longer lost, and lists inside a quote continue. An empty nested item goes back up one level instead of ending the whole list. Inside a `$$` formula, a line starting with a minus no longer adds a dash to the next one.

## [v1.6.1.4] - 2026-12-29

DOMPurify, che pulisce l'HTML delle note, passa dalla 3.0.6 alla 3.5.2: la versione precedente aveva difetti di sicurezza noti. Il contenuto delle note di prova è rimasto identico.

Mermaid passa dalla 10.9.8 alla 12.4.1. I diagrammi mantengono i colori; i riquadri sono un po' più larghi. Il file da scaricare la prima volta cresce di circa 0,7 MB. Per vedere i diagrammi servono ora almeno Chrome o Edge 98, Firefox 94 o Safari 16.4; nei browser più vecchi resta visibile il loro codice. La 13.0.0 è stata provata e scartata, perché nei diagrammi delle classi il testo usciva dai riquadri.

Il README è stato riscritto in italiano e in inglese, con le versioni di tutte le librerie.

*English.* DOMPurify, which sanitises the HTML in notes, moves from 3.0.6 to 3.5.2: the previous version had known security flaws. The content of the test notes is unchanged.

Mermaid moves from 10.9.8 to 12.4.1. Diagrams keep their colours; boxes are slightly wider. The first download grows by about 0.7 MB. Showing diagrams now needs at least Chrome or Edge 98, Firefox 94 or Safari 16.4; older browsers show their code instead. Version 13.0.0 was tried and rejected, because text overflowed its boxes in class diagrams.

The README has been rewritten in Italian and English, with the version of every library.

## [v1.6.1.3] - 2026-12-29

### Formule e diagrammi

- **Copiare le formule**: nel testo copiato dall'anteprima, o da una pagina HTML esportata, le formule diventano LaTeX (`$x^2$`).
- **Lettori di schermo**: le formule dell'anteprima contengono anche la versione MathML. Il filtro di sicurezza delle note non cambia.
- **Corretti**:
  - In stampa i diagrammi Mermaid usavano regole di sicurezza meno strette che nel resto di minipad.
  - In stampa e nel PDF i diagrammi piccoli venivano ingranditi a tutta pagina.

## [v1.6.1.2] - 2026-12-29

### Editor, indice e titoli

- **Corretti**:
  - `Ctrl+U` non sottolineava.
  - "Sostituisci tutto" cambiava `$$` in `$` e poteva rovinare i dati delle foto incorporate.
  - I link creati da "Genera indice" non portavano ai titoli. Ora funzionano in minipad, nell'HTML esportato e nella pagina di stampa, anche con accenti e titoli uguali.
  - L'indice contava come titoli le righe con `#` dentro il codice.
  - In stampa e nel PDF compariva "minipad" al posto del titolo della nota.
- **Note create dalle chat**: prendono il nome della domanda, senza "Turno 1".

## [v1.6.1.1] - 2026-12-29

### Esportazione .tex e .txt

- **Corretti**:
  - Le formule che iniziano con un numero (`$2^n$`, `$0 < x$`) venivano prese per prezzi.
  - Tra due formule con `<` e `>` poteva sparire un pezzo di testo.
  - `.tex`: `_`, `&` e `%` erano protetti due volte o, nelle tabelle, per niente.
  - `.tex`: le liste si spezzavano con più righe, formule o codice in una voce; quelle miste perdevano i livelli.
  - `.tex`: il titolo di una nota con `_` nel nome era sbagliato.
  - I link con parentesi nell'indirizzo venivano troncati.
  - `.txt`: i salti pagina scritti nel codice venivano sostituiti e i rientri delle liste andavano persi.
- **Immagini**: diventano `[Immagine: descrizione]`, con l'indirizzo se sono sul web. Le foto non sono incluse nel file.

## [v1.6.1] - 2026-12-29

### Interfaccia

- Menù, barre e finestre hanno un solo stile, senza emoji, e seguono tutti i temi (anche seppia e hacker).
- **Corretti**:
  - In "Indicizza conversazione AI" una parte del testo finiva sotto il riquadro.
  - Il pannello con l'indice della chat era staccato dalla barra.
  - Sul telefono i pulsanti della finestra di stampa erano tagliati.
  - Con il sistema in modalità scura e minipad chiaro, la barra e i diagrammi restavano scuri.

### Italiano e inglese

- Tutta l'interfaccia segue la lingua scelta: barra, menù, finestre, avvisi, categorie delle formule, modelli di diagramma, stampa e date. Il testo delle note non viene mai tradotto.
- Nomi più chiari in italiano, senza parole inglesi mescolate; corretti singolari e plurali ("1 turno", "1 sostituzione effettuata").

## [v1.6.0] - 2026-12-29

### Le note non si perdono

- **Corretti**:
  - Se l'archivio non si leggeva all'avvio, minipad creava una nota nuova e sovrascriveva tutte le altre. Ora le note non vengono toccate e compare un avviso.
  - `Ctrl+Z` dopo aver cambiato nota riportava il testo della nota precedente. Ora ogni nota ha la sua cronologia.
  - Con due finestre aperte, l'ultima che salvava cancellava le modifiche dell'altra. Ora si uniscono; se la stessa nota è cambiata in entrambe, restano tutte e due le versioni.
  - Chiudendo subito dopo una modifica, il salvataggio poteva non partire.
  - "Salvato" compariva anche quando il salvataggio era fallito.
  - Le note di un gruppo inesistente non si vedevano nella barra laterale.
  - `Ctrl+S` non salvava.
  - Aprire una nota ne cambiava la data e il titolo.
  - Scrivendo senza pause il salvataggio veniva sempre rimandato. Ora parte almeno ogni 3 secondi.
- **Copia d'emergenza**: se l'archivio del browser è guasto o bloccato, le modifiche vanno in una copia locale, ripresa all'avvio successivo.
- **Cestino**: conserva le ultime 20 note eliminate.
- **Versioni precedenti** (menu File): fino a 30 per nota, create alla prima modifica, ogni 10 minuti di scrittura e prima di cancellare molto testo. Valgono anche per "Svuota Editor".
- **Backup**: contiene anche i gruppi e il cestino. Dopo 7 giorni di modifiche senza backup compare un promemoria nella barra in basso. I backup vecchi si ripristinano ancora.

### Note molto grandi

- L'anteprima ridisegna solo la parte cambiata: con 400 KB di testo e formule l'aggiornamento è passato da circa 24 secondi a circa 0,1.
- Nell'editor le foto incorporate appaiono come un'etichetta ("foto 1,2 MB"). Il testo della nota non cambia.

### Rete instabile

- Con una rete che non risponde, la pagina si apre dalla copia salvata dopo 3 secondi.
- Un aggiornamento interrotto non sostituisce più la versione completa già scaricata.
- Dopo un aggiornamento la pagina e il suo codice cambiano insieme, senza dover ricaricare due volte.
- I font delle formule sono disponibili anche offline.

### Interfaccia

- Barra riordinata: `File` a sinistra, font e dimensione dopo il sottolineato.
- Lo stile si chiama "classico" ed è un'unione di Mac Classic e Windows 32 Classic.
- Corretta la scelta di font e dimensione.

### Limiti

- Le note restano solo nel browser in cui sono state scritte: non c'è sincronizzazione tra dispositivi.
- Le versioni precedenti non sono nel file di backup.

### Test

- 129 test. Per installare le dipendenze serve `npm install --legacy-peer-deps`.

## [v1.5.9] - 2026-11-12

### Matematica e incolla: stesso risultato da qualsiasi fonte

- **Due livelli di normalizzazione** (`js/smart-paste.js`): `normalizePasted` ripara in modo deciso il testo che *entra* in MiniPad (Ctrl+V, modale chat), `normalizeForRender` è conservativa e viene usata da anteprima ed export. L'anteprima non riscrive più il Markdown dell'utente.
- **Corretti**:
  - `\*testo\*` e `\#` scritti apposta venivano de-escapati in anteprima (diventavano corsivo/titolo).
  - `\[1\]` e `\[a, b\]` venivano trasformati in formule display. Ora `\[…\]` è matematica solo se contiene matematica o occupa righe proprie.
  - `Costa $5 e poi $10` perdeva uno spazio. Le valute seguono le regole Pandoc e non toccano più formule come `$5x + 3$`.
  - Fence annidati (```` ```` ```` che contiene ```` ``` ````) lasciavano segnaposto `\u0000B0\u0000` nel testo e negli export.
  - `$\{1, 2\}$` perdeva il backslash iniziale; `\text{my\_var}` veniva rotto; `\\` nelle matrici non viene più toccato.
  - `\pagebreak` dentro un blocco di codice LaTeX diventava un salto pagina.
  - `$$` su più righe subito dopo un paragrafo non veniva renderizzato.
- **Codice sempre intatto**: parser dei blocchi fenced conforme a CommonMark (``` e ~~~, 4+ backtick, blocchi indentati nelle liste, fence non chiusi), condiviso da anteprima, `.tex` e `.txt`.
- **Incolla da HTML**: rimossi pulsanti "Copia codice", icone e intestazioni dei blocchi di codice di ChatGPT/Claude; wrapper `{\displaystyle …}` di Wikipedia rimosso; se gli appunti contengono anche il Markdown sorgente (pulsante "Copia" degli LLM) viene usato quello; l'HTML degli editor di codice (VS Code) viene incollato come testo.

### Indice delle chat AI

- **Ruoli letti dalla pagina**: copiando una chat con Ctrl+A / Ctrl+C, domande e risposte vengono riconosciute dall'HTML di ChatGPT, Claude, Gemini e DeepSeek (ragionamenti, barre laterali e pulsanti esclusi). Incollando direttamente nell'editor compare l'avviso "Conversazione rilevata" con il pulsante **Indicizza**.
- **Etichette testuali più affidabili**: "Hai detto:" / "ChatGPT ha detto:", "You said:", "User:", "**Assistant:**", "Domanda:"/"Risposta:", "Q:"/"A:" con priorità per livello di affidabilità. Niente più falsi positivi su frasi come "A volte…", "Tu sei…", "Claude Monet…"; etichette dentro i blocchi di codice ignorate.
- **Formato indicizzato**: un titolo `## 💬 Turno N — domanda` per turno, domanda citata, titoli della risposta abbassati sotto il turno (anche nel PDF e nell'HTML esportato).
- **Pannello**: righe esatte (l'indice è ricostruito dal testo reale), ricerca nel testo dei turni con evidenziazione e salto alla riga trovata, turno attivo evidenziato durante lo scorrimento, turno precedente/successivo (▲▼ o Alt+↑/↓), aggiornamento automatico mentre si scrive, sottotitolo con la prima sezione della risposta, pulsante "Formatta la nota corrente". Le note indicizzate con la v1.5.8 vengono ancora riconosciute.
- La modale usa la stessa conversione dell'editor e mostra subito quanti turni ha riconosciuto.

### Export

- `.tex`: i blocchi di codice venivano appiattiti su una riga (`\begin{verbatim} x = 1 y = 2 …`) e i tag HTML venivano cancellati anche dentro il codice. Corretto.
- `.tex`: gli escape Markdown (`\[`, `\*`, `\_`…) diventano caratteri letterali invece di comandi LaTeX.
- Export HTML/PDF: CSS di KaTeX allineato alla versione usata dall'app (0.19.1 invece di 0.16.9).

### Affidabilità

- **Versioni CDN fissate con SRI** (`integrity` + `crossorigin`). Prima `marked` senza versione veniva risolto da jsDelivr alla v15.0.12 solo perché dalla v16 quel file non esiste più. Le versioni fissate sono identiche byte per byte a quelle servite finora.
- **Test automatici**: `npm install && npm test` (Node + jsdom, con le stesse librerie della pagina). 41 test su pipeline matematica, incolla, indicizzazione chat ed export LaTeX.

## [v1.5.8.1] - 2026-11-07

### Fix Critico: Risoluzione Over-Escaping a Cascata, Protezione Codice Bash/Python, Sanificazione Delimitatori LaTeX e Icone SVG

#### 1. Disabilitazione dell'Escaping Distruttivo di Turndown & Supporto GFM (`js/smart-paste.js`, `index.html`, `sw.js`)
- **Override di `turndown.escape`**:
  - Disabilitato il metodo predefinito di Turndown che anteponeva backslash a tutti i caratteri di sintassi Markdown (`#`, `*`, `-`, `[`, `]`, `` ` ``, `_`, `.`). I testi incollati mantengono ora intatta la formattazione originale.
- **Supporto tabelle, task list e barrato con `turndown-plugin-gfm`**:
  - Aggiunto lo script ufficiale `turndown-plugin-gfm.js` da CDN e integrato nel Service Worker per il funzionamento offline PWA. Le tabelle HTML incollate vengono convertite nativamente in tabelle Markdown con separatori di colonna conformi a GFM.

#### 2. De-Escaping Automatico & Sanificazione Markdown (`js/smart-paste.js`, `js/chat-indexer.js`)
- **Modulo `cleanOverEscapedMarkdown`**:
  - Ripara e de-escapa istantaneamente documenti o selezioni che contengono caratteri Markdown precedentemente corrotti o copiati da viewer con backslash: `\#` $\to$ `#`, `\*\*` $\to$ `**`, `\-` $\to$ `-`, `\`\`\`` $\to$ ```` `, `\>` $\to$ `>`, `\[ \]` $\to$ `[ ]`, `\[x\]` $\to$ `[x]`, `\[link\](url)` $\to$ `[link](url)`.
  - Rimozione automatica dell'header `text\n` spurio posizionato da ChatGPT in cima ai blocchi di codice copiati.

#### 3. Isolamento Prioritario dei Blocchi di Codice & Protezione Variabili Bash/Python (`js/smart-paste.js`, `js/preview.js`, `js/export.js`)
- **Protezione assoluta per sintassi con dollari (`$HOME`, `$(( $A * $B ))`, `$var`)**:
  - I blocchi di codice fenced (sia ` ``` ` che `~~~`) e il codice inline (a backtick singoli e multipli) vengono isolati ed estratti come primo step assoluto prima di qualsiasi scansione matematica.
  - La sintassi bash `$(( $PREZZO * $QUANTITA ))`, le f-string Python e gli array JSON con valori contenenti `$` rimangono inviolati e non vengono mai convertiti in formule KaTeX né spezzati in `\((`.

#### 4. Prevenzione Falsi Positivi Matematici su Delimitatori `\[...\]` e KaTeX (`js/smart-paste.js`)
- **Filtro selettivo per display math**:
  - La conversione di `\[ ... \]` esclude tassativamente i link Markdown seguiti da parentesi tonde `[testo](url)` e i checkbox delle task list `[ ]` o `[x]`.
  - Rimozione completa dei blocchi matematici vuoti o malformati (`$$ $$`), scongiurando i messaggi d'errore `ParseError` evidenziati in rosso nel preview e nei PDF.

#### 5. Dimensionamento Rigoroso Icone SVG Modale e Cassetto (`css/chat-indexer.css`, `css/mac-classic.css`)
- **Risoluzione icone giganti**:
  - Aggiunte regole CSS vincolanti per tutte le icone SVG in `.mp-modal-chat-indexer` e `.mp-chat-index-panel`: larghezza e altezza forzate a `14px` (pulsanti e chiusura) e `16px` (titoli), eliminando il gigantismo visivo dell'icona `#i-refresh` e del pulsante di chiusura.
  - Sizing globale di sicurezza per `.mp-i` e `svg.mp-i` in tutto il foglio di stile Classic Mac.

#### 6. Ottimizzazione Esportazione LaTeX (.tex) (`js/export.js`)
- **Aggregazione elenchi contigui**:
  - Raggruppamento intelligente di elementi di elenco (sia densi che loose con righe vuote) all'interno di un unico ambiente `\begin{itemize}` o `\begin{enumerate}`, eliminando la frammentazione in ambienti separati per ogni elemento.
  - Sanificazione automatica dei caratteri emoji nel corpo del documento LaTeX per garantire la compilazione immediata e senza warning con qualsiasi motore standard `pdflatex`.

## [v1.5.8] - 2026-11-07

### Nuova Funzionalità "Indicizza Chat" & Risoluzione Totale Pipeline Matematica (LLM, Wikipedia HTML & Formati Export)

#### 1. Nuova Funzionalità: Indicizzazione Intelligente Chat AI (Stile DeepSeek) (`js/chat-indexer.js`, `css/chat-indexer.css`, `index.html`)
- **Pulsante dedicato e modale di importazione**:
  - Aggiunto il pulsante con icona SVG pixel-crisp `#i-chat-index` nella toolbar principale e nel menu "File ▾".
  - Modale interattivo per incollare l'intera conversazione (ChatGPT, Claude, Gemini, DeepSeek, Wikipedia, ecc.) con opzioni di formattazione turni e destinazione (Sostituisci, Accoda, Nuova nota).
- **Riconoscimento intelligente dei turni di dialogo**:
  - Parser euristico per identificare messaggi utente (`**User:**`, `**Tu:**`, `### Utente`, `Prompt:`, `Domanda:`, `Q`) e risposte assistente (`**Assistant:**`, `**ChatGPT:**`, `**Claude:**`, `**DeepSeek:**`, `**Gemini:**`, `Risposta:`, `A`).
  - Formattazione tipografica pulita ed elegante (`> 💬 **Utente (Turno N):** ...`).
  - Fallback automatico su documenti continuativi o privi di turni: estrazione dell'indice da tutti i titoli Markdown (`#`, `##`, `###`, ecc.).
- **Pannello laterale di navigazione ad albero (DeepSeek Style)**:
  - Cassetto laterale a scomparsa ancorato a destra con albero gerarchico navigabile: ogni turno di dialogo mostra la domanda utente (primi 75 caratteri) e la gerarchia dei titoli delle risposte AI.
  - **Salto sincronizzato a doppio canale**: un clic su qualsiasi nodo fa scorrere istantaneamente CodeMirror/EasyMDE con animazione flash della riga attiva E sincronizza lo scroll dell'anteprima live (`preview-content`).
  - Pulsante "Aggiorna Indice" per ricalcolare l'albero in tempo reale e pulsante "Copia Indice Markdown" per chi desidera inserire la TOC direttamente nel documento.

#### 2. Risoluzione Globale della Pipeline Matematica & Smart Paste (`js/smart-paste.js`, `js/preview.js`, `js/export.js`, `js/editor.js`)
- **Estrazione Universale da HTML Matematico (Wikipedia, KaTeX, MathML)**:
  - Estrazione automatica del codice sorgente LaTeX da tag `<annotation encoding="application/x-tex">`, attributi `alttext` / `alt` su tag `<math>` e `<img>`, e blocchi `<span class="katex">` / `<span class="mwe-math-element">`.
  - Gestione sia di HTML incollato negli appunti sia di frammenti HTML grezzi incollati o presenti nel testo Markdown.
- **Normalizzazione Totale dei Delimitatori e Pulizia Backslash**:
  - Risolto il bug di sostituzione JavaScript in cui `\n$$` veniva corrotto in un dollaro singolo `\n$`, eliminando il fenomeno per cui il testo successivo alla formula veniva inglobato da KaTeX.
  - Eliminazione di righe composte esclusivamente da barre inverse orfane (`\`, `\\`, `\\\`).
  - Normalizzazione dei comandi LaTeX con doppio backslash (`\\hat`, `\\omega`, `\\frac`, `\\int`, `\\quad`, `\\,`, ecc.) in singoli comandi LaTeX (`\hat`, `\omega`, ecc.), eliminando le interruzioni di riga spurie che spezzavano le formule.
  - De-escaping di `\_`, `\*`, `\^`, `\~` dentro qualsiasi formula matematica.
- **Coerenza Assoluta della Pipeline di Esportazione**:
  - La funzione centralizzata `normalizeAllMath` viene ora applicata preventivamente a tutti i formati: `.md`, `.html`, `.tex`, `.txt`, `.pdf` e alla stampa.
  - Nessun backslash orfano né HTML matematico residuo nelle esportazioni LaTeX, né formule corrotte nei file TXT.
- **Risoluzione Troncamento Titolo del Documento**:
  - Incrementato il limite di denominazione schede e file da 30 a 120 caratteri, impedendo il troncamento di titoli lunghi in `.tex`, `.pdf`, `.html` e nei nomi file.

### Fix Critico Smart Paste da ChatGPT & Layout Unificato Esportazione PDF Diretto

#### 1. Risoluzione Critica Bug Smart Paste da ChatGPT e LLM (`js/smart-paste.js`, `js/preview.js`, `js/export.js`, `js/editor.js`)
- **Supporto Delimitatori con Doppio Backslash (`\\[...\\]` e `\\(...)`)**:
  - Quando il testo viene copiato da ChatGPT (tramite pulsante "Copia" o selezione testo), i delimitatori delle formule matematiche contengono due barre inverse (`\\[` e `\\]`, `\\(` e `\\)`).
  - La vecchia espressione regolare catturava solo il singolo backslash, lasciando una barra orfana `\` isolata su una riga e un `\` terminale subito prima dei dollari di chiusura (`\ $$`).
  - Questo induceva in errore il parser KaTeX (`ParseError: Can't use function '$' in math mode`), provocando il rendering come testo grezzo in rosso o la mancata compilazione di tutte le formule del documento.
  - La nuova logica in `normalizeLLMMath` gestisce sia `\[...\]` che `\\[...\\]`, `\(...\)` e `\\(...)`, ripulendo automaticamente eventuali barre inverse terminali orfane prima di `$$`.
- **Pulizia dei caratteri Markdown escapati all'interno delle formule**:
  - Risolto il problema per cui `\_` e `\*` generati dall'esportatore markdown degli LLM (es. `n\_{\mathrm{inc}}` e `q^\*`) entravano in conflitto con la sintassi KaTeX. Vengono ora de-escapati correttamente in `n_{\mathrm{inc}}` e `q^*`.
- **Rete di sicurezza multi-livello**:
  - Applicata la normalizzazione automatica anche all'apertura/importazione di file Markdown esterni (`importFile`), all'esportazione verso TeX/TXT (`extractProtected`) e come fallback in anteprima (`renderToHTML`).

#### 2. Layout Unificato e Selettore di Modalità per l'Esportazione PDF Diretto (`index.html`, `js/export.js`, `css/mac-classic.css`)
- **Tab di Selezione Modalità nel Modale**:
  - Aggiunti i tab a segmento `📄 Esporta PDF` e `🖨️ Stampa` nell'intestazione del modale in puro stile Mac Classic.
  - L'apertura da menu "File ▾ → 📄 Esporta PDF Diretto" imposta automaticamente la modalità PDF con titolo dedicato, evidenziazione del pulsante principale "Scarica PDF Diretto" e messaggio contestuale.
  - L'apertura da menu "File ▾ → 🖨️ Stampa / Opzioni PDF…" imposta la modalità Stampa con pulsante primario "Stampa / Salva PDF".
- **Fedeltà Totale dell'Esportazione PDF rispetto all'Anteprima A4**:
  - Il motore `exportPDF` tramite `html2pdf` ora applica l'intero set di opzioni tipografiche scelte dall'utente: margini (Stretti, Normali, Ampi, Minimi), font family (Moderno Sans, Classico Serif, Tecnico Mono), scala font, interlinea, stile impaginazione (Pulito, Accademico B&W, Formale), intestazione con titolo, piè di pagina con data/ora e regole anti-spezzamento dei blocchi.

### Anteprima Live del Foglio A4 nel Modale di Stampa & PDF

#### 1. Anteprima di Stampa Interattiva in Tempo Reale (`index.html`, `js/export.js`, `css/mac-classic.css`)
- **Layout a 2 colonne in stile Desktop Publishing**: il modale di stampa integra ora un pannello a doppia colonna con visualizzazione affiancata del foglio e delle impostazioni.
- **Foglio A4 Virtuale Reattivo (`#print-sheet-preview`)**:
  - Il documento viene renderizzato in tempo reale su un foglio A4 con ombreggiatura e proporzioni fedeli alla stampa.
  - **Aggiornamento istantaneo al cambio opzioni**: qualsiasi modifica a margini (*Stretti*, *Normali*, *Ampi*, *Minimi*), orientamento (*Verticale* / *Orizzontale*), famiglia caratteri (*Sans*, *Serif*, *Monospace*), dimensione font, interlinea o stile impaginazione si riflette immediatamente sul foglio di anteprima senza dover ricaricare o aprire la stampa del browser.
  - **Riconoscimento grafico del salto capitolo**: l'opzione "Inizia ogni capitolo (H1) su nuova pagina" disegna un divisore visivo dedicato sui titoli di sezione.
  - **Badge informativo A4**: indicatore in tempo reale delle dimensioni del foglio e della larghezza dei margini selezionati.
  - **Rendering diagrammi e formule nell'anteprima**: KaTeX e Mermaid vengono elaborati fedelmente all'interno del foglio virtuale.

## [v1.5.7] - 2026-11-06

### Suite Avanzata Impaginazione & Stampa PDF & Modale Diagrammi Mermaid

#### 1. Sistema di Impaginazione Avanzata e Personalizzazione Stampa / PDF (`js/export.js`, `index.html`, `css/mac-classic.css`, `js/preview.js`)
- **Modale Impostazioni Stampa & PDF Potenziato**:
  - **Margini calibrati**: scelta tra Stretti (10 mm), Normali (15 mm), Ampi (25 mm) e Minimi (6 mm).
  - **Famiglia Caratteri di Stampa**: opzione per comporre il documento con Moderno Sans-serif (Segoe UI/Roboto), Classico con Grazie / Serif (Georgia/Cambria) o Tecnico Monospazio (Consolas/SF Mono).
  - **Dimensione Carattere e Interlinea**: selezione precisa della scala (Compatto 10.5 pt, Standard 12 pt, Grande 13.5 pt) e spaziatura interlinea (Compatta 1.4, Standard 1.6, Ampia 1.85).
  - **Stili di Impaginazione**: tre stili dedicati (*Pulito con accenti*, *Accademico B&W* privo di sfondi colorati per stampa laser, *Editoriale Formale*).
  - **Regole Anti-spezzamento Intelligenti**: prevenzione attiva del troncamento a metà pagina di elementi delle liste (`li`), tabelle (`tr`), blocchi codice (`pre`), citazioni (`blockquote`), diagrammi Mermaid (`.mermaid`) e formule KaTeX (`.katex-display`), oltre a protezione titoli orfani a fondo pagina (`break-after: avoid !important; break-inside: avoid !important;`).
  - **Intestazione e Piè di Pagina Dinamici**: opzione per stampare titolo documento in alto e timestamp di generazione in basso.
  - **Salto Capitolo su H1**: possibilità di forzare ogni titolo principale H1 all'inizio di una nuova pagina A4.
- **Supporto Universale Salto Pagina**:
  - Riconoscimento immediato delle sintassi `\pagebreak`, `<!-- pagebreak -->`, `---pagebreak---` e `<div class="page-break"></div>`.
  - **Visualizzatore A4 nell'anteprima live**: divisore tratteggiato elegante con indicatore visivo `✂ Salto Pagina (A4)` in anteprima per sapere esattamente dove finirà ogni pagina prima di stampare.
  - Conversione automatica in `\clearpage` nell'esportazione LaTeX e separatore pulito nei file TXT.
- **Doppia modalità di esportazione PDF**:
  - *Stampa / Salva PDF Vettoriale*: output a massima risoluzione tipografica tramite motore di stampa nativo.
  - *Scarica PDF Diretto*: generazione istantanea del file `.pdf` scaricabile con i margini e l'orientamento configurati.

#### 2. Integrazione Modale Centrale Diagrammi Mermaid (`js/diagram-builder.js`, `css/diagram-modal.css`, `js/editor.js`, `index.html`)
- **Finestra modale interattiva**: apertura centrale con categorie grafiche (Flowchart, Sequence, Class, State, Pie, Mindmap, Git Graph).
- **Template preconfigurati**: selezione visuale con icone e schemi di partenza pronti per ogni tipologia di diagramma.
- **Editor codice con Anteprima Live**: debouncing a 250ms con rendering KaTeX/Mermaid dinamico e rilevamento automatico del tema scuro.
- **Inserimento Diretto al Cursore**: pulsante "Inserisci nell'editor" che inserisce il blocco ` ```mermaid ... ``` ` direttamente alla posizione del cursore in EasyMDE/CodeMirror senza perdere il focus.

## [v1.5.6.1] - 2026-11-06

### Pulizia Icone, Spaziatore Toolbar a Schermo Intero & Design Schede/Gruppi

#### 1. Riconfigurazione Pulsanti Toolbar Superiore (`index.html`, `css/mac-classic.css`)
- **Nuova icona per Schede e Gruppi di Schede**: sostituita la classica icona ad hamburger (`#i-menu`) con un pittogramma dedicato a finestra con divisore e schede (`#i-tabs-sidebar`) che comunica in modo univoco l'accesso alle schede delle note e ai gruppi.
- **Riconfigurazione Menu File**: rimossa l'icona del foglio/documento a sinistra del testo "File", rendendo il pulsante più pulito e minimale.
- **Spostamento Pulsante Salva rapido (`#save-btn`)**: spostata l'icona del floppy disc salvataggio direttamente a destra del menu `File ▾`, rimuovendo la duplicazione a fine barra.
- **Distanziatore flessibile (`.mp-toolbar-spacer`)**: introdotto un elemento flex-grow tra i comandi di editing/diagramma e i controlli di vista/meta, garantendo che la barra occupi l'intera larghezza disponibile senza lasciare ampi vuoti morti sul margine destro sui display widescreen.

#### 2. Rimozione Emoji dalle Categorie Matematiche (`js/ui.js`)
- **Titoli dei gruppi puliti e professionali**: rimossi tutti gli emoji decorativi dai titoli degli `optgroup` nel selettore a discesa delle formule KaTeX (`mathGroups`), mantenendo etichette testuali essenziali e coerenti con lo stile editoriale (es. `Alfabeto Greco`, `Analisi & Calcolo`, `Algebra & Geometria`, `Fisica & Scienze`, `Logica & Insiemi`, `Simboli & Notazione`).

## [v1.5.6] - 2026-11-06

### Ottimizzazione Spaziature Toolbar & Riprogettazione Pannello Formule Matematiche

#### 1. Margini e Spaziature Toolbar Senza Barre di Scorrimento (`css/mac-classic.css`, `index.html`)
- **Altezza e margini accresciuti**: la toolbar superiore è stata elevata a 40px con padding verticale e laterale (12px) che dona respiro ai pulsanti ed elimina l'effetto "schiacciato" contro i bordi dello schermo.
- **Eliminazione barra di scorrimento orizzontale**:
  - Calibrata la larghezza complessiva di tutti i gruppi di pulsanti a ~1040px, permettendo alla toolbar di comparire interamente a schermo intero su qualsiasi risoluzione desktop (1920x1080 anche con scaling a 125%/150%, 1366x768 e 1280x800) senza alcun overflow.
  - Applicato `scrollbar-width: none` e `::-webkit-scrollbar { display: none; }` per azzerare completamente il rendering della traccia grigia di scorrimento su Windows.
  - `#save-indicator` trasformato in un badge toast fluttuante non intrusivo (`.mp-save-toast`), liberando 50px di spazio orizzontale permanente nella barra.

#### 2. Riprogettazione Ottimale del Pannello Formule Matematiche (`js/ui.js`, `css/mac-classic.css`, `css/style.css`, `index.html`)
- **Zero scorrimento orizzontale**: rimossa definitivamente la barra di scorrimento orizzontale su categorie e griglia simboli (`overflow-x: hidden !important;`).
- **Selettore Categorie a Discesa con Optgroup**: introdotto `<select id="math-category-select">` con tutti i 26 raggruppamenti catalogati per dominio (Alfabeto Greco, Analisi & Calcolo, Algebra & Geometria, Fisica & Scienze, Logica & Insiemi, Simboli & Notazione).
- **Ricerca Simboli e Comandi Istantanea**: campo di ricerca live (`#math-search-input`) per filtrare istantaneamente oltre 300 formule e simboli in tutte le 26 categorie (es. digitando `alpha`, `int`, `sum`, `infty`, `geq`), con contatore risultati e pulsante di pulizia rapida `✕`.
- **Chip Categorie con Wrapping Responsivo**: i tab di categoria si dispongono in chip avvolgenti a più righe compatte con scroll verticale limitato a due righe, evitando qualsiasi sporgenza orizzontale.
- **Griglia Simboli ad Alta Leggibilità**: celle KaTeX compatte da 38px di altezza, pulsante `✕ Chiudi` dedicato nell'header del pannello e scrolling unicamente verticale con barra sottile.

## [v1.5.5] - 2026-11-06

### Ripristino Controlli UI, Modale Impostazioni PDF/Stampa, PWA Network-First & Fix Pipeline Esportazione

#### 1. Ripristino Toolbar e Controlli Utente (`index.html`, `js/editor.js`, `css/mac-classic.css`)
- **Rimozione barra aggiuntiva non necessaria**: eliminata la menubar `<nav class="mp-menubar">` che duplicava i comandi e occupava spazio verticale.
- **Pulsante File integrato nella toolbar**: posizionato il menu a tendina `[📄 File ▾]` subito a fianco del menu laterale ad hamburger `☰`.
- **Selettori colore testo ed evidenziatore**: ripristinati i bottoni colore carattere `#text-color-picker` ed evidenziazione sfondo `#bg-color-picker` con gestione di fallback per selezioni multilinea.
- **Pannello formule e funzioni matematiche**: ripristinata l'apertura del pannello matematico con tab (`toggleMathBar()`) sul pulsante `π`.
- **Rimozione pulsante tab superfluo**: rimosso il pulsante "Inserisci tab" dalla barra.
- **Sprite SVG icone corrette**: introdotte icone unificate per tema tavolozza (`#i-palette`), schermo intero a 4 angoli (`#i-fullscreen`), salto pagina (`#i-pagebreak`), colore (`#i-color`) ed evidenziatore (`#i-highlight`).

#### 2. Modale Impostazioni di Stampa e Impaginazione PDF (`index.html`, `js/export.js`, `css/mac-classic.css`)
- **Modale interattivo "Impostazioni di Stampa & PDF"** (`#print-modal-overlay`):
  - Margini foglio personalizzabili: Stretti (10 mm), Normali (15 mm), Ampi (25 mm).
  - Dimensione testo configurabile: Compatto (10.5 pt), Standard (12 pt), Grande (13.5 pt).
  - Orientamento pagina: Verticale (Portrait) o Orizzontale (Landscape).
  - Regola anti-spezzamento attiva per impostazione predefinita.
- **Regole tipografiche avanzate anti-orfani e anti-taglio**:
  - `break-after: avoid !important;` e `page-break-after: avoid !important;` su tutti i titoli (`h1-h6`) per eliminare titoli isolati a fine pagina.
  - `break-inside: avoid !important;` su blocchi di codice `pre`, tabelle `table`, righe `tr`, citazioni `blockquote`, formule KaTeX `katex-display` e diagrammi `mermaid`.
  - Ripetizione automatica dell'intestazione di tabella su ogni pagina (`thead { display: table-header-group !important; }`).
- **Funzionalità Salto Pagina Manuale**: pulsante e voce di menu per inserire `<div class="page-break"></div>`, tradotto in `\clearpage` in LaTeX e salto pagina netto in stampa/PDF.

#### 3. Correzioni Avanzate LaTeX ed Esportazione (`js/export.js`)
- **Delimitatori a prova di collisione numerica**: aggiunta del trattino di chiusura (`MP-{rid}-{TYPE}-{index}-`) che impedisce ai numeri adiacenti (es. `$5`) di fondersi con l'indice del placeholder (es. `MATH-4` + `5` -> `MATH-45`).
- **Estrazione prioritaria valute grezze**: pattern regex dedicato `(?<![\$])\$(\d[\d.,]*)(?!\w)` che isola prezzi e importi (es. `$19,99`, `$5,00`) prima del rilevamento formule KaTeX inline.
- **Supporto collegamenti ipertestuali e stili nelle tabelle**: funzione `convertCell` per la corretta generazione di `\href{url}{testo}`, `\textbf{}`, `\textit{}` e `\sout{}` all'interno dei blocchi `\begin{tabular}`.
- **Blockquote annidati ricorsivi**: parsing multilinea che preserva livelli multipli (`> >`) e righe vuote interne senza lasciare caratteri `>` spuri nel sorgente LaTeX.
- **Traduzione stili HTML inline**: conversione di `<span>` con stili di colore in `\textcolor[HTML]{...}`, sfondi in `\colorbox[HTML]{...}`, sottolineature `<u>` in `\uline{}`, apici e pedici in `\textsuperscript{}` e `\textsubscript{}` tramite pacchetto `xcolor`.
- **Preservazione numerazione elenchi ordinati in TXT**: rimossa l'eliminazione accidentale delle cifre iniziali (`1.`, `2.`) nel testo semplice esportato, con pulizia selettiva dei tag HTML residui.

#### 4. Service Worker Network-First per Navigazione (`sw.js`)
- Strategia **Network-First con fallback su Cache** per tutte le richieste di navigazione e pagine HTML (`req.mode === 'navigate'`).
- Risolve definitivamente la persistenza di versioni storiche in cache locale su GitHub Pages all'apertura del browser.
- Incremento versione cache a `minipad-v1.5.5`.

---

## [v1.5.4.1] - 2026-11-06

### Diagram Builder Modal (Fase C)

#### 1. Modale Centrale Dedicato alla Creazione Diagrammi (`js/diagram-builder.js`, `css/diagram-modal.css`)
- **Modale nativo in stile Mac Classic**: overlay centrale oscurato con supporto chiusura rapida tramite tasto `Escape`, click sull'overlay o pulsante chiudi `i-close`.
- **Navigazione a schede per tipo di diagramma**: selezione immediata tra Flowchart, Sequence, Class, State, Pie, Mindmap e Git Graph con icone SVG dedicate.
- **Libreria di template integrati**: configurazioni predefinite per ciascun tipo (es. TD base, LR orizzontale, cicli di errore, interfacce, percentuali).
- **Editor codice con anteprima live reattiva**: rendering in tempo reale con debounce a 250ms tramite runtime Mermaid, gestione degli errori di sintassi visibili senza blocco e gestione automatica dei tab indentati a due spazi.
- **Inserimento rapido alla posizione del cursore**: inserimento del blocco \`\`\`mermaid...\`\`\` direttamente nell'editor EasyMDE / CodeMirror e aggiornamento immediato dell'anteprima del documento.

---

## [v1.5.4] - 2026-11-06

### UI Refresh Stile Mac Classic (Medium)

#### 1. Menu Bar Desktop Orizzontale (`.mp-menubar`)
- Nuova barra dei menu Mac-style in alto con menu a tendina nativi (File, Modifica, Visualizza, Formato, Inserisci, Aiuto).
- Dropdown compatti con bordi netti, ombreggiature sobrie ed evidenziazione accent hover.

#### 2. Toolbar Compatta con Icone SVG Monoline (`.mp-toolbar`)
- Sprite SVG integrato con icone geometriche 16x16 monoline (`currentColor`, stroke 1.5px).
- Separatori verticali sottili `|` per raggruppare visivamente: font/dimensione, formattazione testo, allineamento, elenchi, matematica/codice/tabelle, inserimenti, diagrammi, vista (split/editor/anteprima), meta e preferenze.
- Supporto al responsive scrolling orizzontale su schermi stretti e dispositivi mobili.

#### 3. Palette Colori Mac & Dark Mode Inversa (`css/mac-classic.css`)
- Palette desktop classica: barra superiore chiara `#f5f5f5` con bordi definiti a 1px.
- Inversione automatica o manuale con Dark Mode: barra scura `#2a2a2a` e icone chiare ad alto contrasto.
- Isolamento pulito degli override CSS in `css/mac-classic.css` senza alterazioni al layout del markdown editor, split-screen o anteprima.

---

## [v1.5.3.2] - 2026-11-06

### Fix Minori Esportazione LaTeX & Plain Text (`js/export.js`)

#### 1. Supporto Blockquote LaTeX (M1)
- Conversione dei blocchi di citazione Markdown (`> Citazione`) nell'ambiente nativo `\begin{quote}...\end{quote}`.

#### 2. Task List & Liste Annidate a Più Livelli (M2 + M3)
- **Task List**: conversione degli elementi `- [ ]` e `- [x]` in `\item[$\square$]` e `\item[$\boxtimes$]` (pacchetto `amssymb`).
- **Liste Annidate**: algoritmo ricorsivo indent-based (`convertNestedList`) che genera gerarchie arbitrarie di `\begin{itemize}` e `\begin{enumerate}` con corretta apertura e chiusura dei blocchi.

#### 3. Testo Barrato / Strikethrough (M4)
- Conversione della sintassi `~~testo~~` nel comando LaTeX `\sout{testo}`, con inclusione del pacchetto `\usepackage{ulem}` nel preambolo LaTeX.

#### 4. Rimozione Emoji nei Titoli per pdflatex (M5)
- Funzione `stripEmoji` applicata selettivamente agli argomenti di `\section`, `\subsection`, `\paragraph` e `\title{}` per prevenire errori di compilazione in ambienti LaTeX tradizionali a 8-bit (`pdflatex`).

#### 5. Un-escape Dollari Residui in TXT (M8)
- Ripristino finale di tutti i dollari escapati non numerici (es. `\$abc` -> `$abc`) nei file `.txt` esportati.

---

## [v1.5.3.1] - 2026-11-06

### Segnaposto Nonce-Based & Hardening Pipeline CommonMark

#### 1. Prevenzione Collisioni Segnaposto tramite Nonce Random (`js/preview.js`, `js/export.js`)
- **Nonce Univoco per Render (`generateRenderId`)**: ciascun ciclo di render genera un nonce crittografico o pseudo-casuale (formato `MP-{id}-CODE-N`, `MP-{id}-ICODE-N`, `MP-{id}-CUR-N`), azzerando qualsiasi rischio di collisione accidentale con testo utente o stringhe letterali (es. `@@MP_CODE_0@@`).
- **Eliminazione Loop Fragili**: la garanzia di unicità strutturale elimina la necessità di cicli `while` iterativi di espansione dei placeholder, semplificando e velocizzando il ripristino.

#### 2. Priorità e Isolamento Multi-Backtick
- **Ordine di Estrazione Rigoroso**: i code span con doppi o più backtick vengono estratti e protetti rigorosamente *prima* dei backtick singoli.
- **Isolamento Valute Preventivo**: isolamento immediato delle valute escapate `\$19,99` per evitare che vengano agganciate da delimitatori matematici.

---

## [v1.5.3] - 2026-11-06

### Conformità CommonMark, Rifinitura i18n & Hardening Pipeline

#### 1. Code Spans Multi-Backtick CommonMark (`js/preview.js`, `js/export.js`)
- **Supporto Completo ai Fence Multipli**: implementata la gestione rigorosa dei blocchi inline con due o più backtick (es. \`\` \`inline\` \`\`), consentendo l'inclusione di backtick letterali senza annidamenti spuri di tag `<code>`.
- **Regola di Stripping Spazi CommonMark**: rimozione conforme dello spazio perimetrale attorno al codice inline delimitato da doppi backtick.
- **Fedeltà LaTeX**: traduzione fedele dei backtick letterali in `\textasciigrave{}` all'interno dei blocchi `\texttt{...}` per la corretta compilazione in `pdflatex`.
- **Pulizia Plain Text**: rimozione trasparente dei backtick letterali nei file `.txt` per una lettura naturale.

#### 2. Salvaguardia Architetturale Loop di Risoluzione
- Documentati esplicitamente con commenti protettivi i cicli `while` in `preview.js` ed `export.js` per preservare lo srotolamento completo di placeholder annidati (es. celle di tabella contenenti codice e formule).

#### 3. Chiarimento sul Comportamento Offline del Formato HTML (`js/export.js`)
- Aggiunta nota descrittiva nell'intestazione del file HTML esportato che chiarisce la dipendenza da CDN al primo caricamento per i font KaTeX e il runtime Mermaid, raccomandando "Stampa…" o "Esporta PDF" per archivi 100% autonomi e indipendenti dalla rete.

#### 4. Rifinitura i18n & Event Binding UI (`js/main.js`, `index.html`)
- Assegnato ID `btn-diagram` al pulsante diagrammi e collegata la traduzione del tooltip in `applyLanguage()`, rimuovendo il vecchio selettore orfano `#diagram-modal`.
- Registrato listener esplicito `addEventListener('input', renderSidebar)` sul campo di ricerca `#sidebar-search` all'inizializzazione dell'app.

---

## [v1.5.2] - 2026-11-06

### Risoluzione Bug Critici di Esportazione & Ottimizzazione Stampa

#### 1. Pipeline di Protezione e Restore Senza Leak (`js/preview.js`)
- **Segnaposto Bulletproof**: adottato il formato `@@MP_CODE_<id>@@` e `@@MP_ICODE_<id>@@`, privo di tag HTML intermedi e null-bytes, immune da alterazioni durante la serializzazione o il parsing Markdown.
- **Risoluzione Annidata**: implementato loop di ripristino per garantire lo srotolamento completo di qualsiasi segnaposto annidato (es. frammenti di codice o backtick all'interno di celle di tabelle Markdown).
- **Fenced Code Scoping**: vincolati i blocchi fenced su righe dedicate per evitare catture errate di backtick multipli su riga singola.

#### 2. Pipeline LaTeX ad Alta Fedeltà (`js/export.js`)
- **Sequenza di Trasformazione Rigorosa**: estrazione del codice prima della matematica per prevenire la corruzione di variabili ed espressioni shell come `$(( $PREZZO * $QTA ))`.
- **Protezione Selettiva Valute**: isolamento preventivo dei prezzi (`$19,99`, `$4,50`) per impedire che i simboli di valuta vengano scambiati per delimitatori di formule matematiche inline.
- **Supporto Tabelle Markdown**: compilazione automatica in ambienti `\begin{center}\begin{tabular}{...}\hline ... \end{tabular}\end{center}` con escape corretto dei contenuti delle celle.
- **Codice Inline Sicuro**: i frammenti inline (es. `` `$` ``) vengono renderizzati come `\texttt{...}` con escape dei caratteri speciali LaTeX anziché generare blocchi `\begin{verbatim}` illegali all'interno dei paragrafi.

#### 3. Esportazione Plain Text Completa (`js/export.js`)
- **Zero Data Loss**: i blocchi di codice vengono preservati come testo leggibile anziché rimossi.
- **Preservazione Underscore**: la rimozione del markup Markdown non intacca più gli underscore delle formule matematiche (`x_1`, `a_{n+1}`).
- **Valute Non Escapate**: ripristinati i dollari normali (`$19,99`) eliminando i backslash non necessari per il testo puro.

#### 4. HTML Standalone con Mermaid e Stampa Vettoriale (`js/export.js`)
- **Rendering Standalone Deterministico**: aggiunto script di inizializzazione e render esplicito su `DOMContentLoaded` per garantire la corretta visualizzazione dei diagrammi Mermaid anche con protocollo locale `file://`.
- **Regole `@media print` KaTeX**: forzata l'invisibilità di `.katex-mathml` in stampa per evitare che il browser stampi il testo grezzo di `<annotation>` al posto del rendering vettoriale `.katex-html`.

#### 5. Separazione UI "Stampa" ed "Esporta PDF" (`index.html`, `js/editor.js`, `js/data.js`, `css/style.css`)
- **Due Azioni Distinte**: il menu File include ora separatamente "🖨️ Stampa…" (`printDocument()` con finestra di stampa del browser) ed "📄 Esporta PDF" (`exportPDF()` con download diretto A4 via `html2pdf.js`).
- **Supporto i18n Completo**: aggiunta chiave `print_doc` per italiano e inglese.

#### 6. Persistenza Resiliente (`js/editor.js`)
- `saveToStorage()` gestisce ora in modo indipendente il salvataggio di `minipad_tabs` e `minipad_groups`, isolando eventuali errori IndexedDB sul singolo store.

---

## [v1.5.1] - 2026-11-06

### Miglioramenti di Manutenzione & Pulizia Debito Tecnico

#### 1. Commento di Salvaguardia sull'Ordine di Caricamento Script (`index.html`)
- Aggiunta documentazione esplicita nel markup HTML sul vincolo architetturale: `katex.min.js` deve tassativamente precedere `marked-katex-extension` in quanto l'inizializzazione della build UMD richiede la presenza immediata di `global.katex`.

#### 2. Rimozione Stub Morti & Handler Obsoleti (`js/ui.js`, `js/main.js`, `index.html`)
- Rimossi gli stub vuoti `initTableGrid()` e `saveSelection()` in `js/ui.js`.
- Rimosso il listener inline `onmousedown="saveSelection()"` non più necessario da `index.html`.
- Rimosso il richiamo a `initTableGrid()` e la variabile morta `savedSelection` in `js/main.js`.
- Eliminati tutti i commenti fantasma obsoleti derivanti dalla divisione modulare originaria in `js/ui.js`.

#### 3. Verifica Integrità Funzionale
- Confermato il comportamento asincrono con `await` di `saveToStorage()` per una gestione affidabile del fallback su `localStorage` in caso di errore IndexedDB.
- Confermato il corretto azzeramento dei contatori in `updateStats()` su documenti vuoti.

---

## [v1.5.0] - 2026-11-06

### Nuove Funzionalità & Miglioramenti Maggiori

#### 1. Smart Paste da LLM & Fonti Scientifiche (`js/smart-paste.js`)
- **Normalizzazione delimitatori AI**: intercettazione automatica all'incolla di testi da ChatGPT, Claude, Gemini, con conversione di `\( ... \)` in `$ ... $`, `\[ ... \]` in `$$ ... $$` e pulizia dei dollari escapati `\$`.
- **Estrazione LaTeX da HTML ricco**: quando si copia tramite selezione mouse da interfacce web (KaTeX, MathML, MathJax, Wikipedia, EoM), Turndown estrae il codice LaTeX originale da `<annotation encoding="application/x-tex">`, attributi `alt` o script `math/tex`, convertendo il resto del testo in Markdown pulito.

#### 2. Motore Grafico Mermaid Integrato (`js/preview.js`, `js/data.js`)
- **Compilazione visuale nativa**: i blocchi ```mermaid``` vengono compilati direttamente come diagrammi vettoriali SVG in anteprima (Flowchart, Sequence Diagram, Mindmap, Class Diagram, Pie Chart).
- **Retrocompatibilità**: conservato il supporto completo per gli schemi ASCII in blocchi ```text```.
- **Palette Diagrammi**: aggiunti template rapidi Mermaid pronti all'uso nella toolbar.

#### 3. Preview Matematica Robusta con `marked-katex-extension`
- **Isolamento della sintassi**: la matematica KaTeX viene protetta prima del parsing Markdown, eliminando ogni collisione con corsivo/grassetto (`_`, `*`) e variabili shell.
- **Debounce fluido a 60 ms**: ottimizzato per una frequenza di rendering fino a 60 FPS senza lag di digitazione.
- **Fix Anteprima Vuota**: corretta la gestione delle note svuotate, azzerando istantaneamente il pannello di anteprima invece di congelarlo sul testo precedente.

#### 4. Esportazione Professionale Multi-formato (`js/export.js`)
- **Markdown (.md)**: download diretto del sorgente.
- **HTML Standalone (.html)**: pacchetto HTML autonomo con fogli di stile KaTeX e runtime Mermaid inclusi per visualizzazione immediata in qualsiasi browser offline.
- **LaTeX (.tex)**: compilatore robusto Markdown → LaTeX con escape selettivo dei caratteri riservati (`%`, `_`, `&`, `~`, `^`) senza intaccare formule e blocchi di codice, pronto per la compilazione con `pdflatex`.
- **PDF (.pdf)**: esportazione vettoriale A4 tramite `html2pdf.js` con fallback su stampa nativa.
- **Plain Text (.txt)**: estrazione testo pulito senza markup.

#### 5. PWA & Offline Resiliente (`sw.js`)
- **Service Worker v1.5.0**: inclusi in pre-caching tutti gli asset critici precedentemente mancanti (EasyMDE JS/CSS, Mermaid, Turndown, html2pdf, IDB-Keyval, icone PNG/SVG e font vettoriali `.woff2`). L'app è ora completamente autonoma e funzionante anche offline.
- **Pulsante Installa PWA**: inserito nel menu File l'elemento `#install-btn` collegato al prompt `beforeinstallprompt`.

#### 6. Risoluzione Debito Tecnico & UI Fix
- **Ricerca Schede**: inserito il campo `#sidebar-search` nell'intestazione della barra laterale per il filtraggio real-time delle note e dei gruppi.
- **Barra Trova & Sostituisci**: assegnati gli ID corretti per garantire la corretta internazionalizzazione (IT/EN) di etichette e pulsanti.
- **Statistiche su Note Vuote**: corretto `updateStats` per azzerare caratteri, parole e righe quando l'editor è vuoto.
- **Persistenza Affidabile**: `saveToStorage` reso asincrono con fallback automatico su `localStorage` in caso di eccezioni IndexedDB.
- **Pulizia File Orfani**: rimossi `temp_css.txt`, `replace.py`, `FIX_LOG_v1.2.0.txt` e la cartella duplicata `minipad-main/`.

---

## [v1.1.0] - 2026-04-11

### Fix Applicati

#### 1. CSS - Dark Theme Selector (Bug #6)
- **File**: `css/style.css`
- **Problema**: I selettori `[data-theme="dark"]` non venivano mai applicati perché il tema scuro usa la classe `body.dark-mode`, non l'attributo `data-theme="dark"`.
- **Modifica**: Sostituiti tutti i selettori `[data-theme="dark"]` con `body.dark-mode` per le componenti:
  - `#math-toolbar` (riga 415)
  - `.math-tabs` (riga 432)
  - `.math-tab`, `.math-tab:hover`, `.math-tab.active` (righe 462-476)
  - `.math-btn`, `.math-btn:hover` (righe 536-554)
- **Impatto**: Ora la toolbar matematica si adatta correttamente al tema scuro.

#### 2. Input Validation - Funzioni Critiche (Bug #7)
- **File**: `js/ui.js`
- **Problema**: Molte funzioni non validavano gli input utente, causando potenziali comportamenti imprevisti.
- **Modifiche**:
  - `insertTable()` (riga ~411): Aggiunta validazione per dimensions (1-50), controllo esistenza campo editor
  - `applyHeading()` (riga ~449): Aggiunta validazione per livello (0-6), controllo esistenza campo editor
  - `insertCustomTable()` (riga ~293): Limiti massimi portati a 50 per rows/cols, valori default corretti a 4
- **Impatto**: Previene errori con input invalidi o estremi.

#### 3. Backup Import - ID Duplicati (Bug #6)
- **File**: `js/ui.js`
- **Problema**: La logica di merge poteva creare ID duplicati se lo stesso backup veniva importato più volte.
- **Modifica**: 
  - ID conflittuali ora includono timestamp: `_imported_1234567890`
  - Nome nota ora include data import: `(Backup 11/04/2026)`
- **Impatto**: Import multipli dello stesso backup non creano più conflitti.

### Note
- La funzione `applyList` era stata segnalata come potenzialmente troncata ma è risultata completa (era un limite di visualizzazione del tool di analisi).
- Tutte le funzioni referenziate (`toggleFileMenu`, `insertColor`, `insertTableFromInputs`) sono risultate presenti e funzionanti.

### Come Tornare alla Versione Pre-Fix
Se desideri ripristinare la versione prima di queste modifiche:
```bash
git checkout v1.0-pre-fixes
```
Oppure:
```bash
git checkout backup-pre-fixes
```

---

## [v1.0.0] - Versione Iniziale
- Prima release pubblica di minipad
- Editor Markdown e LaTeX completo
- Supporto PWA
- Gestione note multiple con IndexedDB
- Temi: Chiaro, Scuro, Sepia, Hacker
- Bilingue IT/EN
