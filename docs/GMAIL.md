# Inviare con Gmail le email di Zefiro

Gabriele, 30/12/2026: usa Outlook classico e Gmail; Zefiro deve poter scrivere e **inviare**. È la stessa scheda dell'email che c'era già (docs/ZEFIRO-DESKTOP.md) con un pulsante in più, dal sito e dal programma sul computer.

## Come funziona
- Ognuno collega la **propria** casella da Account → Colori e il tuo gestionale. I colleghi e il titolare non la vedono.
- Il permesso chiesto a Google è solo `gmail.send` (più l'indirizzo della casella): inviare, mai leggere. Leggere la posta o salvare bozze richiede permessi «restricted» con un controllo di sicurezza annuale fatto da un'azienda esterna, di solito a pagamento: **non aggiungerli** (regola: mai pagare).
- L'email parte solo premendo «Invia con Gmail», si trova nella Posta inviata di Gmail. Se non è partita di sicuro il testo resta; se non si sa, lo dice e non riprova da sola.
- La chiave data da Google è cifrata (`CLIENT_DATA_ENCRYPTION_KEY`) nella tabella `gmail_links` (migrazione 0120). «Scollega» la toglie anche da Google.
- Il testo dell'email non viene salvato.

File: `src/lib/gmail.ts`, `gmailLink.ts`, `gmailBack.ts`, `src/lib/actions/gmail.ts`, `src/app/dashboard/gmail/`, `GmailCard.tsx`. Prove: `e2e/prove/gmail.spec.ts` (finto Google nel ponte), `supabase/tests/gmail_links_checks.sql`.

## Costi e limiti (verificati il 30/12/2026)
- Il livello Standard delle API di Google Workspace è gratis e non chiede una carta: oltre i limiti rallenta, non addebita ([livelli](https://developers.google.com/workspace/guides/quota-usage-tiers), [prezzi](https://developers.google.com/workspace/guides/quota-pricing)). Dal 1° aprile 2027 parte la fatturazione del livello «Scaled»: **non attivarlo e non collegare mai un conto di fatturazione**.
- `gmail.send` è un permesso «sensitive»: verifica di Google, fino a 10 giorni, nessuna tassa e nessun controllo di sicurezza indicati ([permessi](https://developers.google.com/gmail/api/auth/scopes), [verifica](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)).
- Prima della verifica, in «Testing»: solo gli indirizzi aggiunti a mano, al massimo 100, e il collegamento **scade ogni 7 giorni** ([regole](https://support.google.com/cloud/answer/15549945)).

## Accenderlo
Variabili su Vercel: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (tipo Secret). Senza, non si vede niente. Con quelle la scheda la vede solo chi amministra il sito; con `GMAIL_APERTA=1` tutti: si mette dopo l'approvazione di Google, insieme a una voce nella guida.

Su Google (lo fa Gabriele): progetto nuovo **senza fatturazione** → attivare «Gmail API» → Google Auth Platform: nome Grand Route, tipo «External», stato «Testing», il proprio Gmail fra i «Test users» → Data Access: `openid`, `email`, `gmail.send` → Clients: «Web application» con indirizzo di ritorno `https://pro.grandroute.it/dashboard/gmail/ritorno`.

Per la verifica servono: dominio verificato in Search Console, pagina iniziale e Privacy pubbliche sullo stesso dominio, spiegazione del permesso e un video che mostra il collegamento e l'invio.
