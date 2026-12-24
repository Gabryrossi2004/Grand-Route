# Controlli automatici del sito

A ogni proposta di modifica (pull request), e di nuovo a ogni pubblicazione su `main`, GitHub prova il sito da solo.
In fondo alla pull request compaiono tre righe: verde = tutto a posto, rosso = qualcosa si è rotto e **non va pubblicato**.

| Riga | Che cosa prova |
|---|---|
| **Codice** | Errori di programmazione, regole di scrittura, lettura dei file importati (clienti e viaggi), posti e mappe |
| **Database** | Tutte le migrazioni in ordine su un database vuoto, e chi può vedere cosa: agenzia, cliente, viaggiatore, visitatore, con e senza verifica in due passaggi |
| **Sito** | Il sito aperto con un browser vero, su computer e su telefono (sotto) |

## Che cosa fa la prova «Sito»

Accende una **copia di prova** su un computer di GitHub: database con dati inventati, utenti finti, nessuna chiave.
Il sito vero, i dati dei clienti e l'AI a pagamento non vengono mai toccati.

- **Accesso:** i cinque tipi di utente entrano dalla loro porta. Password sbagliata, porta sbagliata, codice della verifica in due passaggi, registrazione, uscita.
- **Tutte le pagine** (`e2e/pagine.ts`), su computer e su telefono: si aprono, niente testi rotti, niente tagliato dal bordo dello schermo, pulsanti e campi con un nome.
- **Viaggi:** creare, aggiungere giorni e attività, cambiare il titolo con doppio click, anteprima, eliminare. Un viaggio non pubblicato non si apre dal link pubblico.
- **Clienti:** creare, cambiare, cercare, eliminare. Un'agenzia non vede quelli dell'altra.
- **Importazione:** clienti da elenco e programma di viaggio, senza doppioni, con «Annulla».
- **Area cliente:** viaggio e pagamenti visibili, conti interni no; Zefiro risponde sui luoghi senza AI; messaggi con l'agenzia. Tutto anche in inglese, senza parole italiane rimaste.
- **Rete** e **area viaggiatore:** ricerca di un fornitore, viaggio vuoto.
- **Errori nascosti:** se durante le prove una lettura o una scrittura dei dati finisce in errore senza che la pagina lo mostri, il controllo diventa rosso lo stesso.

**Non prova:** risposte vere dell'AI, foto vere, invio vero di email e notifiche, file caricati, voli, app sui telefoni veri.

## Se diventa rosso

Apri la riga rossa → «Summary» → in fondo «Artifacts» → `prove-non-riuscite`: ci sono le fotografie delle pagine nel momento dell'errore.

## Provarle su un computer con Linux

Servono PostgreSQL (16 o più), `psql` e Node 24.

```
npm ci && npx playwright install chromium
npm run prove                      # tutto (circa 2 minuti)
npm run prove -- viaggi            # solo le prove con «viaggi» nel nome del file
SENZA_BUILD=1 npm run prove        # riusa il sito già costruito
npm run prove:regole               # lettura dei file, posti e mappe, guida dei paesi, risposte di Zefiro
```

## Quando si aggiunge qualcosa

- **Pagina nuova:** va aggiunta in `e2e/pagine.ts`, altrimenti il controllo lo ricorda diventando rosso.
- **Migrazione nuova:** entra da sola nella copia di prova. Dati di prova in più: `e2e/stack/seed.sql`.
- **Funzione nuova:** una prova in `e2e/prove/`, con la seconda agenzia (`agenzia2`) se cambia dei dati.

## Costi

GitHub offre questi controlli gratis e senza limite ai progetti pubblici. Per i progetti privati include 12 $ di utilizzo al mese
(0,006 $ al minuto, circa 2.000 minuti) e, senza un metodo di pagamento registrato, si ferma quando finiscono. Verificato il 23/12/2026 su
<https://docs.github.com/billing/managing-billing-for-github-actions/about-billing-for-github-actions>.
