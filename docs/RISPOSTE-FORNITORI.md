# Riconferme inviate dal sito e risposte dei fornitori

Operativo → Riconferme: **Invia email** manda la richiesta dal sito. Il fornitore risponde a quell'email e la risposta
arriva in due posti: nelle Riconferme e nella posta di chi l'ha mandata (copia; rispondendo si scrive al fornitore).

- **Lettura senza AI** (`src/lib/reconfirm/readReply.ts`): «Riconfermato» si segna da solo solo se tutta la risposta è una
  conferma chiara («ok», «confermato», «confirmed»… in 6 lingue). Domande, numeri, giorni, parole sconosciute, allegati, un altro
  mittente o un servizio cambiato dopo l'invio: resta **da leggere**, con un avviso in Home e sul pulsante Riconferme.
  Esempi e casi limite: `scripts/check-reconfirm.ts`. Prima di aggiungere una parola, aggiungere anche un esempio lì.
- **Limite:** 20 riconferme al giorno per tutto il sito (`ops_reconfirm_left`, migrazione 0112). Il piano gratuito di Resend ha
  100 email al giorno e 3.000 al mese, inviate e ricevute insieme: ogni riconferma ne usa fino a 3 (richiesta, risposta, copia),
  il resto serve a registrazioni e password. Finito il limite, il pulsante riapre il programma di posta come prima.
- **Allegati:** si vede solo il nome; il fornitore li manda all'indirizzo dell'agenzia scritto in fondo all'email.
- Richieste e risposte si cancellano dopo 12 mesi. Una risposta vale per 60 giorni dall'invio.

## Accenderla (una volta sola)

Finché manca anche solo una delle impostazioni, il sito si comporta come prima.

1. Eseguire in Supabase la migrazione `0112_reconfirm_replies.sql`.
2. **Indirizzo che riceve:** `risposte.grandroute.it`. Il pannello di Aruba non permette un MX su un sottodominio (tra i tipi di
   «Aggiungi record» manca MX), quindi si usa un rimando:
   - Resend → Domains → Add Domain `risposte.grandroute.it`, regione **North Virginia (us-east-1)**, **Enable receiving** acceso;
   - Aruba: **CNAME** `risposte` → l'indirizzo già pronto di Resend, `<codice>.resend.app` (Emails → Receiving), più le righe DKIM
     che mostra Resend. Non toccare gli altri record.
   Se Resend non accetta il rimando, si usa direttamente `<codice>.resend.app` come `RECONFIRM_REPLY_DOMAIN`: il sito legge entrambi.
   Non scrivere qui il codice: il repository è pubblico e la posta indesiderata consumerebbe le 100 email al giorno.
3. **Resend → Webhooks → Add Webhook:** indirizzo `https://pro.grandroute.it/api/email/risposte`, evento `email.received`.
   Copiare il **Signing secret** (`whsec_…`).
4. **Resend → API Keys → Create:** permesso **Full access** (una chiave di solo invio non legge le email ricevute).
5. **Vercel → Settings → Environment Variables (Production):**
   `RECONFIRM_REPLY_DOMAIN` = `risposte.grandroute.it`, `RESEND_WEBHOOK_SECRET` = il signing secret, `RESEND_READ_KEY` = la chiave.
   Poi **Redeploy**.

Per spegnerla: togliere `RECONFIRM_REPLY_DOMAIN` e fare Redeploy. La posta indesiderata che arrivasse a quell'indirizzo viene
ignorata dal sito, ma conta nelle 100 email al giorno.

## Se qualcosa non va
- Resend → Webhooks mostra ogni avviso e la risposta del sito: 401 = signing secret sbagliato; 503 = il sito non è riuscito a
  leggere l'email (di solito `RESEND_READ_KEY` senza Full access). Resend riprova da solo per circa un giorno.
- Prove: `npm run prove -- riconferme`, `npx tsx scripts/check-reconfirm.ts`, `supabase/tests/reconfirm_checks.sql`.
