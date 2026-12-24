# Grand Route — due siti (e poi due app)

Il programma è **uno solo** (stesso progetto Vercel, stesso database Supabase), ma può rispondere su **tre indirizzi**:

| Indirizzo (proposta) | Variabile Vercel | Cosa mostra |
|---|---|---|
| `grandroute.it` (+ `www`) | `NEXT_PUBLIC_MAIN_HOST` | **Presentazione**: la pagina con le due porte e le pagine pubbliche (viaggi condivisi `/t/…`, schede paese `/scheda/…`, «presenta un amico» `/r/…`, privacy, termini, calendari `/api/calendario/…`). Le pagine delle due aree rimandano al loro sito. |
| `pro.grandroute.it` | `NEXT_PUBLIC_PRO_HOST` | **Professionisti**: agenzie, tour operator, agenzie locali e fornitori. La pagina iniziale è l'accesso professionisti. App installabile «Grand Route Pro» (icona sabbia). |
| `viaggi.grandroute.it` | `NEXT_PUBLIC_CLIENT_HOST` | **Clienti**: clienti delle agenzie e viaggiatori fai-da-te. La pagina iniziale è l'accesso clienti. App installabile «Grand Route – I miei viaggi» (icona blu). |

Senza `NEXT_PUBLIC_PRO_HOST` e `NEXT_PUBLIC_CLIENT_HOST` tutto resta su un sito solo, come oggi. `NEXT_PUBLIC_MAIN_HOST` è facoltativa: senza, il sito dei clienti fa anche da pagina principale (schema vecchio).
I nomi degli indirizzi si possono cambiare: il programma legge solo le variabili.

Le regole su «quale pagina appartiene a quale area» stanno **solo** in `src/lib/areas.ts` (`areaOfPath`, `routeForHost`, `siteOrigin`).

## Cosa fa il programma quando i siti sono separati
- Ogni area risponde solo sul suo sito: un indirizzo dell'altra area viene rimandato al sito giusto (anche i link vecchi nelle email: `grandroute.it/rete/...` → `pro.grandroute.it/rete/...`, `grandroute.it/client/...` → `viaggi.grandroute.it/client/...`).
- Email, notifiche e promemoria dei professionisti (ordini, posta, fatture, documenti in scadenza, domande al team, calendario) puntano al sito dei professionisti.
- I link per i clienti (viaggio condiviso «Copia link» e «Invia al cliente», scheda paese, accesso all'area clienti, conferma del viaggio) puntano al sito dei clienti.
- Gli inviti nel team e alla registrazione dei professionisti puntano al sito dei professionisti.
- Ogni sito ha il suo accesso (cookie separati): chi usa entrambe le aree accede su ciascuna.
- Anche la lingua scelta è un cookie di ogni sito: la pagina iniziale la passa agli altri due con `?lang=` nell'indirizzo.
- Ogni sito ha la sua app installabile (nome, icona, pagina di partenza) e le sue notifiche.
- Gli indirizzi delle anteprime di Vercel (`…vercel.app`) e `localhost` non vengono smistati: tutto funziona come sito unico, utile per le prove.

## Passi per accendere (in quest'ordine)
1. **Vercel → Progetto → Settings → Domains → Add:** `pro.grandroute.it` e `viaggi.grandroute.it` (stesso progetto). `grandroute.it` e `www` ci sono già.
   - Se il dominio usa i DNS di Vercel, i record si creano da soli.
   - Altrimenti, dal pannello del registrar (dove hai comprato il dominio) aggiungi per ciascuno un record **CNAME** con nome `pro` (e poi `viaggi`) e valore `cname.vercel-dns.com`. Aspetta che su Vercel compaia «Valid Configuration».
2. **Supabase → Authentication → URL Configuration:**
   - *Site URL*: `https://grandroute.it`
   - *Redirect URLs*: aggiungi `https://pro.grandroute.it/**`, `https://viaggi.grandroute.it/**` (lascia `https://grandroute.it/**`).
3. **Vercel → Settings → Environment Variables** (Production): `NEXT_PUBLIC_PRO_HOST` = `pro.grandroute.it`, `NEXT_PUBLIC_CLIENT_HOST` = `viaggi.grandroute.it`, `NEXT_PUBLIC_MAIN_HOST` = `grandroute.it` (solo il nome, senza `https://`). Lascia `NEXT_PUBLIC_SITE_URL` = `https://grandroute.it`.
4. **Vercel → Deployments → ultimo → Redeploy** (le variabili `NEXT_PUBLIC_…` entrano nel programma solo con un nuovo deploy).
5. **Prove:** apri `grandroute.it` (due porte), `pro.grandroute.it` (accesso professionisti), `viaggi.grandroute.it` (accesso clienti); prova `grandroute.it/dashboard` (deve portare a `pro.`), un link «Invia al cliente», il recupero password su entrambi i siti.

**Per tornare indietro:** togli `NEXT_PUBLIC_PRO_HOST` e `NEXT_PUBLIC_CLIENT_HOST` e fai Redeploy: torna tutto su un sito solo.

## Cosa cambia per chi usa già il sito
- Bisogna **accedere di nuovo** sul nuovo sito (una volta).
- Chi ha **installato l'app** dal vecchio indirizzo la reinstalla dal nuovo (`pro.` o `viaggi.`), e riattiva le **notifiche**.
- I link già mandati (email, viaggi condivisi, calendari abbonati) continuano a funzionare.

## Dopo: le due app negli store
Ogni sito diventa un'app con un involucro nativo (es. Capacitor) che apre il proprio indirizzo: «Grand Route Pro» su `pro.grandroute.it`, «Grand Route» per i clienti su `viaggi.grandroute.it`. Il database resta uno solo.
