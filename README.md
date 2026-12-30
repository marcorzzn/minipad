<img src="icon.svg" width="64" height="64" alt="">

# minipad

[![Release](https://img.shields.io/badge/Release-v1.6.1.9-blue.svg?style=flat-square)](https://github.com/marcorzzn/minipad/releases/tag/v1.6.1.9)

[Italiano](#italiano) | [English](#english) | [Versioni / Versions](#versioni--versions)

## Italiano

minipad è un editor di testo per appunti in Markdown, con formule LaTeX e diagrammi Mermaid. Si apre nel browser su [marcorzzn.github.io/minipad](https://marcorzzn.github.io/minipad/), non chiede registrazione e non ha un server: le note restano nel browser in cui le scrivi.

### Scrivere

L'editor e l'anteprima stanno affiancati e scorrono insieme; si può anche tenere solo uno dei due. Le formule si scrivono tra `$` o `$$`, a mano o scegliendole da un pannello di simboli con ricerca. Un prezzo come `$5` resta un prezzo. I diagrammi si scrivono in un blocco `mermaid`, oppure partono da un modello già pronto, e possono contenere formule. Gli elenchi continuano da soli con Invio, e le caselle `- [ ]` si spuntano con un clic nell'anteprima.

Il testo incollato da ChatGPT, Claude, Gemini, DeepSeek o Wikipedia diventa Markdown con le formule in LaTeX. Una conversazione lunga si può dividere in domande e risposte, con un indice laterale per ritrovarle. Nell'altra direzione, le formule copiate dall'anteprima tornano LaTeX.

### Note e salvataggio

Le note si dividono in gruppi; con un clic destro si possono fissare in alto o duplicare. La ricerca passa da un risultato all'altro con Invio e Maiusc+Invio. La mappa disegna i titoli di una nota: un clic su un punto porta lì, e il disegno si può scaricare in SVG o inserire nella nota.

Su Chrome ed Edge, anche su Android, una nota si può collegare a un file `.md`: Ctrl+S o il pulsante Salva lo riscrivono, il salvataggio automatico no. Con minipad installato, su computer un `.md` si apre anche dal sistema con "Apri con"; su Android si manda a minipad con "Condividi", che ne crea una copia.

Il salvataggio è automatico, anche senza rete. Il cestino conserva le ultime 20 note eliminate e ogni nota ha fino a 30 versioni precedenti. Se la stessa nota viene modificata in due finestre, restano entrambe le versioni.

Non c'è sincronizzazione tra dispositivi, e cancellare i dati del sito cancella anche le note. Per questo **File > Backup JSON** salva note, gruppi e cestino in un file da conservare altrove; le versioni precedenti non sono incluse.

### Esportare

Una nota si esporta in Markdown, testo semplice, HTML, LaTeX e PDF. Il PDF scaricato direttamente è un'immagine delle pagine; per avere testo selezionabile conviene passare dalla stampa. L'HTML esportato ha bisogno di internet per mostrare formule e diagrammi. Nel `.tex` e nel `.txt` le foto sono sostituite dalla loro descrizione.

### Rete, privacy e sicurezza

La prima visita scarica le librerie elencate sotto da jsDelivr e unpkg; poi minipad funziona anche senza rete e si può installare come app. Le note non vengono inviate a nessuno. Un'immagine inserita con un indirizzo web viene però richiesta al sito che la ospita.

Tutto l'HTML delle note passa da DOMPurify prima di essere mostrato, e Mermaid usa il livello di sicurezza `strict`. Le librerie hanno una versione fissa e un'impronta: se un file viene modificato, il browser lo rifiuta.

### Browser

In base al codice usato, per avere tutto servono almeno Chrome o Edge 98, Firefox 94 o Safari 16.4. In un browser più vecchio i diagrammi possono restare scritti come codice. Le prove a ogni versione si fanno su un browser basato su Chromium; Firefox e Safari non sono provati con la stessa regolarità.

### Sviluppo

Sono file HTML, CSS e JavaScript senza compilazione: basta un server statico nella cartella del progetto. I test richiedono Node 20 o successivo e usano le stesse librerie della pagina, tranne EasyMDE, idb-keyval, Mermaid e html2pdf.js, che si provano nel browser.

```bash
npm install --legacy-peer-deps
npm test
```

Le modifiche di ogni versione sono nel [CHANGELOG](CHANGELOG.md). Il codice è distribuito con licenza MIT.

## English

minipad is a text editor for Markdown notes, with LaTeX formulas and Mermaid diagrams. It opens in the browser at [marcorzzn.github.io/minipad](https://marcorzzn.github.io/minipad/), needs no account and has no server: notes stay in the browser you write them in.

### Writing

The editor and the preview sit side by side and scroll together; you can also keep just one of them. Formulas go between `$` or `$$`, typed by hand or picked from a searchable symbol panel. A price such as `$5` stays a price. Diagrams are written in a `mermaid` block, or started from a template, and can contain formulas. Lists continue by themselves when you press Enter, and `- [ ]` checkboxes can be ticked with a click in the preview.

Text pasted from ChatGPT, Claude, Gemini, DeepSeek or Wikipedia becomes Markdown with LaTeX formulas. A long conversation can be split into questions and answers, with a side index to find them again. In the other direction, formulas copied from the preview turn back into LaTeX.

### Notes and saving

Notes can be sorted into groups; a right-click pins them to the top or duplicates them. Search moves between results with Enter and Shift+Enter. The map draws the headings of a note: click an item to go to it, download the drawing as SVG or insert it into the note.

On Chrome and Edge, including Android, a note can be linked to an `.md` file: Ctrl+S or the Save button rewrites it, automatic saving does not. With minipad installed, on a computer an `.md` file also opens from the system with "Open with"; on Android you can send it to minipad with "Share", which creates a copy.

Saving is automatic, even without a connection. The trash keeps the last 20 deleted notes, and each note has up to 30 previous versions. If the same note is edited in two windows, both versions are kept.

There is no sync between devices, and clearing the site's data also deletes the notes. That is what **File > JSON Backup** is for: it saves notes, groups and trash to one file, to be kept somewhere else. Previous versions are not included.

### Exporting

A note can be exported as Markdown, plain text, HTML, LaTeX and PDF. The directly downloaded PDF is an image of the pages; print instead if you need selectable text. Exported HTML needs an internet connection to show formulas and diagrams. In `.tex` and `.txt`, photos are replaced by their description.

### Network, privacy and security

The first visit downloads the libraries listed below from jsDelivr and unpkg; after that minipad also works offline and can be installed as an app. Notes are not sent to anyone. An image inserted by web address is, however, requested from the site that hosts it.

All HTML in notes goes through DOMPurify before being shown, and Mermaid runs at the `strict` security level. Libraries have a fixed version and a hash: if a file is altered, the browser rejects it.

### Browsers

Judging by the code it uses, minipad needs at least Chrome or Edge 98, Firefox 94 or Safari 16.4 for everything to work. In an older browser, diagrams may stay as code. Each release is checked in a Chromium-based browser; Firefox and Safari are not tested as regularly.

### Development

The project is plain HTML, CSS and JavaScript with no build step: any static server in the project folder will do. The tests need Node 20 or later and use the same libraries as the page, except EasyMDE, idb-keyval, Mermaid and html2pdf.js, which are checked in the browser.

```bash
npm install --legacy-peer-deps
npm test
```

Changes in each version are listed in the [CHANGELOG](CHANGELOG.md). The code is released under the MIT licence.

## Versioni / Versions

minipad 1.6.1.9

| Libreria / Library | Versione / Version | Uso / Used for | Licenza / Licence |
|---|---|---|---|
| [EasyMDE](https://github.com/Ionaru/easy-markdown-editor) | 2.21.0 | Editor | MIT |
| [marked](https://github.com/markedjs/marked) | 15.0.12 | Markdown → HTML | MIT |
| [marked-katex-extension](https://github.com/UziTech/marked-katex-extension) | 5.1.13 | Formule nel Markdown / Formulas in Markdown | MIT |
| [KaTeX](https://github.com/KaTeX/KaTeX) | 0.19.1 | Formule / Formulas | MIT |
| [Mermaid](https://github.com/mermaid-js/mermaid) | 12.4.1 | Diagrammi / Diagrams | MIT |
| [DOMPurify](https://github.com/cure53/DOMPurify) | 3.5.2 | Pulizia dell'HTML / HTML sanitising | MPL-2.0, Apache-2.0 |
| [Turndown](https://github.com/mixmark-io/turndown) | 7.2.5 | HTML → Markdown | MIT |
| [turndown-plugin-gfm](https://github.com/mixmark-io/turndown-plugin-gfm) | 1.0.2 | Tabelle incollate / Pasted tables | MIT |
| [idb-keyval](https://github.com/jakearchibald/idb-keyval) | 6.3.0 | Archivio delle note / Note storage | Apache-2.0 |
| [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) | 0.14.0 | PDF | MIT |
