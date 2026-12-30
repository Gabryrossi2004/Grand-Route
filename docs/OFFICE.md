# File Word, Excel ed email per Outlook

Il sito prepara i file sul server, senza AI e senza costi. Librerie: `docx` (MIT) per Word, `exceljs` (MIT) per Excel, `sharp` per le foto.

| Indirizzo | File |
| --- | --- |
| `/dashboard/scarica/viaggio/<id>` | itinerario in Word |
| `/dashboard/scarica/preventivo/<id>` | preventivo rapido in Word per il cliente; `?note=1` aggiunge le note, `?interno=1` è la versione interna |
| `/dashboard/scarica/excel/<clienti, viaggi, preventivi, pagamenti>` | elenco in Excel |
| `/dashboard/scarica/email/viaggio/<id>` | email per Outlook con l'itinerario in Word; in POST usa `to`, `subject` e `text` scritti in «Scrivi al cliente» |
| `/dashboard/scarica/email/preventivo/<id>` | email per Outlook con il preventivo per il cliente; `?note=1` aggiunge le note |

## Regole
- Si legge con i permessi di chi scarica e solo della sua agenzia; un documento di altri risponde «non c'è più» (404).
- L'itinerario contiene solo quello che vede il cliente (come `TripItineraryView`): niente note interne, budget, netto o campi che iniziano con «_». Se si cambia la pagina del cliente, si cambia anche `src/lib/office/tripWord.ts`.
- Il preventivo senza altre indicazioni è quello per il cliente: un collegamento sbagliato non deve mostrare i margini.
- L'Excel dei clienti non contiene documenti, codice fiscale, nascita, indirizzo e note.
- Se il database non risponde esce un errore, mai un file vuoto che sembra giusto.
- Le foto si scaricano solo dai posti che il sito mostra già (`allowedPicture`); una foto che non arriva non blocca il file. Le risposte di Vercel hanno un limite di 4,5 MB: le foto si fermano a 2,8 MB in tutto.
- I pulsanti sono `<a>` e non `<Link>`: Next preparerebbe il file in anticipo, a vuoto.

## Outlook
- L'email è un file `.eml` con `X-Unsent: 1` (`src/lib/office/eml.ts`): Outlook classico lo apre come bozza da rileggere e inviare. Dal sito non parte niente.
- Il file contiene solo caratteri ASCII, senza mittente e senza Message-ID: con il nuovo Outlook ci sono segnalazioni di testo e allegati persi se le lettere accentate sono scritte così come sono, e di file che si possono inviare una volta sola se c'è un Message-ID.
- Il file si apre con il programma scelto in Windows per i `.eml`. Non provato in un Outlook vero: qui non c'è.
- L'email del preventivo non può contenere netto e commissione: non c'è un'opzione per averli.
- Un allegato pesa un terzo in più: nell'email le foto si fermano a 2,2 MB.

## Prove
- `npx tsx scripts/check-office.ts [cartella]`: contenuto dei file e frasi per Zefiro; con una cartella lascia i file da aprire.
- `npm run prove -- office`: pulsanti, Zefiro, permessi, inglese.
