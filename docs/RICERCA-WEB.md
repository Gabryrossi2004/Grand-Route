# Zefiro cerca su internet

Chiesto da Gabriele il 30/12/2026: «l'agente chiede i 5 migliori hotel 5 stelle a Sukumvit in Thailandia. Zefiro fa una ricerca e
propone i candidati […] con accesso diretto ai siti, descrizione e foto», «e imparare da quello».

## Quando parte
- Detto apertamente: «cerca su internet…», «cerca online…», «search online…» (`explicitWebAsk`).
- Domande sul mondo: «i migliori…», «di lusso», «low cost», «5 stelle» (`ABOUT_WORLD` in `zefiroCommand.ts`). Prima rispondono le
  schede dei paesi, gratis.
- Domande libere finite all'AI: se riguardano il mondo e non l'agenzia, l'AI passa la mano alla ricerca (`search_the_web`).
- Dal pulsante «Cerca su internet» quando nel gestionale non si trova niente.

## Non è un doppione di «Suggerisci strutture ricettive»
Quella resta dentro il viaggio: conosce tappe, richiesta del cliente e preferenze, e scrive l'hotel nell'attività. Questa risponde a
una domanda qualsiasi. Le due condividono le soglie (Booking 8, Tripadvisor 4) e l'archivio `hotel_library`: un hotel tenuto qui è
proposto per primo là, e viceversa.

## Sicurezza
- La ricerca vede solo la domanda, mai i dati dell'agenzia: una pagina con istruzioni nascoste non ha nulla da portare via. Per
  questo non è uno strumento di `zefiroAgent.ts`, che invece legge clienti e viaggi.
- Si mostrano solo indirizzi davvero comparsi nei risultati. Senza un sito sicuro il pulsante apre una ricerca Google.
- Senza una fonte vera non si risponde.

## Foto
Sono quelle che il sito del posto indica per le anteprime dei link (`og:image`), come fanno WhatsApp e Outlook. Passano da
`/dashboard/cerca/foto`, rimpicciolite, solo per chi è entrato e solo con la firma del sito. `safeFetch.ts` si collega solo a siti
pubblici in https. Non si salvano e non vanno ai clienti. Se il sito non la dà o blocca le richieste, la scheda resta senza foto.

## Memoria (migrazione 0119)
- La stessa domanda, anche scritta in un altro modo (`askKey`), per 30 giorni si risponde gratis, per tutte le agenzie.
- «Le tue ricerche» (0122, chiesta da Gabriele il 31/12): ognuno ritrova le sue domande, e solo lui le vede e le cancella. Si elencano
  solo finché riaprirle è gratis; stanno in `web_asks`, separate dalle risposte.
- Nella memoria comune, della domanda si salva solo l'impronta; non si salva chi l'ha fatta. Ogni riga è firmata con `CLIENT_DATA_ENCRYPTION_KEY`: una
  riga scritta da altri si ignora. Se la chiave cambia, le ricerche salvate semplicemente non valgono più.

## Costi
Sonnet 5.5 e ricerca web di Anthropic: 1 centesimo di dollaro a ricerca, al massimo 6 per domanda, più i token letti. Stima 5-15
centesimi a domanda, da confermare con i primi usi veri (Impostazioni → uso di Zefiro, voce «Ricerche su internet»). Rientra nel budget
giornaliero dell'agenzia.

## Prove
`scripts/check-web.ts` (in `prove:regole`, con un finto servizio AI), `supabase/tests/web_finds_checks.sql`, `e2e/prove/ricerca.spec.ts`.
La ricerca vera si può provare solo sul sito pubblicato: qui non c'è la chiave dell'AI.

## Chi fa l'AI non compare
Gabriele, 30/12/2026: «l'interfaccia deve essere sempre in stile grand route, è fondamentale che non figuri claude». Vale per tutto il sito:
- nelle schermate non si nominano Claude o Anthropic (lo controlla `scripts/check-web.ts`); fa eccezione la Privacy, dove il fornitore va indicato;
- «che AI sei?» e simili hanno una risposta già scritta in `src/lib/zefiroIdentity.ts`, gratis: è Zefiro, l'assistente AI di Grand Route.
  Se insistono, un rimando gentile alla Privacy, senza «non posso dirti altro» (Gabriele, 31/12). Le stesse regole valgono per le risposte
  libere: non nomina il fornitore e non mente.
- Spostarsi e visitare (Gabriele, 31/12: «come posso arrivare da Ao nang a railay bech ?» finiva tra le domande sul gestionale): `ON_THE_ROAD`
  in `src/lib/zefiroCommand.ts` riconosce come arrivare, distanze, treni e traghetti, cosa vedere, dove mangiare. Prima le schede dei paesi,
  poi internet. Con parole del gestionale (clienti, viaggio, pagina…) resta una domanda sul gestionale. Dove Zefiro gira la domanda al team
  c'è anche «Cerca su internet».
