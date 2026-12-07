# Pubblicare le app su Google Play — guida passo passo

Due app, stesso account Google Play:

| App | Nome nello store | Identificativo | Apre |
|---|---|---|---|
| Clienti e viaggiatori | **Grand Route** | `it.grandroute.viaggi` | viaggi.grandroute.it |
| Professionisti | **Grand Route Pro** | `it.grandroute.pro` | pro.grandroute.it |

**Archivio di tutto il materiale** (immagini, video, presentazioni, ricerca di mercato, foto, Zefiro): ramo
[`archivio-marketing`](https://github.com/Gabryrossi2004/Grand-Route/tree/archivio-marketing).

**Già pronto:** codice delle app, firma, testi, immagini 1024×500, icone 512, screenshot, video, risposte ai moduli di Google (qui sotto).
**Da fare a mano (serve la tua identità o il tuo telefono):** account Play Console, 4 segreti su GitHub,
i due account di prova, i 12 tester.

---

## 1. L'account sviluppatore (una volta sola)
1. Vai su **play.google.com/console** con il tuo account Google → **Crea account** → tipo **Personale** (con la partita
   IVA più avanti si può passare a un account «Organizzazione»).
2. Paghi **25 $** una volta sola e verifichi l'identità con un documento. Google chiede anche di confermare di avere un
   telefono Android: installi l'app **Google Play Console** sul telefono e accedi con lo stesso account.
3. Ci vogliono da qualche ora a qualche giorno per la verifica.

> Nome dello sviluppatore mostrato nello store: con l'account personale è il tuo nome (lo puoi cambiare nel «nome
> visualizzato dello sviluppatore», es. «Grand Route»); l'indirizzo di casa non viene mostrato se non vendi nulla nell'app.

## 2. La chiave di firma su GitHub (una volta sola)
Ti ho mandato due file: `grandroute-upload.jks` (la chiave) e `SEGRETI-GITHUB.txt` (i valori).
1. **Salvali in un posto sicuro** (gestore di password, Google Drive personale, chiavetta). Servono per ogni aggiornamento.
   Se si perdono, Google permette di sostituirli, ma ci vogliono giorni.
2. GitHub → repository **Grand-Route** → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
   Crea i 4 segreti scritti nel file (`ANDROID_KEY_ALIAS`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD`,
   `ANDROID_KEYSTORE_BASE64`), copiando ogni valore per intero.
3. GitHub → **Actions** → **App Android** → **Run workflow**. Dopo circa 10 minuti, in fondo alla pagina dell'esecuzione,
   in «Artifacts» trovi **grand-route-viaggi-google-play-aab** e **grand-route-pro-google-play-aab**: scaricali e
   scompattali, dentro c'è il file `app-release.aab` da caricare su Google Play.

Ogni volta che si costruisce di nuovo, il numero di versione sale da solo (Google lo vuole sempre più alto).

## 3. Creare le due app nella Play Console
**Crea app** → nome (`Grand Route` / `Grand Route Pro`) → lingua predefinita **Italiano** → **App** → **Gratuita** →
spunta le due dichiarazioni → **Crea**. Ripeti per la seconda app.

## 4. «Contenuti dell'app» (menu a sinistra → Norme → Contenuti dell'app)
Le risposte sono uguali per le due app, salvo dove indicato.

- **Norme sulla privacy:** `https://grandroute.it/privacy`
- **Accesso all'app:** «Tutte o alcune funzionalità sono limitate» → aggiungi le istruzioni e l'account di prova
  (vedi il punto 7). Testo da incollare:
  - Grand Route: *«Accedi con l'email e la password indicate. L'account viaggiatore ha già un viaggio di esempio:
    apri "Viaggi" per il programma, "Agenzie" per la vetrina, "Mappamondo" per foto e diario.»*
  - Grand Route Pro: *«L'app è riservata alle agenzie di viaggio e ai professionisti del turismo (registrazione su
    invito). Accedi con l'email e la password indicate: l'agenzia di prova ha già un cliente e un viaggio di esempio.»*
