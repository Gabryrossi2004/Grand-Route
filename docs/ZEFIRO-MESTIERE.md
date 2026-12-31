# Le domande del mestiere

Gabriele, 31/12/2026: ha dato un file con 1000 domande degli agenti (20 categorie, 200 intenti) «per allenare Zefiro».
Zefiro risponde nella barra **senza AI e senza costi**, in italiano. Niente SQL.

## Regole

- Zefiro aiuta, l'agenzia decide. Prima la risposta breve, il resto dietro «Approfondisci».
- Se mancano dati, poche domande chiare. Mai inventare prezzi, disponibilità, orari o regole sui visti.
- Visti, salute, sicurezza: quello che dice la scheda del paese più dove verificare. **Passaporti: nessun giudizio sulla validità.**
- Se la Farnesina sconsiglia un paese, l'avviso apre la risposta; quei paesi non si propongono mai come meta.
- I testi per il cliente hanno tra parentesi quadre quello che deve completare l'agente.
- Sotto ogni risposta resta il tasto per cercare su internet.

## Dove sono i pezzi

| Cosa | File |
|---|---|
| Toglie saluti, fretta e abbreviazioni («nn», «x», «gg») | `src/lib/zefiroSpoken.ts` |
| Riconosce l'argomento | `src/lib/zefiroTrade.ts` |
| Risposte scritte e glossario | `src/data/tradeAnswers*.ts` |
| Mete, alternative senza folla, articoli | `src/data/tradePlaces.ts` |
| Compone la risposta con le schede dei paesi | `src/lib/zefiroTradeAnswer.ts` |
| Prove | `scripts/check-trade.ts`, `scripts/trade-phrases.json`, `e2e/prove/mestiere.spec.ts` |

Due livelli di riconoscimento: `tradeAsk` (regole precise, vengono prima dei dati dell'agenzia) e `tradeGuess` (regole larghe, solo
quando la barra non ha capito altro). I comandi e le pagine del sito vengono sempre prima: «quali fornitori non hanno risposto» è una
ricerca, «il cliente non risponde» è un consiglio.

## Quanto capisce

- Tutte le 1000 domande, tranne «dove mangiare a…» (si cerca su internet) e «scrivi email a hotel…» (scrive l'email): voluto.
- Frasi mai viste, scritte in modo diverso e provate prima di aggiustare le regole: circa due su tre. Le altre vanno all'AI o su internet, come prima.
- Quando una frase vera non viene capita: aggiungerla in `trade-phrases.json` («riscritte») e poi allargare la regola.

## Da fare

- Le risposte in inglese.
