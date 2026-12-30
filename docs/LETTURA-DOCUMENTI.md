# Lettura di passaporti e carte d'identità (senza AI)

Nella scheda cliente «Compila da un documento» legge una foto o un PDF e riempie i campi. Tutto avviene nel browser:
la foto non viene inviata né salvata e non c'è nessun costo.

## Come funziona
1. `gray.ts` toglie ombre e trame, raddrizza la foto e trova il verso giusto.
2. `mrz.ts` legge le righe «<<<» (ICAO 9303: passaporti, carte d'identità elettroniche). Le cifre di controllo dicono se
   numero, nascita e scadenza sono giusti.
3. `page.ts` legge il resto della pagina: luogo di nascita (elenco ufficiale dei comuni, o codice fiscale), data di rilascio
   (l'unica data che non è nascita né scadenza), codice fiscale (con la sua lettera di controllo), residenza, accenti.
   Qui non ci sono cifre di controllo: nella scheda questi campi sono segnati «da controllare».
4. `read.ts` mette insieme fronte e retro. Il fronte vale solo se ci si ritrova la stessa persona.

Regole: nel dubbio il campo resta vuoto; i campi già scritti li cambia solo l'agente; **nessun giudizio sulla validità del
documento** (decisione di Gabriele, 18/12/2026).

Non si leggono: carte d'identità di carta, foto HEIC in browser che non le aprono, documenti senza righe «<<<».

## File in `public/ocr`
| File | Da dove viene | Licenza |
|---|---|---|
| `worker.min.js` | tesseract.js 7.0.0 (stessa versione di `package.json`: aggiornarli insieme) | Apache-2.0 |
| `tesseract-core-simd-lstm.wasm.js` | tesseract.js-core 7.0.0 | Apache-2.0 |
| `ita.traineddata.gz` | @tesseract.js-data/ita 1.0.0, `4.0.0_best_int` | Apache-2.0 (dati Tesseract), pacchetto MIT |
| `mrz.traineddata.gz` | web-mrz-reader 2.0.6 | ISC |
| `comuni.json` | codicechiaro (MIT), da ANPR (Ministero dell'Interno) e ISTAT: codice catastale, nome, provincia; prima i comuni di oggi, poi i soppressi | dati pubblici |

La pagina ha bisogno di `'wasm-unsafe-eval'` nella CSP (`next.config.ts`): permette solo WebAssembly, non `eval`.

## Prove
- `npx tsx scripts/check-id-document.ts`: regole (cifre di controllo, date, comuni, codice fiscale).
- `e2e/prove/documenti.spec.ts`: lettura vera nel browser di documenti **finti** (`e2e/file`, segnati «FAC-SIMILE»).
- Mai mettere nel repository documenti veri: è pubblico.
