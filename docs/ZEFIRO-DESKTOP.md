# Zefiro sul computer (Windows)

Richiesta di Gabriele, 29/12/2026: Zefiro sullo schermo anche a browser chiuso, disattivabile e solo se l'agenzia lo vuole.

## Com'è fatto

- `desktop/`: un programma Electron piccolo. Tiene una finestra trasparente di 128 punti, sempre in primo piano, che mostra **una sola pagina del sito**: `/zefiro-desktop`. Quello che Zefiro sa fare sta sul sito, quindi si aggiorna senza reinstallare.
- `src/app/zefiro-desktop`: la pagina (avatar, riquadro con la barra di Zefiro, cose da vedere). `avvisi/` dà i numeri ogni 5 minuti: solo numeri, perché una notifica si legge anche da lontano.
- `src/components/desktop/bridge.ts` e `desktop/preload.cjs`: le poche cose che la pagina può chiedere al programma. `desktop/logica.cjs`: posizione, riquadro, indirizzi permessi.
- L'interruttore è `ai_preferences.desktop` (`on`/altro), in Impostazioni → Zefiro sul computer. Spento se non c'è. Lo cambia solo il titolare. **Finché il programma è in prova la scheda la vede solo chi amministra il sito**: toglierlo in `settings/page.tsx` quando il programma si pubblica.

## Come Claude Desktop, senza AI (scelta di Gabriele, 29/12/2026: «Prima le funzioni senza AI»)

- **Ctrl+Alt+Z** apre Zefiro sopra qualsiasi programma e lo richiude; si spegne dal menu. Se un altro programma usa già quei tasti, la voce resta senza spunta.
- **File**: trascinato su Zefiro o scelto con la graffetta. Foto o PDF di un passaporto o di una carta d'identità aprono la scheda di un nuovo cliente già compilata (docs/LETTURA-DOCUMENTI.md). La pagina lo lascia in IndexedDB (`src/lib/zefiroFile.ts`), il programma apre l'importazione in una sua finestra (`openWork`, solo pagine `/dashboard`) e quella lo riprende una volta sola. Il file non passa dal programma né da internet finché l'agente non conferma l'anteprima.
- **Finestra grande**: conversazione che resta, domande di prima. Grande non sta sempre in primo piano e non si chiude cliccando altrove.
- **Promemoria** («ricordami di chiamare Rossi domani alle 15», `src/lib/zefiroReminder.ts`) e **riepilogo** (lo stesso della Home, `src/lib/homeBriefing.ts`), anche ogni giorno all'ora scelta. Funzionano a computer acceso; se era spento, avvisano alla riaccensione.
- Promemoria, domande e ora del riepilogo stanno **solo su quel computer** (`stored.ts`); «Esci dall'account» li cancella.
- Non si fa: usare mouse e tastiera negli altri programmi. La chat libera con l'AI è rimandata: ogni messaggio costa.

## Email (dalla 0.3.0)

Richiesta di Gabriele, 30/12/2026: «invia una mail a "esempio@esempio.it" chiedendo quando verranno inviati i cataloghi invernali»: Zefiro la scrive e la invia. «Non ci devono mai essere funzioni doppie»: niente itinerari allegati, il viaggio pubblicato arriva già al cliente.

- `src/lib/zefiroMail.ts` ricava destinatario, oggetto e testo con regole fisse, senza AI. Un nome si cerca fra clienti e fornitori con un'email. Prove: `npx tsx scripts/check-mail.ts`.
- La scheda dell'email si corregge e parte **solo premendo Invia**: un'email partita non si può richiamare.
- Sul computer la invia `desktop/outlook.cjs` con Outlook classico, dalla casella dell'agenzia, attraverso il PowerShell di Windows. I dati passano in un file temporaneo, mai dentro al comando.
- Risposte: inviata, in uscita, incerta, no. Dopo il momento dell'invio non si risponde mai «no», altrimenti l'email potrebbe partire due volte.
- Senza Outlook classico (o dal sito, nel browser) si apre il programma di posta con il testo già scritto. Il nuovo Outlook non si lascia comandare dagli altri programmi.
- Prova: `node desktop/prova/outlook.mjs`; su Windows usa un finto Outlook. Con quello vero la fa Gabriele.

## Regole

- Password e codice si scrivono solo nella pagina d'ingresso del sito, in una finestra a parte. Il programma non li vede e non li salva; resta la sessione, cifrata da Windows.
- La finestra apre solo il nostro sito. Le pagine del gestionale si aprono nel browser; escono solo collegamenti `https`, `mailto`, `tel`.
- «Avvia con Windows» è spento finché chi lo usa non lo accende dal menu (tasto destro su Zefiro o icona vicino all'orologio).
- **Disinstallare** toglie tutto (Gabriele, 29/12/2026: «senza lasciare traccia»): programma, collegamenti, dati e accesso, copia dell'installatore, «Avvia con Windows». `deleteAppDataOnUninstall` e `desktop/disinstalla.nsh`; la prova su Windows lo controlla. Restano solo il file scaricato e le registrazioni che Windows tiene di ogni programma.

## Provarlo

- `npx tsx scripts/check-desktop.ts` (regole), `npm run prove -- desktop` (pagina), `cd desktop && npm ci && npx install-electron && npm run prova` (programma vero con un sito finto; su Linux con `xvfb-run -a`).
- GitHub, «Zefiro per Windows»: prova, costruisce l'installatore, lo installa su un Windows vero e fotografa lo schermo.
- Dai sorgenti contro la copia di prova: `GR_ORIGIN=http://localhost:3200 npm start`. Nel programma installato l'indirizzo è fisso.

## Pubblicarlo

L'installatore di prova **non è firmato**: Windows mostra «PC protetto da Windows», si passa con «Ulteriori informazioni» → «Esegui comunque». Va bene solo per le prove.
Per le agenzie: Microsoft Store con pacchetto MSIX, iscrizione gratuita e firma messa da Microsoft (Gabriele deve iscriversi). Lì «Avvia con Windows» va rifatto con `startupTask`. Mac escluso: Apple chiede 99 $ l'anno.
