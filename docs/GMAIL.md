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

## Approvazione di Google (chiesta da Gabriele il 30/12/2026)
Requisiti: [permessi sensibili](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification), [marchio](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification), [requisiti di verifica](https://support.google.com/cloud/answer/13464321).

- Pagina iniziale pubblica che spiega il sito e porta alla Privacy: `src/app/page.tsx`. **Non togliere** quella sezione né i link: Google la può ricontrollare.
- Account del progetto: `assistenza@grandroute.it`. Lo stesso account deve essere proprietario di `grandroute.it` in Search Console.
- Se cambiano i permessi chiesti, il nome o il logo, la verifica si rifà.

Dati di Branding: home `https://grandroute.it`, privacy `https://grandroute.it/privacy`, termini `https://grandroute.it/termini`, dominio autorizzato `grandroute.it`.

Spiegazione del permesso (`gmail.send`):

> Grand Route is a web application for travel agencies. Agents can ask our assistant to prepare an email, for example a question to a supplier. The assistant shows a draft with recipient, subject and text. The agent reviews and edits it, then clicks "Send with Gmail". Only then do we call users.messages.send to send that single message from the agent's own Gmail address.
>
> We need gmail.send because the message must be sent from the agent's own mailbox, so that the recipient recognises the sender and replies go to the agent. It is the narrowest scope that allows sending. We do not request any scope to read, modify or delete mail, and we never send without the user's click.
>
> We store the email address and the refresh token, encrypted, until the user clicks "Unlink", which also revokes the token. We do not store the content of the emails. We do not use Google user data for advertising or to train AI models, and we do not transfer it to third parties.

Video (YouTube, «Non in elenco», circa 2 minuti, sito e pagina di Google **in inglese**, senza dati di clienti veri):
1. `https://grandroute.it`: la pagina iniziale con nome e link alla Privacy.
2. Account → Colori e il tuo gestionale, scheda «Your Gmail account», «Link Gmail».
3. La pagina di Google per intero: nome Grand Route, permesso richiesto, barra dell'indirizzo con `client_id`. Consenso.
4. Il ritorno: «Linked: …».
5. Zefiro: scrivere la richiesta, mostrare la scheda, correggere una parola, «Send with Gmail».
6. Gmail: l'email nella Posta inviata.
7. «Unlink».
