# Zefiro impara

Richiesta di Gabriele, 30/12/2026: «una cosa fondamentale per Zefiro è il miglioramento costante, deve poter imparare (opzione disabilitabile da parte degli utenti) […] ovviamente senza leggere dati personali e sensibili».

Senza AI e senza costi. Migrazione 0118. Finché non è eseguita, Zefiro funziona come prima.

## Da chi lo usa (acceso, si spegne in Account → Colori e il tuo gestionale)

- **Frasi**: non capisce «roba di Rossi», poi si scrive «viaggio Rossi»: chiede se «roba di …» vuol dire «viaggio …». Si salva solo dopo il sì. Senza un nome in comune lo chiede solo se la seconda frase è un comando preciso (pagina, elenco, Excel).
- **Abitudini**: gli elenchi chiesti almeno 3 volte diventano pulsanti. Solo frasi fatte tutte di parole che Zefiro conosce, quindi mai un nome. Le pagine non contano: c'è già il menu.
- **Email**: saluto e chiusura, solo parole di un elenco (`HELLO`, `BYE`). Il testo dell'email non esce dal browser per questo.
- Vale per la persona, non per l'agenzia: i colleghi non lo vedono.

## Da tutti (acceso, con avviso e possibilità di spegnerlo)

- Scelta di Gabriele, 30/12/2026, come ChatGPT e Claude nelle versioni per le persone. Sostituisce la prima («solo da chi accetta»). Nelle versioni per aziende quei due programmi non usano i dati di base: da far vedere all'avvocato, perché i nostri utenti sono agenzie.
- `ai_preferences.zefiro_share`: manca = avviso non ancora visto, non parte niente; `on` = avviso mostrato; `off` = spento. L'avviso esce la prima volta che Zefiro non capisce (`ShareNotice`), e scrive `on` quando compare. Chi aveva già detto no resta spento, e chi ha spento «Zefiro può imparare da me» non vede l'avviso e non manda niente. Il database controlla che ci sia `on`.

- La frase non capita passa da `anonymous()`: restano le parole dei comandi e quelle di `src/data/commonWords.json` (parole comuni dei nostri testi, `npx tsx scripts/build-common-words.ts`). Tutto il resto diventa «…»: nomi, anche di clienti e fornitori, numeri, email. Il testo delle email da inviare non parte mai.
- `zefiro_phrases` non ha colonne che dicano chi o quale agenzia: solo quante volte.
- In Amministrazione → Domande → «Frasi non capite» il team scrive cosa vuol dire. Approvata, vale subito per tutti.
- Per far partecipare si dice la verità: più persone partecipano, prima migliora. Il numero di frasi imparate si vede solo in Amministrazione (Gabriele, 30/12). Niente sconti o premi.

## Regole

- Nomi, numeri e indirizzi non si salvano: li escludono `zefiroLearn.ts`, il server (nomi di clienti e fornitori) e il database (`check` senza cifre e «@»). Un cognome raro che è anche una parola comune può sfuggire: se se ne vede uno, si aggiunge a `NAMES`.
- Zefiro mostra sempre come ha letto una frase imparata («Ho letto: …»).
- Le azioni che scrivono chiedono conferma come prima, anche se la frase è imparata.
- Ci sono già, e non vanno rifatti: archivio delle risposte ai clienti (`zefiro_memory`), domande sul funzionamento con risposta del team (`help_faq`), regole dell'agenzia (`ai_rules`).

Prove: `npx tsx scripts/check-learn.ts`, `supabase/tests/zefiro_learns_checks.sql`, `e2e/prove/impara.spec.ts`.

## Le frasi insegnate da noi
- `src/lib/zefiroPhrases.ts`: modi di dire degli agenti riportati a una frase che Zefiro capisce già («chi non ha pagato» → «incassi»).
  Valgono per tutti, senza AI e senza database. Passano prima del riconoscimento normale (`parseCommand`).
- `scripts/check-phrases.ts` (in `npm run prove:regole`): 968 frasi con il risultato atteso, più le domande sul mondo che NON devono
  diventare un comando. Una frase nuova da insegnare si aggiunge prima qui, poi si scrive la regola.
- 30/12/2026: la prima serie (471 frasi) partiva da 255 capite; la seconda, scritta dopo le regole, da circa 340 su 497. Ora tutte.
