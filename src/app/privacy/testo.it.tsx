import Link from "next/link";

// Testo italiano: è quello che vale. Quando cambia, aggiornare anche testo.en.tsx e la data in privacy.texts.ts.
export default function PrivacyIt() {
  return (
    <div className="flex flex-col gap-5 text-sm leading-relaxed text-slate-600">
      <section>
        <h2 className="mb-1 font-semibold text-slate-800">1. Titolare del trattamento</h2>
        <p>
          Il titolare del trattamento dei dati raccolti tramite la piattaforma Grand Route
          (il &quot;Servizio&quot;) è Gabriele Rossi. Per qualsiasi richiesta relativa al trattamento dei
          dati personali è possibile scrivere a{" "}
          <a href="mailto:privacy@grandroute.it" className="font-medium text-gr-primary hover:underline">
            privacy@grandroute.it
          </a>
          .
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">2. Che cos&apos;è Grand Route</h2>
        <p>
          Grand Route è un gestionale che permette ad agenzie di viaggio e organizzatori
          indipendenti (gli &quot;Utenti Agenzia&quot;) di creare itinerari di viaggio e condividerli con
          i propri clienti (i &quot;Clienti&quot;), i quali possono consultarli tramite un&apos;area
          dedicata o un link pubblico.
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">3. Dati raccolti e finalità</h2>
        <p className="mb-2">Raccogliamo e trattiamo le seguenti categorie di dati:</p>
        <ul className="ml-4 list-disc space-y-1">
          <li>
            <strong>Dati di account:</strong> nome, cognome, indirizzo email e password (salvata in
            forma cifrata), necessari per creare e gestire l&apos;account e autenticarsi.
          </li>
          <li>
            <strong>Dati di profilo agenzia:</strong> nome dell&apos;agenzia, logo, colore del
            marchio, termini e condizioni personalizzati, inseriti volontariamente dall&apos;Utente
            Agenzia per personalizzare gli itinerari condivisi con i propri Clienti.
          </li>
          <li>
            <strong>Dati dei viaggi e degli itinerari:</strong> destinazioni, date, attività,
            documenti di viaggio, foto e note inserite dall&apos;Utente Agenzia per costruire
            l&apos;itinerario di un Cliente.
          </li>
          <li>
            <strong>Dati anagrafici dei Clienti</strong>, inseriti dall&apos;Utente Agenzia per la
            gestione della pratica di viaggio: data e luogo di nascita, nazionalità, codice
            fiscale, indirizzo di residenza, numero e scadenza di documenti d&apos;identità
            (carta d&apos;identità, passaporto). Questi dati, per la loro natura sensibile, sono
            conservati <strong>cifrati</strong> nel nostro database (cifratura AES-256) e non sono
            mai leggibili in chiaro da chi dovesse accedere direttamente ai sistemi di
            archiviazione.
          </li>
          <li>
            <strong>Contenuti della Community:</strong> recensioni, domande, messaggi, commenti, voti,
            «mi piace» e foto che i professionisti pubblicano nei gruppi, insieme al nome dell&apos;agenzia e al
            logo mostrati come autore, e le segnalazioni inviate ai responsabili dei gruppi. I contenuti
            dei gruppi aperti sono visibili a tutti i professionisti registrati; quelli dei gruppi privati
            solo ai membri. Non sono visibili ai Clienti né al pubblico. Chiediamo di non inserirvi dati
            personali dei Clienti.
          </li>
          <li>
            <strong>Preferenze e notifiche:</strong> iscrizione alle notifiche sul dispositivo e
            preferenze di invio (promemoria di viaggio, Community, messaggi automatici ai Clienti), che si
            possono disattivare in ogni momento.
          </li>
          <li>
            <strong>Archivio di Zefiro e fornitori:</strong> domande frequenti scritte dall&apos;agenzia,
            risposte generali già date dall&apos;assistente (senza dati dei singoli clienti), rubrica dei
            fornitori e schede paese personalizzate; l&apos;agenzia può modificarli ed eliminarli.
          </li>
          <li>
            <strong>Riconferme ai fornitori:</strong> quando l&apos;agenzia manda una riconferma dal sito conserviamo
            l&apos;indirizzo del fornitore, i servizi richiesti e il testo della sua risposta (non gli allegati), che
            vede solo l&apos;agenzia e di cui riceve una copia per email. Un controllo automatico, senza intelligenza artificiale,
            segna il servizio come riconfermato quando la risposta è una conferma chiara. Richieste e risposte si
            cancellano dopo 12 mesi.
          </li>
          <li>
            <strong>Domande e idee sul funzionamento del sito:</strong> le domande che fai a Zefiro su come
            funziona Grand Route e le idee che ci mandi, con il tuo nome, la pagina da cui scrivi e la data. Le
            legge il team di Grand Route per risponderti e per capire cosa migliorare; la risposta ti arriva per
            email, con una notifica e in «Le mie domande». Una risposta può diventare una di quelle che Zefiro dà a
            tutti, scritta in modo generico e senza i tuoi dati.
          </li>
          <li>
            <strong>Zefiro che impara dai professionisti:</strong> ricorda per la singola persona il suo modo di chiedere, gli
            elenchi che chiede spesso e il saluto e la chiusura delle sue email, senza nomi, numeri o indirizzi. Le frasi che
            non capisce arrivano a Grand Route con le sole parole comuni, senza dire chi le ha scritte, per insegnargliele:
            questa parte è attiva dopo un avviso. Tutte e due si spengono quando si vuole in «Colori e il tuo gestionale»,
            dove si cancella anche ciò che ha imparato.
          </li>
          <li>
            <strong>Viaggiatori privati e richieste alle agenzie:</strong> chi usa Grand Route senza
            agenzia salva nel proprio account i suoi viaggi, la lista della valigia, le persone e le spese
            del viaggio, foto e diario. Questi dati sono visibili solo a lui. Se sceglie di mandare un
            viaggio a un&apos;agenzia dell&apos;elenco, spuntando il consenso, all&apos;agenzia arrivano il
            nome, il contatto indicato e una copia dell&apos;itinerario (non spese, valigia, foto o
            diario): da quel momento l&apos;agenzia li tratta come titolare. Il link di condivisione di un
            viaggio mostra solo il programma e si può spegnere in qualsiasi momento.
          </li>
          <li>
            <strong>Dati tecnici:</strong> indirizzo IP, log di accesso ed errori applicativi,
            raccolti automaticamente per garantire sicurezza e stabilità del Servizio. Usiamo solo cookie
            tecnici: quelli della sessione di accesso, quello della lingua e, nell&apos;area clienti, uno che
            ricorda per un anno l&apos;email di chi si è già registrato da quel dispositivo, per proporgli subito
            l&apos;accesso. Si cancella con «Crea l&apos;account» nella pagina d&apos;ingresso o dalle
            impostazioni del browser.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">4. Base giuridica del trattamento</h2>
        <p>
          Il trattamento si fonda sull&apos;esecuzione del contratto di utilizzo del Servizio
          (art. 6.1.b GDPR) per i dati di account e di profilo, e sul legittimo interesse del
          Titolare a garantire sicurezza e funzionamento del Servizio per i dati tecnici e a migliorare Zefiro
          con le frasi che non capisce, a cui ci si può opporre spegnendo la funzione. I dati
          anagrafici dei Clienti sono trattati dall&apos;Utente Agenzia in qualità di autonomo
          titolare del trattamento nei confronti dei propri Clienti (si veda la sezione 8 dei{" "}
          <Link href="/termini" className="font-medium text-gr-primary hover:underline">
            Termini di Servizio
          </Link>
          ); Grand Route agisce, per tali dati, come responsabile del trattamento ai sensi
          dell&apos;art. 28 GDPR, limitandosi a fornire l&apos;infrastruttura tecnica necessaria.
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">5. Conservazione dei dati</h2>
        <p>
          I dati sono conservati per tutta la durata dell&apos;account e, dopo la sua eventuale
          chiusura, per il tempo necessario ad adempiere a obblighi legali o a far valere diritti
          in sede giudiziaria, e comunque non oltre 10 anni, salvo richiesta di cancellazione
          anticipata. I contenuti pubblicati nella Community possono essere eliminati dall&apos;autore in
          ogni momento; quelli di un gruppo vengono eliminati insieme al gruppo, mentre i post di un
          account chiuso vengono cancellati con l&apos;account.
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">6. Soggetti terzi che trattano i dati</h2>
        <p className="mb-2">
          Per il funzionamento del Servizio ci appoggiamo ai seguenti fornitori, che trattano i
          dati per nostro conto in qualità di responsabili del trattamento:
        </p>
        <ul className="ml-4 list-disc space-y-1">
          <li>
            <strong>Supabase</strong> — hosting del database e dei file (documenti, foto, loghi).
          </li>
          <li>
            <strong>Vercel</strong> — hosting dell&apos;applicazione web.
          </li>
          <li>
            <strong>Resend</strong> — invio delle email transazionali (conferma registrazione,
            recupero password) e, se l&apos;agenzia manda le riconferme dal sito, invio delle richieste ai suoi fornitori e
            ricezione delle loro risposte.
          </li>
          <li>
            <strong>Google (Gmail)</strong> — solo se un professionista collega la propria casella Gmail: riceve le email che
            scrive con Zefiro e che sceglie di inviare. Chiediamo a Google soltanto il permesso di inviare e l&apos;indirizzo
            della casella: non possiamo leggere la posta. Conserviamo l&apos;indirizzo e la chiave di collegamento, cifrata, fino a
            quando si preme «Scollega»; il testo delle email non viene conservato. L&apos;uso delle informazioni ricevute dalle API
            di Google rispetta la{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" className="font-medium text-gr-primary hover:underline">
              Google API Services User Data Policy
            </a>
            , compresi i requisiti di «Limited Use»: non le usiamo per pubblicità né per addestrare l&apos;AI e non le cediamo a terzi.
          </li>
          <li>
            <strong>Anthropic</strong> — elaborazione delle richieste all&apos;assistente Zefiro (ad
            esempio i testi degli itinerari, le richieste dei clienti e i listini che l&apos;agenzia
            sceglie di sottoporgli, le domande che i clienti rivolgono a Zefiro sul proprio viaggio e quelle sul
            funzionamento del sito). Quando
            si usa Zefiro, solo il testo necessario alla richiesta e i dati del viaggio che il cliente può già
            vedere vengono inviati per l&apos;elaborazione. Se un&apos;agenzia fa a Zefiro una domanda libera dalla
            barra «Cosa vuoi fare?» (le risposte con la stellina), possono essere inviati anche nome, telefono ed
            email dei clienti e dei fornitori e i dati dei viaggi necessari alla risposta; codice fiscale,
            documenti, date di nascita e indirizzi non vengono mai inviati. Se gli si chiede di cercare su internet, viene
            inviata solo la domanda scritta; la domanda resta nella cronologia di chi l&apos;ha fatta, che la vede solo lui o lei, per 30
            giorni o finché non la cancella. Una risposta approvata resta, con la sua domanda e le eventuali correzioni, nella memoria
            dell&apos;agenzia finché non la toglie; quando viene richiesta dopo più di 30 giorni, domanda e risposta possono essere inviate di
            nuovo per controllare che sia ancora valida.
          </li>
          <li>
            <strong>OpenStreetMap (Overpass)</strong> — ricerca di luoghi vicini (farmacie, bancomat, ristoranti)
            quando il cliente la chiede a Zefiro. Riceve soltanto coordinate approssimate (circa 100 metri) e il tipo
            di luogo cercato: la posizione del cliente non viene salvata.
          </li>
          <li>
            <strong>Wikimedia Commons</strong> — fotografie pubbliche mostrate nelle schede paese e, quando
            l&apos;agenzia le sceglie, nelle attività dei viaggi. Non riceve dati degli utenti oltre a quelli
            tecnici di una normale visita.
          </li>
          <li>
            <strong>Unsplash</strong> — fotografie delle attività dei viaggi proposte da Zefiro all&apos;agenzia. Per
            cercarle riceve soltanto i nomi dei luoghi (per esempio «Petra» o «Colosseo»), nessun dato personale;
            le foto vengono mostrate direttamente dai server di Unsplash, che ricevono quindi i dati tecnici di una
            normale visita (come l&apos;indirizzo IP).
          </li>
          <li>
            <strong>NASA GIBS</strong> — immagini satellitari della mappa del percorso. Riceve soltanto i dati
            tecnici di una normale visita.
          </li>
          <li>
            <strong>Open-Meteo</strong> — previsioni del tempo nell&apos;area clienti. Riceve
            soltanto il nome della località di destinazione, nessun dato personale.
          </li>
          <li>
            <strong>Servizi di notifica del browser</strong> — consegnano le notifiche push al
            dispositivo di chi le ha attivate (il contenuto è limitato al testo della notifica).
          </li>
          <li>
            <strong>Sentry</strong> — monitoraggio tecnico degli errori applicativi, per garantire
            la stabilità del Servizio.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">7. Misure di sicurezza</h2>
        <p>
          Adottiamo misure tecniche e organizzative adeguate a proteggere i dati, tra cui: cifratura
          dei dati sensibili dei Clienti nel database, cifratura delle comunicazioni (HTTPS/TLS),
          controllo degli accessi basato su autenticazione e autorizzazione a livello di riga
          (Row Level Security), header di sicurezza HTTP e monitoraggio degli errori applicativi.
        </p>
      </section>

      <section id="elimina-account" className="scroll-mt-6">
        <h2 className="mb-1 font-semibold text-slate-800">8. Diritti dell&apos;interessato</h2>
        <p>
          In qualsiasi momento è possibile esercitare i diritti previsti dagli artt. 15-22 GDPR:
          accesso, rettifica, cancellazione, limitazione, portabilità e opposizione al trattamento,
          scrivendo a{" "}
          <a href="mailto:privacy@grandroute.it" className="font-medium text-gr-primary hover:underline">
            privacy@grandroute.it
          </a>
          . L&apos;account si può eliminare in ogni momento dal sito o dall&apos;app, in «Sicurezza e accesso» → «Elimina
          l&apos;account» (anche dalle app Grand Route e Grand Route Pro), oppure chiederlo scrivendo a privacy@grandroute.it dall&apos;indirizzo email dell&apos;account: per clienti e viaggiatori la cancellazione è immediata; per i professionisti avviene entro 30 giorni,
          conservando solo ordini e fatture con i partner, resi anonimi, per gli obblighi di legge. È inoltre possibile presentare reclamo al Garante per la protezione dei dati
          personali (
          <a
            href="https://www.garanteprivacy.it"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-gr-primary hover:underline"
          >
            www.garanteprivacy.it
          </a>
          ).
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">9. Minori</h2>
        <p>
          Il Servizio non è destinato a minori di 16 anni per la creazione di un account. I dati
          di minori eventualmente presenti negli itinerari (es. figli in viaggio) sono inseriti e
          gestiti sotto la responsabilità dell&apos;Utente Agenzia e, se applicabile, con il
          consenso di chi esercita la responsabilità genitoriale.
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">10. Modifiche alla presente informativa</h2>
        <p>
          Questa informativa può essere aggiornata nel tempo. In caso di modifiche sostanziali, gli
          Utenti saranno informati tramite il Servizio o via email.
        </p>
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-slate-800">11. Rete professionale del turismo</h2>
        <p>
          Chi si iscrive alla Rete fornisce i dati della propria attività (nome, partita IVA o equivalente,
          indirizzo, telefono, licenze e assicurazioni) per essere verificato, fatturato e, dopo la verifica,
          presentato nell&apos;elenco. Nell&apos;elenco compaiono solo nome dell&apos;attività, città e paese,
          presentazione, paesi, lingue e specializzazioni, mai email, telefono o dati fiscali; i recapiti sono
          visibili solo a chi riceve una richiesta di contatto da quella persona. Le valutazioni sono anonime:
          conserviamo chi ha votato solo per evitare voti doppi e non lo mostriamo a nessuno, nemmeno al valutato.
          Per le statistiche del professionista contiamo quante persone hanno visto la sua scheda (una per giorno, senza mostrare chi). Per il promemoria di riconferma, su scelta del fornitore, inviamo all&apos;agenzia un&apos;email con i servizi del giorno dopo, a nome del fornitore. Gli impegni scritti nel calendario (giorni non disponibili e note) sono privati e li vede solo chi li ha scritti; se il fornitore lo sceglie, i soli giorni non disponibili (ed eventualmente già impegnati) sono visibili ai partner con collaborazione attiva, senza motivi, note, clienti o luoghi. Il profilo si può nascondere in ogni momento e, alla chiusura dell&apos;account, viene cancellato.
          La base giuridica è l&apos;esecuzione del contratto di iscrizione (art. 6.1.b GDPR).
        </p>
      </section>
    </div>
  );
}
