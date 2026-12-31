# Consigli sui voli di Zefiro

Chiesto da Gabriele il 31/12/2026: controllare compagnie, tratte, regole, bagagli e alleanze, «in modo che se dovessero chiedere dei consigli sul volo Zefiro li possa offrire (le combinazioni volo solo tra quelle delle stesse alleanze e va comunque segnalato)». Gratis, senza AI, nessuna tabella nel database.

## Regole
- Una combinazione con uno scalo si propone **solo** con la stessa compagnia per tutto il viaggio o con due compagnie della **stessa alleanza**. L'alleanza si scrive sempre; chi non ne ha una è «Fuori dalle alleanze». `scripts/check-flights.ts` prova tutte le combinazioni possibili.
- Gli accordi diretti tra compagnie di alleanze diverse si citano come eccezione, senza elencarli: valgono se il sistema di prenotazione propone un biglietto unico.
- Mai prezzi, orari, giorni o posti: per quelli c'è il collegamento a Google Voli (`flightSearchLinks`). Una domanda con prezzi od orari non passa di qui.
- Dentro l'Europa Zefiro non risponde da questo elenco: mancano le low cost, il consiglio sarebbe parziale.
- Tel Aviv non si propone come scalo. Per i paesi sconsigliati resta l'avviso di sicurezza.
- Non è la ricerca di un volo dentro un viaggio (numero di volo, AeroDataBox): quella è in `trips/[id]/flightActions.ts`.

## Dove sono i dati
| File | Cosa contiene | Quando si ricontrolla |
| --- | --- | --- |
| `src/data/airlines.ts` | compagnie e alleanze | ogni 3 mesi, e quando una compagnia cambia alleanza |
| `src/data/flightRoutes.ts` | aeroporti e tratte (`~` = solo in alcune stagioni, `>data` = da quel giorno) | a fine marzo e a fine ottobre, quando cambiano gli orari |
| `src/data/airlineBags.ts` | bagagli; `hold` (stiva) solo dove è stato letto sul sito della compagnia | ogni 3 mesi |

Dopo ogni controllo: aggiornare `ROUTES_CHECKED` e `BAGS_CHECKED`, poi `npx tsx scripts/check-flights.ts`.

Come funziona: `src/lib/zefiroFlightAsk.ts` riconosce la domanda, `src/lib/zefiroFlights.ts` scrive la risposta. Se non c'è niente da dire, la barra continua come prima.

## Fonti (21-31 dicembre 2026)
- Alleanze: oneworld.com, evaair.com (ITA in Star Alliance), aircanada.com (uscita di Asiana), pagine Wikipedia di Star Alliance, SkyTeam e oneworld.
- Tratte: elenchi «Airlines and destinations» delle pagine Wikipedia degli aeroporti, con le novità 2027 da thelocal.it. **Non sono una fonte ufficiale**: per questo ogni risposta dice di verificare.
- Bagaglio a mano: bagaglioamano.io e getflydown.com, confrontati con i siti ufficiali di ITA, Lufthansa, British Airways, Emirates, Qatar ed Etihad. Stiva: solo dai siti ufficiali di ITA, Lufthansa, Emirates, Qatar, Etihad, British Airways e Thai.

## Cosa non si può avere gratis
Gli archivi completi di tratte, orari e tariffe in tempo reale sono a pagamento; il servizio gratuito di Amadeus per sviluppatori è stato chiuso a luglio 2026; l'archivio libero OpenFlights è fermo al 2014.