- **Annunci:** No, l'app non contiene annunci.
- **Classificazione dei contenuti:** email `privacy@grandroute.it` → categoria **«Tutte le altre app»** (non giochi) →
  violenza, sesso, linguaggio, droghe, gioco d'azzardo: **No** a tutto → «Gli utenti possono interagire o scambiarsi
  contenuti?» **Sì** (chat con l'agenzia; per Pro anche Community) → «Condivide la posizione con altri utenti?» **No** →
  «Acquisti digitali?» **No** → «Browser web o motore di ricerca?» **No**. Risultato atteso: PEGI 3 / per tutti.
- **Pubblico di destinazione:** solo **18 anni e oltre**. «L'app potrebbe attirare i bambini?» **No**.
- **App di notizie:** No. **App governativa:** No. **Funzionalità finanziarie:** «Nessuna». **Salute:** «Nessuna».
- **ID pubblicità:** No, l'app non usa l'ID pubblicità.
- **Eliminazione dell'account:** «Sì, gli utenti possono creare un account» → link:
  `https://grandroute.it/privacy#elimina-account` (spiega come eliminarlo dall'app o via email). Dati che restano dopo
  la cancellazione: solo per Pro, ordini e fatture resi anonimi per obblighi di legge.

### Sicurezza dei dati
Domande generali: **Raccogli o condividi dati?** Sì. **Dati criptati in transito?** Sì. **Gli utenti possono chiedere
l'eliminazione?** Sì. **Condivisione con terze parti:** No (i fornitori che lavorano per noi, come hosting e
notifiche, e i dati che l'utente manda lui stesso a un'agenzia non contano come «condivisione» per Google).

Tipi di dati raccolti (per ognuno: **raccolto: sì · condiviso: no · obbligatorio salvo dove indicato «facoltativo»**;
scopo: **Funzionalità dell'app** e **Gestione dell'account**):

| Categoria Google | Dato | Grand Route | Grand Route Pro |
|---|---|---|---|
| Informazioni personali | Nome | ✓ | ✓ |
| Informazioni personali | Indirizzo email | ✓ | ✓ |
| Informazioni personali | Numero di telefono | ✓ facoltativo | ✓ facoltativo |
| Informazioni personali | Indirizzo | ✓ facoltativo | ✓ facoltativo |
| Informazioni personali | Altre info (date di nascita, documenti di viaggio dei clienti) | ✓ facoltativo | ✓ facoltativo |
| Informazioni finanziarie | Altre info finanziarie (spese di viaggio; per Pro fatture e ordini) | ✓ facoltativo | ✓ facoltativo |
| Posizione | Posizione approssimativa e precisa (solo quando l'utente la chiede, non salvata: «trattati in modo temporaneo») | ✓ facoltativo | — |
| Messaggi | Altri messaggi nell'app (chat con l'agenzia, Community) | ✓ facoltativo | ✓ facoltativo |
| Foto e video | Foto | ✓ facoltativo | ✓ facoltativo |
| File e documenti | File e documenti (biglietti, voucher, documenti) | ✓ facoltativo | ✓ facoltativo |
| Informazioni e prestazioni dell'app | Log degli arresti anomali, Diagnostica (Sentry) | ✓ | ✓ |
| Dispositivo o altri ID | ID dispositivo (codice per le notifiche) | ✓ facoltativo | ✓ facoltativo |

Per i log e la diagnostica lo scopo è **Analisi** (per trovare gli errori), non pubblicità.

## 5. La scheda dello store (menu → Crescita → Presenza nello store → Scheda dello store principale)

Immagini (te le ho mandate): **icona 512×512** (`icona-viaggi-512.png` / `icona-pro-512.png`) e **immagine in evidenza
1024×500** (`immagine-in-evidenza-viaggi-1024x500.png` / `immagine-in-evidenza-pro-1024x500.png`).

**Screenshot del telefono (da 2 a 8):** già pronti, 1080×1920: foto vere di paesaggi come sfondo, schermate vere
dell'app con dati di esempio e Zefiro in primo piano. Si caricano nell'ordine del numero nel nome del file.
- Grand Route (7): `grand-route-1-zefiro` … `grand-route-7-costumi` (Zefiro, chat con Zefiro, programma, agenzie, spese,
  valigia, i costumi di Zefiro).
- Grand Route Pro (7): `grand-route-pro-1-genera` … `grand-route-pro-7-clienti` (itinerario con Zefiro, briefing,
  dashboard, viaggio da mandare, itinerario, richieste, app del cliente).
Le foto dei paesaggi sono libere da diritti (CC0, da Wikimedia Commons; elenco in `CREDITI-FOTO.txt`, insieme alle immagini);
nomi e dati nelle schermate sono inventati.

**Video promozionale (facoltativo, consigliato):** `grand-route-video-1920x1080.mp4`, 45 secondi, senza audio.
Google Play accetta solo un link YouTube: caricalo su YouTube (visibilità **Pubblico** o **Non in elenco**, senza
pubblicità), aggiungi se vuoi una musica gratuita dalla Libreria audio di YouTube Studio, poi incolla il link in
**Scheda dello store → Video**. Lo stesso video va bene per tutte e due le app.

**Categoria:** Grand Route → **Viaggi e info locali** · Grand Route Pro → **Affari**.
**Email di contatto:** `privacy@grandroute.it` (o un indirizzo di assistenza, se ne crei uno). **Sito:** `https://grandroute.it`.

### Grand Route — testi
**Nome (max 30):** `Grand Route`

**Descrizione breve (max 80):**
`Il tuo viaggio sempre con te: programma, documenti offline, spese e agenzie.`

**Descrizione completa:**
```
Grand Route è l'app per chi viaggia: con la tua agenzia di fiducia oppure da solo.

VIAGGI CON UN'AGENZIA?
Ritrovi tutto il viaggio che l'agenzia ha preparato per te:
• il programma giorno per giorno, con orari, luoghi e mappe;
• biglietti, voucher e documenti, consultabili anche senza rete;
• la chat con l'agenzia e un pulsante per le emergenze durante il viaggio;
• le notifiche quando l'agenzia aggiorna qualcosa;
• Zefiro, l'assistente che risponde alle domande sul tuo viaggio.

TI ORGANIZZI DA SOLO?
• crea il tuo viaggio e costruisci l'itinerario giorno per giorno;
• la valigia: una lista da spuntare, preparata in base alla destinazione;
• le spese di gruppo: chi ha pagato, quanto spetta a ciascuno, il budget;
• condividi il programma con gli amici con un link.

LE AGENZIE DI GRAND ROUTE
Hai in mente solo il paese? Sfoglia le agenzie con foto, specialità e posizione e chiedi un preventivo: un esperto
disegna il viaggio su misura per te. Puoi dare l'esclusiva per 7 giorni a un'agenzia o confrontarne fino a tre.

IL TUO MAPPAMONDO
Colora i paesi che hai visitato, raccogli le foto e scrivi il diario dei tuoi viaggi.

I tuoi dati restano tuoi: puoi eliminare l'account in ogni momento dall'app.
```

### Grand Route Pro — testi
**Nome (max 30):** `Grand Route Pro`

**Descrizione breve (max 80):**
`Il gestionale per agenzie di viaggio: clienti, viaggi, itinerari e operativo.`

**Descrizione completa:**
```
Grand Route Pro è il gestionale per agenzie di viaggio, tour operator e professionisti del turismo. L'accesso è su
invito.

TUTTO IL LAVORO DELL'AGENZIA, ANCHE DAL TELEFONO
• Clienti: schede complete, documenti, preferenze, famiglie e gruppi.
• Viaggi: itinerario giorno per giorno, servizi, documenti e link per il cliente.
• Operativo: i servizi del giorno, le riconferme con i fornitori, l'esportazione in Excel.
• Fornitori e partner: guide, autisti, strutture ed esperienze, con la Community di Grand Route.
• Posta, calendario, ordini e fatture.
• Team: colleghi con ruoli e permessi.
• Zefiro, l'assistente che aiuta a preparare itinerari e risposte.

I TUOI CLIENTI HANNO L'APP GRAND ROUTE
Il cliente ritrova sul telefono il viaggio che hai preparato, con i documenti anche offline, la chat con te e le
notifiche. Dalla vetrina delle agenzie arrivano anche nuove richieste di preventivo da viaggiatori.

NOTIFICHE
Nuove richieste, messaggi dei clienti e promemoria arrivano direttamente sul telefono.
```

## 6. Il test chiuso (obbligatorio: 12 tester per 14 giorni, per ciascuna app)
1. Menu → **Test e rilascio** → **Test** → **Test chiuso** → **Crea traccia** (o usa «Closed testing - Alpha»).
2. **Tester** → **Crea elenco email** → incolla gli indirizzi Gmail dei 12 (o più) tester, uno per riga. Usa lo stesso
   elenco per le due app: così bastano le stesse persone.
3. **Paesi:** Italia. **Crea release** → carica `app-release.aab` → note di rilascio: «Prima versione di prova» →
   **Avanti** → **Salva e pubblica**. Google controlla la release (da qualche ora a qualche giorno).
4. Copia il **link per i tester** (in «Tester» → «Come partecipano i tester») e mandalo ai 12. Ognuno lo apre dal
   telefono Android, tocca **Diventa tester**, poi **Scarica su Google Play**.
5. I 14 giorni contano da quando almeno 12 persone sono iscritte. Chiedi di aprire l'app ogni tanto e di dirti cosa non
   va: alla fine Google chiede com'è andato il test (cosa hanno provato i tester, cosa hai corretto).
6. Dopo 14 giorni: **Dashboard** → **Richiedi l'accesso alla produzione** → rispondi alle domande → dopo l'ok si
   pubblica in **Produzione**.

## 7. Gli account di prova per Google
Servono due account veri, solo per i controlli di Google (mai dati di clienti veri):
- **Viaggiatore:** dall'app Grand Route → registrati come viaggiatore con un indirizzo tuo (es. un alias Gmail come
  `tuonome+googleplay@gmail.com`), crea un viaggio di esempio (es. «Giappone in 10 giorni») con 2-3 giorni di programma
  e qualche voce in Valigia e Spese.
