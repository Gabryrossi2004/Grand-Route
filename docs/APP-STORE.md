# Le due app negli store

Due app «involucro» (Capacitor 9) nella cartella `mobile/`:

| App | Nome | Identificativo (non si cambia più dopo la pubblicazione) | Apre |
|---|---|---|---|
| Professionisti | Grand Route Pro | `it.grandroute.pro` | https://pro.grandroute.it |
| Clienti e viaggiatori | Grand Route | `it.grandroute.viaggi` | https://viaggi.grandroute.it |

Ogni app apre il suo sito: **quando si aggiorna il sito, le app sono già aggiornate**. Si ripassa dagli store solo per
cambiare nome, icona, permessi o funzioni del telefono.

## Cosa c'è già (2 dicembre 2026)
- Progetti Android e iOS generati, icone e schermata d'avvio (Pro sabbia, clienti blu), pagina «Sei senza connessione».
- Le app aggiungono `GrandRouteApp/1 (pro|viaggi)` allo user agent: il sito sa di girare dentro l'app.
- Link esterni (mappe, telefono, WhatsApp, documenti scaricati, l'altro sito) si aprono fuori dall'app.
- Caricamento di foto e documenti dal telefono (fotocamera o galleria) dentro le pagine del sito.
- **Notifiche native** (Firebase): il codice è pronto ma spento finché non c'è Firebase (vedi sotto). Le iscrizioni delle
  app stanno nella stessa tabella di quelle del browser (`push_subscriptions`, indirizzo `fcm:<codice>`), quindi tutte le
  notifiche esistenti arrivano anche alle app senza altre modifiche. Invio: `src/lib/fcm.ts`.
- Costruzione automatica Android su GitHub (`.github/workflows/app-android.yml`): APK di prova sempre, AAB firmato per
  Google Play quando ci sono i segreti della chiave.
- Provato: costruzione delle due APK e del pacchetto AAB (non firmato) in questo ambiente; nome, identificativo e permessi
  controllati. Non provato su un telefono vero: serve installare l'APK di prova.

## Firebase (03/12)
Progetto Firebase «Grand Route» (`grand-route-b51c4`, piano Spark gratuito) con le due app Android registrate. Il file `google-services.json` (identico per le due app, non segreto) è in `mobile/<app>/android/app/`. Manca, per accendere le notifiche: la chiave dell'account di servizio su Vercel (`FIREBASE_SERVICE_ACCOUNT`, Sensitive) (poi Redeploy). Non serve altro: il sito controlla da solo, a ogni richiesta, se la chiave c'è (`nativePushReady`). Per iPhone, più avanti: registrare le app iOS e caricare la chiave APNs.

## Da fare, in ordine
1. **Provare le APK** su un telefono Android (scaricarle da GitHub → Actions → App Android → Artifacts, oppure dai file mandati in chat). Serve permettere «installa app sconosciute». Ogni APK di prova va disinstallata prima di installarne una nuova.
2. **Firebase** (gratis, account Google): creare il progetto «Grand Route», aggiungere due app Android (`it.grandroute.pro`,
   `it.grandroute.viaggi`) e, quando ci sarà l'account Apple, due app iOS. Scaricare i due `google-services.json` e metterli
   nei segreti GitHub `GOOGLE_SERVICES_JSON_PRO` e `GOOGLE_SERVICES_JSON_VIAGGI`. Creare un «account di servizio» con il
   ruolo per Firebase Cloud Messaging e mettere il suo JSON su Vercel come `FIREBASE_SERVICE_ACCOUNT` (Secret). Poi
   `NEXT_PUBLIC_NATIVE_PUSH` = `1` (Config) e Redeploy.
3. **Google Play Console** (25 $ una volta): creare le due app, la chiave di caricamento (keystore) e i suoi quattro segreti
   su GitHub, schede dello store (testi, schermate, icona 512, immagine 1024×500), «Sicurezza dei dati», informativa privacy.
   Prima pubblicazione in «test interno».
4. **Eliminazione dell'account dall'app** (richiesta da Google e Apple): FATTA (migrazione 0092), in «Sicurezza e accesso» → «Elimina l'account». Per la scheda di Google Play serve anche un indirizzo web per chiedere l'eliminazione: https://pro.grandroute.it/sicurezza#elimina (o viaggi.).
5. **App Store** (99 $/anno, meglio con partita IVA): certificati, profili, capacità «Push Notifications», chiave APNs da
   caricare su Firebase; costruzione su un Mac o su GitHub con un runner macOS. Apple rifiuta le app che sono «solo un
   sito»: notifiche native e fotocamera sono le funzioni che lo evitano.
6. **Google Play:** guida completa, testi e risposte ai moduli in `docs/GOOGLE-PLAY.md` (07/12).
7. **Fatto (07/12):** condivisione nativa (`@capacitor/share`), file creati dalla pagina salvati/aperti con le app del telefono (`@capacitor/filesystem` + `src/lib/nativeShare.ts`), download dei file del sito nella cartella Download e stampa/PDF con la stampa di Android (`MainActivity.java`, interfaccia `GrandRouteAndroid`), posizione nell'app clienti, App Links per `viaggi.grandroute.it/t/…` (`src/app/.well-known/assetlinks.json`, impronte in `ANDROID_SHA256_VIAGGI`). Per iPhone: Universal Links ancora da fare.

## Comandi (per chi sviluppa)
```bash
cd mobile && npm ci                       # serve Node 24
cd pro && npx cap sync                    # dopo ogni modifica a capacitor.config.json o ai pacchetti
cd android && ./gradlew assembleDebug     # APK di prova (serve l'Android SDK)
npx capacitor-assets generate --android --ios   # rigenera icone e schermata d'avvio da assets/
```