- **Agenzia:** da Amministrazione manda un invito a un secondo indirizzo tuo (es. `tuonome+googleplaypro@gmail.com`),
  completa la registrazione e fai il giro di Zefiro scegliendo alla fine **«Tengo gli esempi»** (restano un cliente e un
  viaggio di esempio).
- **Non attivare la verifica in due passaggi** su questi due account (Google non può ricevere i codici). Metti email e
  password nel modulo «Accesso all'app»: le vede solo Google.

## 8. Dopo la prima pubblicazione: i link che aprono l'app
Dopo aver caricato la prima volta l'app Grand Route, Google crea la sua «chiave di firma dell'app».
1. Play Console → app **Grand Route** → **Test e rilascio** → **Configurazione** → **Integrità dell'app** → scheda
   **Firma dell'app** → copia l'**impronta del certificato SHA-256** della «chiave di firma dell'app».
2. Vercel → progetto → **Settings** → **Environment Variables** → `ANDROID_SHA256_VIAGGI` = quell'impronta, poi una
   virgola, poi l'impronta della chiave di caricamento (è in fondo a `SEGRETI-GITHUB.txt`) → **Redeploy**.
3. Da quel momento i link dei viaggi condivisi (`viaggi.grandroute.it/t/…`) si aprono direttamente nell'app per chi l'ha
   installata. Controllo: `https://viaggi.grandroute.it/.well-known/assetlinks.json` deve mostrare l'impronta.
4. Quando l'app è in produzione: su Vercel `PLAY_STORE_URL_VIAGGI` =
   `https://play.google.com/store/apps/details?id=it.grandroute.viaggi` → Redeploy. Il banner «Scarica l'app» nei viaggi
   condivisi porterà allo store.

## Cosa fa l'app in più rispetto al sito (utile se Google chiede «perché è un'app»)
Notifiche native, apertura dei link dei viaggi condivisi nell'app, condivisione con il menu del telefono (WhatsApp,
Telegram…), documenti salvati e aperti senza rete con l'app giusta del telefono, download dei file nella cartella
Download, stampa e «Salva come PDF» con la stampa di Android, fotocamera per i documenti, posizione per il mappamondo e i
consigli di Zefiro, tasto Indietro che torna alla pagina precedente.
