import type { Section } from "./guide.types";

// Guida all'uso del gestionale, in italiano
export const sections: Section[] = [
  {
    id: "impostazioni",
    title: "1. Impostazioni iniziali",
    intro:
      "La prima volta, prima di creare viaggi, conviene configurare l'agenzia: queste informazioni vengono riusate automaticamente ovunque.",
    steps: [
      {
        id: "funzioni",
        title: "Le funzioni del gestionale: agenzia o tour operator",
        body: (
          <>
            Al primo accesso tutte le funzioni sono accese. Da <strong>Impostazioni → Funzioni del gestionale</strong> (anche dal
            menu Account) scegli cosa usa la tua attività. La scelta rapida <strong>Agenzia di viaggi</strong> spegne l&apos;Operativo
            con le riconferme servizio per servizio e fa partire gli itinerari nuovi «per giornata intera»; <strong>Tour operator</strong>{" "}
            tiene tutto acceso, con gli itinerari «per attività». Poi puoi accendere o spegnere le singole funzioni (Operativo, Rete
            Partner, rubrica dei fornitori, Atlante, Libreria, Bacheca della Community) e premere <strong>Salva le funzioni</strong>.
            Una funzione spenta sparisce dal menu, dalla Home e dal giro guidato, ma i dati restano: se apri la pagina da un link
            (un&apos;email o una notifica) la trovi lo stesso, con un avviso per riaccenderla. La scelta la fa un titolare e vale per
            tutto il team.
          </>
        ),
      },
      {
        id: "colori",
        title: "I colori dell'agenzia",
        body: (
          <>
            Da <strong>Account → Colori e il tuo gestionale</strong> (o da Impostazioni) un titolare sceglie il <strong>tema</strong>:
            Grand Route, Notte, Oceano, Indaco, Ardesia, Petrolio, Smeraldo, Salvia, Oliva, Terracotta, Bordeaux o Prugna. Il tema colora il
            gestionale per tutto il team e, con il suo colore principale, anche le pagine che ricevono i clienti (pagina del viaggio, area
            clienti, PDF). Lo <strong>sfondo</strong> (Sabbia, caldo, o Bianco, più essenziale) vale solo per il gestionale. L&apos;anteprima
            cambia subito; poi premi <strong>Salva i colori</strong>. Se un colore è troppo chiaro per leggere bene le scritte, Grand Route lo
            scurisce un po&apos; da solo.
          </>
        ),
      },
      {
        id: "il-tuo-gestionale",
        title: "Il tuo gestionale: vista compatta, menu, pagina di partenza e lingua",
        body: (
          <>
            Da <strong>Account → Colori e il tuo gestionale</strong> (o da Impostazioni) ognuno sceglie per sé, senza cambiare nulla
            per i colleghi: la <strong>vista compatta</strong> (meno spazio vuoto, più righe per schermata: la vedi subito in anteprima),
            l&apos;<strong>ordine del menu</strong> in alto (con le frecce; Account resta in fondo) e la <strong>pagina di partenza</strong>,
            cioè quella che si apre dopo l&apos;accesso (Home, Viaggi, Preventivi, Operativo, Messaggi, Clienti o Posta). Qui scegli anche la{" "}
            <strong>lingua</strong> del gestionale, italiano o inglese: vale solo per te e ti segue anche su un altro computer; in
            inglese ricevi anche le email e le notifiche automatiche. I viaggi e i documenti per i clienti restano nella loro lingua.
            Premi <strong>Salva le mie scelte</strong>.
          </>
        ),
      },
      {
        id: "profilo",
        title: "Nome agenzia, colore e logo",
        body: (
          <>
            Da <strong>Impostazioni</strong> (menu in alto) imposta il nome che vedrà il cliente e carica il tuo logo; il colore lo scegli
            con il tema in <strong>Colori dell&apos;agenzia</strong>. Qui scegli anche se operi come privato o come agenzia.
          </>
        ),
      },
      {
        id: "carta-intestata",
        title: "La carta intestata di stampe e PDF",
        body: (
          <>
            Preventivi rapidi, itinerari, schede paese, operativo: tutto quello che stampi, e quello che stampano i tuoi clienti, esce
            con il tuo logo e il nome dell&apos;agenzia. Se non hai ancora un logo c&apos;è la mongolfiera di Grand Route. In{" "}
            <strong>Impostazioni → Carta intestata</strong> scrivi i contatti da mettere a destra (indirizzo, telefono, email, partita
            IVA), al massimo quattro righe, e vedi subito come vengono. In fondo a ogni foglio ci sono il nome e il numero di pagina.
          </>
        ),
      },
      {
        id: "termini",
        title: "Termini e Condizioni standard",
        body: (
          <>
            Nello stesso posto trovi un campo &quot;Termini e Condizioni standard&quot;: scrivi qui una volta sola
            il testo che usi di solito (acconto richiesto, politica di cancellazione, ecc.). Questo testo verrà
            riproposto automaticamente ogni volta che attivi il blocco &quot;Tariffa &amp; Termini&quot; su un
            viaggio (lo vedremo più avanti) — non devi riscriverlo ogni volta.
          </>
        ),
        images: [{ src: "/guide/02-impostazioni.png", caption: "La pagina Impostazioni, con il campo Termini e Condizioni." }],
      },
    ],
  },
  {
    id: "clienti",
    title: "2. Creare un cliente",
    intro: "Ogni viaggio può essere collegato a una scheda cliente: anagrafica, contatti e documenti.",
    steps: [
      {
        id: "nuovo-cliente",
        title: "Scheda cliente",
        body: (
          <>
            Vai su <strong>Clienti → Nuovo cliente</strong>. Nome ed email bastano per iniziare; gli altri campi
            (documenti, residenza...) sono opzionali e li puoi completare quando servono, ad esempio per un visto.
            Se inserisci l&apos;email, il cliente potrà in futuro registrarsi nell&apos;area clienti e vedere da
            solo i propri viaggi.
          </>
        ),
        images: [{ src: "/guide/03-nuovo-cliente.png", caption: "Form di creazione di un nuovo cliente." }],
      },
      {
        id: "documento-cliente",
        title: "Compilare la scheda dalla foto del documento",
        body: (
          <>
            In cima alla scheda di un cliente, nuova o già salvata, trovi <strong>Compila da un documento</strong>. Scegli
            la foto o il PDF del passaporto o della carta d&apos;identità elettronica: Zefiro legge nome, data e luogo di
            nascita, sesso, cittadinanza, numero, rilascio e scadenza, e per la carta d&apos;identità anche codice fiscale e
            residenza. Riempie i campi vuoti; se c&apos;è già scritto altro te lo mostra e decidi tu. Quello che non può
            verificare da solo è segnato «da controllare»: confronta sempre con il documento e poi salva. Servono le righe
            con i simboli «&lt;&lt;&lt;»: per il passaporto la pagina con la foto, per la carta d&apos;identità il retro
            (insieme al fronte per la data di rilascio). La foto viene letta sul tuo computer: non viene inviata né salvata.
            È gratis e senza AI. Le carte d&apos;identità di carta non si leggono.
          </>
        ),
      },
      {
        id: "importa-clienti",
        title: "Importare i clienti da un altro programma",
        body: (
          <>
            Se hai già i clienti in un altro gestionale o in un foglio Excel non serve riscriverli. Esportali in Excel
            (.xlsx) o CSV, poi vai su <strong>Clienti → Importa da file</strong>. Zefiro riconosce da solo le colonne (nome,
            telefono, email, nascita, codice fiscale, documenti, indirizzo), in italiano o in inglese: controlla che siano
            giuste e correggi quelle che non lo sono. Prima di salvare vedi l&apos;elenco completo, con chi è{" "}
            <strong>già in rubrica</strong>, chi è ripetuto nel file e chi ha solo lo <strong>stesso nome</strong> (decidi tu).
            Per chi c&apos;è già puoi completare solo i dati che mancano: quelli scritti da te non cambiano. Se qualcosa non
            va, subito dopo c&apos;è <strong>Annulla l&apos;importazione</strong>. È gratis, senza AI, fino a 3.000 clienti per file.
          </>
        ),
      },
      {
        id: "importa-viaggi",
        title: "Importare i viaggi da un altro programma",
        body: (
          <>
            Vai su <strong>Viaggi → Importa da file</strong>. Puoi scegliere <strong>programmi Word o PDF</strong> (fino a 20
            insieme): Zefiro riconosce i giorni («Giorno 1», «12 aprile»), le date, il cliente e cosa comprende la quota, e
            lascia il testo come l&apos;hai scritto. Oppure un <strong>elenco Excel o CSV</strong> con una riga per viaggio, o
            una riga per ogni volo, hotel e visita. Oppure un <strong>calendario .ics</strong>. Prima di salvare vedi
            l&apos;anteprima: puoi correggere titolo, destinazione, partenza e cliente, e i viaggi che hai già sono segnalati. I
            clienti che mancano si creano in rubrica, se vuoi. I viaggi importati sono <strong>bozze</strong>: nessun link è
            pubblico e nessun messaggio parte. Chi usa già l&apos;area clienti però vede lì i suoi viaggi. Fornitori, numeri di
            pratica e note finiscono in <strong>Note dal file importato</strong>, che vede solo l&apos;agenzia. Con{" "}
            <strong>Annulla l&apos;importazione</strong> torni indietro. È gratis e senza AI. Non si leggono le scansioni e le foto.
          </>
        ),
      },
    ],
  },
  {
    id: "viaggio",
    title: "3. Creare un viaggio",
    intro: "Un viaggio è il contenitore di tutto: itinerario, servizi, pagamenti e, se vuoi, il link da dare al cliente.",
    steps: [
      {
        id: "nuovo-viaggio",
        title: "Nuovo viaggio",
        body: (
          <>
            Da <strong>Viaggi → Nuovo viaggio</strong> basta un titolo per iniziare. Se indichi anche le date di
            inizio e fine, il gestionale crea in automatico tutti i giorni dell&apos;itinerario, pronti da
            riempire con le attività (puoi comunque aggiungerne altri dopo con &quot;+ Aggiungi&quot;).{" "}
            Con <strong>Parti da una richiesta</strong> incolli la mail del cliente o dell&apos;agenzia (anche in inglese):
            Zefiro la analizza gratis, senza AI, e ti mostra date, tappe con le notti, persone, budget, esperienze e hotel
            richiesti, poi i punti critici (notti che non tornano, festività, musei chiusi quel giorno, trasferimenti lunghi,
            tappe troppo vicine, auto e ZTL…) e cosa chiedere al cliente. Con «Usa questi dati» compila il viaggio; per foto e
            PDF, o per una lettura più fine, c&apos;è «Leggi con l&apos;AI».
          </>
        ),
        images: [{ src: "/guide/04-nuovo-viaggio.png", caption: "Form di creazione di un nuovo viaggio." }],
      },
      {
        id: "zefiro-nuovo",
        title: "Zefiro: l'assistente che prepara l'itinerario",
        body: (
          <>
            Zefiro è l&apos;assistente di Grand Route: lo trovi nel tondo in basso a destra, in ogni pagina. Quando
            crei un viaggio ti offre due strade. <strong>Consulta proposte</strong> (itinerari pronti, gratis) ti
            mostra gli itinerari scritti a mano per il paese o la regione che indichi e quelli che hai salvato tu
            in Libreria: ne scegli uno e il viaggio nasce già con tutti i giorni compilati.{" "}
            <strong>Genera itinerario</strong> (creato con l&apos;AI) ti fa poche domande (durata, stile, cosa
            piace al cliente) e scrive una o più bozze su misura, con tempi di trasferimento realistici e attenzione
            alla stagione. Se spunti <strong>Segnalami le strutture ricettive</strong>, al salvataggio Zefiro cerca sul
            web 2-3 strutture per ogni sistemazione e le mette nelle note interne del viaggio (il cliente non le vede;
            disponibilità e prezzi vanno verificati). Tutte le bozze si possono modificare: Zefiro non inventa prezzi,
            orari di apertura o nomi di locali.
          </>
        ),
      },
      {
        id: "zefiro-barra",
        title: "La barra «Cosa vuoi fare?»",
        body: (
          <>
            Nella barra in alto scrivi cosa ti serve (si apre anche con <strong>Ctrl/⌘+K</strong>). Senza AI e gratis
            trova pagine, clienti, fornitori, viaggi e il giorno di un viaggio, e risponde su partenze, scadenze di
            documenti, compleanni, preventivi («preventivi da richiamare»), servizi da confermare, pagamenti e messaggi, e alle domande su paesi e luoghi già nelle schede («Che mance si lasciano negli Stati Uniti?»). Può anche fare qualcosa per te (nuovo
            cliente, servizio confermato, copia di un viaggio) ma <strong>solo dopo la tua conferma</strong>. Se la
            domanda è libera, risponde con l&apos;AI e lo segnala con la <strong>stellina</strong>: in quel caso a
            Zefiro arrivano solo nome, telefono ed email dei clienti e dei fornitori e i dati dei viaggi che servono
            alla risposta; codice fiscale, documenti, date di nascita e indirizzi non le arrivano mai.
          </>
        ),
      },
      {
        id: "scheda-viaggio",
        title: "La scheda del viaggio",
        body: (
          <>
            Qui trovi tutto: in alto i pulsanti principali — <strong>Pubblica</strong> (genera il link per il
            cliente), <strong>Preview</strong> (vedi come lo vede il cliente), <strong>Segna come
            finale</strong> (ne parliamo più avanti) e <strong>Servizi e fornitori</strong> (pannello interno,
            mai visibile al cliente). Più sotto: informazioni di base, Tariffa &amp; Termini, Promemoria e
            l&apos;itinerario vero e proprio.
          </>
        ),
        images: [{ src: "/guide/05-scheda-viaggio.png", caption: "La testata della scheda viaggio con i pulsanti principali." }],
      },
      {
        id: "preventivi",
        title: "I preventivi: da inviare, inviati, in trattativa, confermati e non",
        body: (
          <>
            In <strong>Viaggi → Preventivi</strong> vedi a che punto è ogni preventivo. La fase cambia da sola:{" "}
            <strong>Da inviare</strong> quando colleghi un cliente al viaggio, <strong>Inviato</strong> quando glielo mandi per
            email o per l&apos;approvazione, <strong>In trattativa</strong> quando chiede modifiche, <strong>Confermato</strong> quando
            approva, quando registri il primo incasso o quando segni l&apos;itinerario come finale. Se lo mandi con WhatsApp o ti
            risponde al telefono, scegli tu la fase dalla lista o dalla scheda del viaggio: vale finché non succede qualcosa di
            nuovo, e con <strong>Torna automatica</strong> riprende a cambiare da sola. Per i preventivi{" "}
            <strong>non confermati</strong> puoi indicare il motivo: la pagina ti mostra i motivi più frequenti e la percentuale di conferme. Quelli fermi
            da 5 giorni o più sono <strong>Da richiamare</strong> e compaiono anche nel riepilogo in Home. Con{" "}
            <strong>Scegli quando richiamare</strong> decidi tu il giorno (domani, tra una settimana o una data precisa), anche per un
            preventivo da inviare: fino a quel giorno non viene segnalato, poi compare tra quelli da richiamare. Con <strong>Scrivi al cliente</strong> trovi un messaggio
            già pronto, in italiano o in inglese: lo rileggi, lo cambi e lo invii tu da WhatsApp o dalla tua email. Le varianti dello stesso
            viaggio contano come un preventivo solo. Il cliente non vede mai la fase, il motivo, la nota o la data. È gratis e senza AI.
          </>
        ),
      },
      {
        id: "preventivo-rapido",
        title: "Il preventivo rapido: netto, lordo e commissione in una tabella",
        body: (
          <>
            In <strong>Viaggi → Preventivo rapido</strong> fai i conti al volo, per esempio mentre sei al telefono, senza creare un
            viaggio. Premi <strong>Nuovo preventivo rapido</strong> e scrivi le voci: hotel, transfer, assicurazione… Per ognuna
            bastano due numeri fra <strong>netto</strong> (quanto costa a te), <strong>lordo</strong> (il prezzo per il cliente) e{" "}
            <strong>commissione in percentuale</strong>: il terzo si calcola da solo e lo vedi in corsivo. La percentuale è sul lordo:
            con un lordo di 100 € e il 20% la commissione è 20 € e il netto 80 €. In fondo ci sono i totali. Per uno sconto scrivi un
            importo con il meno; con il tasto Invio passi alla riga sotto. Con la <strong>quantità</strong> (notti, persone, camere…)
            scrivi il costo di un pezzo solo e i totali si moltiplicano. Sotto la tabella c&apos;è lo spazio per le{" "}
            <strong>note</strong>. Con <strong>Stampa</strong> lo metti su carta o in PDF, sulla tua carta intestata: ci sono anche netto
            e commissione, quindi è per uso interno. Se lo devi far vedere al cliente premi prima{" "}
            <strong>Nascondi commissione</strong>: sullo schermo e in stampa restano solo voce, quantità e prezzo. Spariscono anche il
            netto, perché dalla differenza si capirebbe la commissione, e le note, che puoi rimettere. Quando il cliente accetta, premi <strong>Trasforma in viaggio</strong>: si apre Nuovo viaggio già
            compilato, aggiungi destinazione e date, e le voci diventano i servizi del viaggio, con il totale in Budget e
            totale. Il preventivo rapido resta dov&apos;è. Si salva da solo e lo vedono anche i colleghi del tuo team. Sul sito i
            clienti non lo vedono mai. È gratis e senza AI.
          </>
        ),
      },
      {
        id: "word-excel",
        title: "Word ed Excel: itinerari, preventivi ed elenchi da scaricare",
        body: (
          <>
            Nella scheda del viaggio premi <strong>Altro → Scarica in Word</strong>: esce lo stesso itinerario che vede il cliente, con
            la tua carta intestata, le foto e i titoli dei giorni, e lo ritocchi in Word prima di mandarlo. Quello che cambi in Word
            resta nel file: il viaggio sul sito non cambia. Nel <strong>Preventivo rapido</strong> il pulsante{" "}
            <strong>Scarica in Word</strong> segue quello che vedi: intero per uso interno, oppure senza netto e commissione se hai
            premuto <strong>Nascondi commissione</strong>. In <strong>Clienti</strong>, <strong>Viaggi</strong> e{" "}
            <strong>Preventivi</strong> trovi <strong>Scarica in Excel</strong>, e in Preventivi anche{" "}
            <strong>Tutti i pagamenti in Excel</strong>: i numeri si sommano, le colonne hanno i filtri e i totali contano solo le righe
            che lasci visibili. Nell&apos;Excel dei clienti ci sono nome, contatti e viaggi: i dati dei documenti restano sul sito,
            perché un file si può perdere. Puoi anche chiederli a Zefiro: «fammi il Word del viaggio in Giappone», «Word del preventivo
            Rossi», «Excel dei clienti». È gratis e senza AI. I file si aprono anche con LibreOffice e Google Documenti.
          </>
        ),
      },
      {
        id: "informazioni",
        title: "Informazioni e stile grafico",
        body: (
          <>
            Nella sezione &quot;Informazioni viaggio&quot; completi destinazione e date (se non l&apos;hai già
            fatto) e, aprendo &quot;Personalizza interfaccia viaggio&quot;, scegli uno dei 10 stili grafici per la pagina
            che vedrà il cliente.
          </>
        ),
      },
      {
        id: "budget-totale",
        title: "Budget del cliente e totale della pratica",
        body: (
          <>
            Nella scheda del viaggio apri <strong>Budget e totale</strong>. Scrivi il <strong>budget del cliente</strong>, in tutto
            o a persona, e il conto della pratica: bastano due numeri fra <strong>netto</strong> (quanto costa a te),{" "}
            <strong>commissione in percentuale</strong> (sul lordo) e <strong>lordo</strong> (il totale per il cliente), il terzo si
            calcola da solo. Se il totale supera il budget lo vedi subito in rosso. Se hai già scritto i costi in Servizi e
            fornitori, li copi con <strong>Usa queste cifre</strong>. Poi scegli <strong>cosa vede il cliente</strong>: nessun
            prezzo, solo il totale, oppure costo e commissione separati. Il budget non lo vede mai; le cifre restano salvate anche se
            scegli di non mostrare nessun prezzo. Le puoi cambiare quando vuoi. Il totale e il budget compaiono anche nella pagina
            Preventivi e puoi chiederli a Zefiro: «qual è il budget di Giappone?».
          </>
        ),
      },
    ],
  },
  {
    id: "tariffa-termini",
    title: "4. Tariffa & Termini (facoltativo)",
    intro:
      "Un box, in stile Tour Operator, con cosa è incluso/escluso nella quota e i Termini e Condizioni — lo vede il cliente solo se lo attivi tu.",
    steps: [
      {
        id: "rate-block",
        title: "Cosa include / non include la quota",
        body: (
          <>
            Apri la sezione &quot;Tariffa &amp; Termini&quot; sulla scheda del viaggio. Scrivi una voce per riga
            in &quot;La quota include&quot; e &quot;La quota non include&quot;. I Termini e Condizioni non li
            scrivi qui: arrivano automaticamente da quelli impostati una volta per tutte nelle Impostazioni.
            Spunta <strong>&quot;Mostra questo box al cliente nell&apos;itinerario&quot;</strong> solo quando sei
            pronto a farlo vedere — resta nascosto finché non lo attivi.
          </>
        ),
        images: [{ src: "/guide/07-tariffa-termini.png", caption: "Il pannello Tariffa & Termini compilato." }],
      },
    ],
  },
  {
    id: "itinerario",
    title: "5. Costruire l'itinerario",
    intro: "Il cuore del viaggio: giorni e attività, quello che il cliente legge davvero.",
    steps: [
      {
        id: "giorni",
        title: "Giorni e attività",
        body: (
          <>
            Nella sezione &quot;Itinerario&quot; trovi i giorni del viaggio a sinistra e, per ciascuno, il
            pulsante <strong>+ Attività</strong> per aggiungere voli, alloggi, transfer, treni, traghetti,
            ristoranti, attività o informazioni varie. Ogni tipologia ha colore e icona propria, e campi dedicati
            (es. numero di volo, numero di conferma hotel...).
          </>
        ),
        images: [{ src: "/guide/09-itinerario.png", caption: "L'itinerario con i giorni del viaggio e le attività." }],
      },
      {
        id: "nuova-attivita",
        title: "Aggiungere un'attività",
        body: (
          <>
            Scegli il tipo, scrivi un titolo e, se vuoi, una descrizione e i dettagli specifici. Per i voli puoi
            cercare automaticamente orari e aeroporti inserendo solo il numero di volo. Puoi modificare
            un&apos;attività già creata con un doppio click sulla sua card o con la matita; con un doppio clic sul titolo cambi solo il titolo, in un campo che lo mostra per intero.
          </>
        ),
        images: [{ src: "/guide/08-nuova-attivita.png", caption: "Il modulo per aggiungere una nuova attività (es. un volo)." }],
      },
      {
        id: "libreria",
        title: "La Libreria",
        body: (
          <>
            Se riusi spesso le stesse attività (un hotel, una visita guidata...), salvale in Libreria con
            l&apos;icona del segnalibro su un&apos;attività già scritta. La prossima volta che crei
            un&apos;attività dello stesso tipo, il gestionale ti suggerisce (con una stella ⭐) il template più
            simile al titolo che stai scrivendo: un click e titolo, descrizione e foto sono già compilati — resta
            comunque tutto modificabile prima di salvare.
          </>
        ),
        images: [{ src: "/guide/10-libreria.png", caption: "Il pannello Libreria aperto accanto all'itinerario." }],
      },
      {
        id: "libreria-pagina",
        title: "La pagina Libreria: blocchi, itinerari e stili",
        body: (
          <>
            Dal menu <strong>Libreria</strong> hai tre schede. <strong>Blocchi</strong>: le attività che hai
            salvato. <strong>Itinerari</strong>: i tuoi programmi completi, divisi per paese o regione.{" "}
            <strong>Stili</strong>: il tuo modo di scrivere (tono, lunghezza, cose da evitare), che Zefiro segue
            quando genera un itinerario. Per salvare un viaggio finito tra gli itinerari usa{" "}
            <strong>Salva come proposta in Libreria</strong> nel menu dei tre puntini del viaggio: da quel momento
            compare in &quot;Consulta proposte&quot; e nella scheda del paese nell&apos;Atlante, e puoi crearci un
            nuovo viaggio con un click.
          </>
        ),
      },
      {
        id: "mappa-percorso",
        title: "La mappa del percorso",
        body: (
          <>
            Sopra l&apos;itinerario c&apos;è il tasto <strong>Mappa del percorso</strong>: apre una mappa con le
            tappe del viaggio numerate nell&apos;ordine dei giorni e unite da una linea; toccando un numero vedi la
            località e i giorni che ci si passa. Le tappe si ricavano da soli dai <strong>titoli dei giorni</strong>{" "}
            («Arrivo a Kyoto») e dal <strong>luogo delle attività</strong> (gli alloggi per primi): se una città
            manca, scrivila lì. La stessa mappa la vede il cliente nella sua area e chiunque apra il link pubblico
            del viaggio, con il colore della tua agenzia.
          </>
        ),
      },
      {
        id: "foto-attivita",
        title: "Le foto delle attività con Zefiro",
        body: (
          <>
            Quando l&apos;itinerario è pronto, dal menu <strong>Zefiro</strong> scegli{" "}
            <strong>Aggiungi le foto alle attività</strong>: per ogni attività che non ha ancora foto cerca una decina di
            foto grandi in archivi di foto libere (Unsplash e Wikimedia Commons), le guarda e ti propone le 4 più belle: il
            luogo della visita, la <strong>città di arrivo</strong> per voli e trasferimenti, la zona per hotel e
            ristoranti. Guarda prima l&apos;<strong>archivio Grand Route</strong>: le foto che gli agenti hanno già
            tenuto per gli stessi posti, che arrivano subito e senza costi. Con «Rifai» cerca foto nuove e sostituisce
            quelle messe da lui in precedenza. Tocca una foto per toglierla, poi conferma: le foto vanno
            nell&apos;itinerario del cliente e nella pagina pubblica, e quelle che tieni entrano nell&apos;archivio. Il
            nome del fotografo, richiesto dalla licenza, compare in piccolo nell&apos;angolo della foto. Ogni foto si
            può togliere come quelle caricate da te.
          </>
        ),
      },
    ],
  },
  {
    id: "servizi",
    title: "6. Fornitori, Servizi e Pagamenti (facoltativo)",
    intro:
      "Un pannello interno, mai mostrato al cliente, per tenere traccia di cosa va prenotato con i fornitori e dei soldi che girano sul viaggio. Non è obbligatorio: puoi costruire un viaggio senza mai aprirlo.",
    steps: [
      {
        id: "fornitori",
        title: "La rubrica Fornitori",
        body: (
          <>
            Da <strong>Fornitori</strong> nel menu principale crei la tua rubrica: hotel, compagnie, guide...
            Inserisci l&apos;email se vuoi poter inviare richieste di disponibilità direttamente da qui (lo
            vediamo tra poco).
          </>
        ),
        images: [
          { src: "/guide/11-nuovo-fornitore.png", caption: "Creazione di un nuovo fornitore." },
          { src: "/guide/12-rubrica-fornitori.png", caption: "La rubrica fornitori dell'agenzia." },
        ],
      },
      {
        id: "nuovo-servizio",
        title: "Creare un Servizio",
        body: (
          <>
            Sulla scheda del viaggio, apri <strong>Servizi e fornitori → + Nuovo servizio</strong>. Dai un titolo,
            collega (se vuoi) un fornitore della rubrica e l&apos;attività dell&apos;itinerario a cui corrisponde,
            e imposta lo stato (da prenotare, richiesto, confermato...). Numero di conferma e costo netto li
            aggiungi quando li hai.
          </>
        ),
        images: [{ src: "/guide/13-nuovo-servizio.png", caption: "Creazione di un nuovo Servizio collegato a un fornitore e un'attività." }],
      },
      {
        id: "sync",
        title: "Il numero di conferma si aggiorna da solo nell'itinerario",
        body: (
          <>
            Appena un Servizio collegato a un&apos;attività riceve un numero di conferma, questo compare da solo
            nei dettagli di quell&apos;attività nell&apos;itinerario (es. il PNR di un volo o il numero di
            conferma di un hotel) — non devi ricopiarlo a mano.
          </>
        ),
        images: [{ src: "/guide/14-lista-servizi.png", caption: "L'elenco dei Servizi di un viaggio." }],
      },
      {
        id: "pagamenti",
        title: "Pagamenti e scadenze",
        body: (
          <>
            Nella scheda &quot;Pagamenti e scadenze&quot; dello stesso pannello registri incassi dal cliente e
            pagamenti ai fornitori, con una scadenza e un segno di spunta per &quot;incassato/pagato&quot;. Questi
            dati alimentano anche la statistica &quot;Incassato reale&quot; nella Home.
          </>
        ),
        images: [{ src: "/guide/18-pagamenti.png", caption: "Aggiunta di una scadenza di pagamento." }],
      },
    ],
  },
  {
    id: "email",
    title: "7. Richiedere un servizio via email",
    intro:
      "Il gestionale non invia email da solo: ti prepara il testo e apre la TUA casella di posta vera, così il fornitore riceve una mail normale, da un indirizzo reale.",
    steps: [
      {
        id: "invio",
        title: "Da dove parte la richiesta",
        body: (
          <>
            Se un Servizio è collegato a un fornitore con un&apos;email, vedrai l&apos;icona a forma di busta
            &quot;Invia richiesta via email&quot;. Cliccandola si apre un riquadro con oggetto e testo già
            pronti (puoi modificarli). Premendo <strong>&quot;Apri nella tua email&quot;</strong> si apre il tuo
            programma di posta normale (Gmail, Outlook, Mail...) con tutto già scritto: controlli e premi invio
            tu, dalla tua vera casella.
          </>
        ),
        images: [{ src: "/guide/15-email-composer.png", caption: "Il riquadro di composizione della richiesta via email." }],
      },
      {
        id: "risposta",
        title: "Quando il fornitore risponde",
        body: (
          <>
            Torna sul Servizio e clicca &quot;Incolla la risposta del fornitore&quot;. Incolli il testo della mail
            di risposta e premi <strong>Analizza risposta</strong>: il gestionale cerca da solo numero di
            conferma e importo nel testo e propone di aggiornare lo stato. Controlli i valori proposti (sono
            sempre modificabili) e premi <strong>Applica al servizio</strong> per salvarli — a quel punto, come
            visto sopra, il numero di conferma arriva anche sull&apos;attività dell&apos;itinerario.
          </>
        ),
        images: [
          { src: "/guide/16-incolla-risposta.png", caption: "Il testo della risposta del fornitore incollato." },
          { src: "/guide/17-risposta-analizzata.png", caption: "I dati estratti automaticamente dalla risposta." },
        ],
      },
      {
        id: "zefiro-email",
        title: "Un'email libera: la scrive Zefiro",
        body: (
          <>
            Scrivi a Zefiro «invia una mail a esempio@esempio.it chiedendo quando verranno inviati i cataloghi invernali»: prepara
            destinatario, oggetto e testo con i saluti e il nome dell&apos;agenzia. Al posto dell&apos;indirizzo puoi mettere il nome di
            un cliente o di un fornitore della rubrica. Rileggi, correggi quello che vuoi e premi <strong>Apri nella tua email</strong>:
            si apre il tuo programma di posta e la invii da lì. È gratis e senza AI. Per mandare un itinerario al cliente non serve:
            pubblica il viaggio e invialo dalla sua scheda.
          </>
        ),
      },
      {
        id: "zefiro-voli",
        title: "Consigli sui voli: tratte, alleanze e bagagli",
        body: (
          <>
            Chiedi a Zefiro «voli da Roma a Bangkok», «quale compagnia per le Maldive», «posso combinare ITA e Air France?», «chi fa
            parte di Star Alliance» o «bagaglio a mano Ryanair». Ti dice chi vola senza scalo e quali combinazioni con uno scalo
            esistono, sempre con la stessa compagnia o dentro la stessa alleanza (Star Alliance, SkyTeam, oneworld), e scrive ogni volta
            qual è. Per i prezzi e gli orari del giorno c&apos;è il collegamento a Google Voli già compilato. L&apos;elenco copre i voli
            fuori Europa delle compagnie di linea dai principali aeroporti italiani; dentro l&apos;Europa le low cost non ci sono. Le
            tratte e i bagagli hanno la data dell&apos;ultimo controllo: prima di confermare fa fede il biglietto. È gratis e senza AI.
          </>
        ),
      },
      {
        id: "zefiro-mestiere",
        title: "Consigli del mestiere: clienti, imprevisti, idee di viaggio",
        body: (
          <>
            Chiedi a Zefiro come lo chiederesti a un collega: «dice che è caro, cosa rispondo», «valigia non arrivata, che fa?»,
            «dove li mando a febbraio al caldo», «Giordania o Marocco a novembre», «cosa vuol dire allotment». Risponde in breve; il
            resto è dietro <strong>Approfondisci</strong> e, quando serve un messaggio per il cliente, trovi anche il{" "}
            <strong>testo pronto da copiare</strong>, da completare nelle parti tra parentesi quadre. Se nomini un paese aggiunge clima,
            documenti e consigli delle schede. Non inventa prezzi, disponibilità o orari: visti, salute e sicurezza vanno sempre
            verificati alla fonte. Se la risposta non basta, sotto c&apos;è il tasto per cercare su internet. Queste risposte sono
            gratis, senza AI e per ora solo in italiano.
          </>
        ),
      },
      {
        id: "zefiro-internet",
        title: "Cercare su internet con Zefiro",
        body: (
          <>
            Chiedi per esempio «i 5 migliori hotel 5 stelle a Sukumvit», oppure comincia con «cerca su internet…». Zefiro cerca,
            controlla le fonti e ti propone i posti con foto, descrizione, voti e il collegamento al sito. Per gli hotel tiene solo
            quelli con almeno 8 su Booking. <strong>Tieni in archivio</strong> salva l&apos;hotel: la prossima volta te lo propone per
            primo, anche in «Suggerisci strutture ricettive» dentro i viaggi. Ogni ricerca nuova usa l&apos;AI (la spesa è in
            Impostazioni); la stessa domanda, per 30 giorni, è gratis. Le ritrovi in <strong>Le tue ricerche su internet</strong>, sotto
            la barra di Zefiro, oppure scrivendo «le mie ricerche»: le vedi solo tu e puoi cancellarle. Se la risposta è giusta premi <strong>È giusta, ricordala</strong>, oppure <strong>Correggi</strong>
            per sistemarla prima: Zefiro la ricorda per sempre e la ridà gratis a tutta l&apos;agenzia. Se dopo 30 giorni qualcuno la
            chiede, Zefiro la ricontrolla su internet (usa l&apos;AI, al massimo una volta al mese); se qualcosa è cambiato ti mostra la
            versione nuova e scegli tu. Le trovi tutte in Impostazioni → Archivio di Zefiro. Prezzi e disponibilità vanno sempre verificati, e le foto
            servono solo a te per scegliere: restano dei siti da cui arrivano.
          </>
        ),
      },
      {
        id: "zefiro-impara",
        title: "Zefiro impara il tuo modo di chiedere",
        body: (
          <>
            Se Zefiro non capisce una frase e la riscrivi in un altro modo, ti chiede se vuoi che la ricordi: «quando scrivi “roba di …”
            intendi “viaggio …”?». Impara anche gli elenchi che chiedi spesso, che poi trovi già pronti da premere, e il saluto e la
            chiusura delle tue email. Non salva mai nomi, numeri o indirizzi email e non usa l&apos;AI. In{" "}
            <strong>Account → Colori e il tuo gestionale</strong> vedi tutto quello che ha imparato, lo cancelli o lo spegni. Per
            migliorare più in fretta, le frasi che non capisce arrivano a Grand Route senza nomi e senza dire chi le ha scritte: Zefiro
            ti avvisa prima di cominciare e puoi spegnerlo subito, o quando vuoi nella stessa pagina.
          </>
        ),
      },
    ],
  },
  {
    id: "pubblicazione",
    title: "8. Pubblicare e condividere col cliente",
    intro: "Quando l'itinerario è pronto da mostrare, lo pubblichi e ottieni un link da inviare al cliente.",
    steps: [
      {
        id: "pubblica",
        title: "Pubblica",
        body: (
          <>
            Il pulsante <strong>Pubblica</strong> rende il viaggio raggiungibile dal link mostrato in alto a
            destra: condividilo col cliente (via email, WhatsApp, come preferisci). Finché resta &quot;Bozza&quot;,
            il link non è attivo.
          </>
        ),
      },
      {
        id: "stadio",
        title: 'Itinerario "preliminare" o "finale"',
        body: (
          <>
            Ogni viaggio nasce come <strong>itinerario preliminare</strong>: il cliente vede un avviso che i
            dettagli sono ancora indicativi — utile nella fase di proposta, prima che i servizi siano
            effettivamente prenotati. Quando hai confermato tutto con i fornitori, premi{" "}
            <strong>&quot;Segna come finale&quot;</strong>: l&apos;avviso sparisce e il cliente vede
            l&apos;itinerario come definitivo. È un unico interruttore: non devi gestire due viaggi diversi.
          </>
        ),
        images: [
          { src: "/guide/19-pubblica.png", caption: "Viaggio pubblicato, ancora in stadio preliminare." },
          { src: "/guide/22-finale.png", caption: "Dopo aver premuto \"Segna come finale\"." },
        ],
      },
    ],
  },
  {
    id: "cliente",
    title: "9. Cosa vede il cliente",
    intro: "Una pagina pulita, brandizzata con il tuo logo e colori, con solo le informazioni che hai deciso di mostrare.",
    steps: [
      {
        id: "portale",
        title: "L'itinerario del cliente",
        body: (
          <>
            Il cliente vede il riepilogo del viaggio, i dettagli giorno per giorno con foto, l&apos;eventuale
            prezzo e, se li hai attivati, il box Tariffa &amp; Termini e l&apos;avviso &quot;itinerario
            preliminare&quot;. Non vede mai Servizi, Fornitori, Pagamenti o note interne.
          </>
        ),
        images: [{ src: "/guide/20-itinerario-cliente.png", caption: "L'itinerario così come lo vede il cliente, con il banner preliminare." }],
      },
    ],
  },
  {
    id: "dashboard",
    title: "10. La Home / Dashboard",
    intro: "Una panoramica d'insieme su tutti i tuoi viaggi.",
    steps: [
      {
        id: "home",
        title: "Statistiche e prossime partenze",
        body: (
          <>
            La Home mostra quanti viaggi hai in corso, i prossimi in partenza e alcune statistiche, incluso
            l&apos;<strong>Incassato reale</strong> calcolato dai pagamenti che hai segnato come incassati. Trovi
            anche i messaggi dei clienti, i promemoria da fare, il calendario delle partenze e{" "}
            <strong>Chi contattare oggi</strong>: compleanni, anniversari di viaggio, clienti vicini a un livello
            del programma fedeltà e amici presentati, con un tasto per scrivere subito. In alto c&apos;è il{" "}
            <strong>briefing di Zefiro</strong>, diviso in due colonne: <strong>Viaggi</strong> (partenze, itinerari
            ancora preliminari, documenti e permessi d&apos;ingresso, riconferme, preventivi fermi da richiamare, ordini ai fornitori da confermare e, per i
            viaggi che partono nelle prossime 3 settimane, i punti critici dei controlli automatici) e{" "}
            <strong>Contabilità</strong> (incassi e pagamenti dei viaggi, fatture dei fornitori da pagare, fatture emesse
            non pagate, servizi da fatturare, bozze e variazioni di prezzo). Le cose urgenti sono in rosso; tocca una
            riga per andare dove serve.
          </>
        ),
        images: [{ src: "/guide/21-dashboard.png", caption: "La Home del gestionale con le statistiche." }],
      },
      {
        id: "sconto-rotta",
        title: "Sconto Rotta e inviti",
        body: (
          <>
            In fondo alla Home, dopo il calendario, e da <strong>Account → Sconto Rotta e inviti</strong> (solo per i titolari) vedi
            lo <strong>Sconto Rotta</strong>: più viaggi verificati hai su Grand Route negli ultimi 12 mesi, più sconto avrai sul
            piano (−10% da 5 viaggi, −20% da 15, −30% da 40). Lo sconto si applicherà quando partiranno i piani a pagamento: intanto
            i viaggi si contano già. Un viaggio conta quando l&apos;itinerario è <strong>finale</strong> e il cliente è rientrato,
            il cliente ha un account nell&apos;area clienti con un&apos;email diversa dalla tua e c&apos;è una conferma indipendente
            (il cliente tocca «Sì, ho fatto il viaggio», oppure un fornitore verificato conferma un servizio ordinato su Grand
            Route); al massimo 2 viaggi per lo stesso cliente ogni 12 mesi. Dalla stessa pagina, chi ha aperto l&apos;account
            trova <strong>Invita un collega</strong>: −20% per 3 mesi a te e a lui, quando è verificato e inizia a lavorare.
          </>
        ),
      },
    ],
  },
  {
    id: "zefiro",
    title: "11. Zefiro dentro il viaggio e i suoi costi",
    intro: "Zefiro ti aiuta anche quando il viaggio esiste già. Le funzioni con l'intelligenza artificiale hanno un costo, che puoi tenere sotto controllo.",
    steps: [
      {
        id: "zefiro-viaggio",
        title: "Cosa puoi chiedergli nella scheda del viaggio",
        body: (
          <>
            Tocca Zefiro nella scheda del viaggio: <strong>Controlla il viaggio</strong> rilegge il programma e segnala
            dimenticanze e incoerenze (prima mostra, gratis e senza AI, i controlli automatici: attività che cadono
            durante un volo o un treno, notti senza alloggio, giornate troppo piene, fuso orario e jet lag all&apos;arrivo, cambio dell&apos;ora durante il soggiorno, festività e Ramadan nel paese, grandi eventi nelle date del viaggio (Oktoberfest, Palio, Gran Premi, Expo…), chiusure settimanali
            di oltre 100 luoghi molto visitati, musei chiusi per lavori, mesi fuori dal periodo consigliato, documenti d&apos;ingresso), <strong>Suggerisci attività</strong> propone
            idee per un giorno, scrive le descrizioni che mancano (prima riusa gratis quelle già scritte per la stessa attività nella tua Libreria attività, nei tuoi altri viaggi o nella Libreria paesi; l&apos;AI solo per le altre) e prepara la <strong>Checklist del viaggio</strong>{" "}
            per te (gratis e senza AI: documenti da controllare, prenotazioni non confermate, pagamenti aperti; altre idee con l&apos;AI solo se le chiedi). Può anche modificare l&apos;itinerario seguendo una tua richiesta scritta e tradurlo
            in un&apos;altra lingua.
          </>
        ),
      },
      {
        id: "zefiro-costi",
        title: "Archivio, risposte gratis e tetto di spesa",
        body: (
          <>
            Da <strong>Impostazioni → Archivio di Zefiro</strong> vedi quanto hai speso oggi e nel mese, il tuo
            pacchetto e le risposte già date. Quando una domanda è già nell&apos;archivio, o si
            può rispondere con i dati del viaggio o dell&apos;Atlante, Zefiro risponde subito e gratis, senza
            chiamare l&apos;AI. Ogni pacchetto ha un tetto di spesa giornaliero: raggiunto quello, le funzioni AI
            si fermano fino al giorno dopo.
          </>
        ),
      },
    ],
  },
  {
    id: "atlante",
    title: "12. L'Atlante: schede paese e Italia",
    intro: "Una guida su 215 paesi e sull'Italia, pensata per chi deve proporre una meta che non conosce a fondo.",
    steps: [
      {
        id: "atlante-schede",
        title: "La scheda di un paese",
        body: (
          <>
            Dal menu <strong>Atlante</strong> cerca un paese o toccalo sul globo. La scheda ha presentazione, foto,
            dati pratici (documenti, moneta, fuso, prese, volo dall&apos;Italia), luoghi da visitare, come muoversi,
            piatti tipici, esperienze e itinerari consigliati. Per l&apos;agente c&apos;è di più: il{" "}
            <strong>calendario mese per mese di ogni zona</strong> del paese (ottimo, buono, sconsigliato) e i
            consigli su cosa vendere a chi. L&apos;Italia è divisa in regioni e zone, con itinerari propri. C&apos;è
            anche la <strong>Guida pratica</strong>: valigia, usanze, divieti, acqua, salute,
            sicurezza e truffe, numeri di emergenza, internet, mance, acquisti, orari, bambini, frasi utili, cosa
            prenotare prima ed errori da evitare. I paesi sconsigliati, tutti o in gran parte, hanno in cima un{" "}
            <strong>Avviso di sicurezza</strong> rosso, che apre anche le risposte di Zefiro su quel paese. Dove sono
            sconsigliate solo alcune zone c&apos;è un riquadro giallo, <strong>Zone sconsigliate</strong>: Zefiro lo ricorda
            quando chiedi della sicurezza o di uno di quei posti. La vede anche il cliente, se condividi la scheda.
          </>
        ),
      },
      {
        id: "atlante-chiedi",
        title: "Chiedi al Mappamondo e fornitori",
        body: (
          <>
            Nella pagina dell&apos;Atlante trovi un campo dove scrivere una domanda (per esempio &quot;Quando conviene
            andare a Phuket?&quot;): la risposta arriva dalle schede, senza costi quando possibile. Puoi chiedere anche di
            una città, di un luogo o di una cosa pratica («Cosa vedere a Kyoto?», «Cosa mettere in valigia per il
            Marocco?», «Che ore sono a Tokyo?», «Come smaltire il jet lag in Giappone?», «Che eventi ci sono a Siena?»), qui o nella barra «Cosa vuoi fare?». Nella scheda di
            ogni paese vedi anche i <strong>tuoi fornitori</strong> di quel paese, e puoi condividere la scheda con
            un cliente.
          </>
        ),
      },
    ],
  },
  {
    id: "voli",
    title: "13. Cercare un volo",
    intro: "Quando aggiungi un'attività di tipo volo, il gestionale può compilarla da solo.",
    steps: [
      {
        id: "voli-ricerca",
        title: "Per numero di volo o per tratta",
        body: (
          <>
            Nel modulo del volo scegli <strong>Numero di volo</strong> (inserisci il numero e la data) oppure{" "}
            <strong>Tratta</strong> (per esempio Roma → Delhi, con la data): vedi i voli disponibili e, se non c&apos;è
            un diretto, il gestionale cerca da solo le coincidenze. Un tocco e orari, aeroporti e compagnia entrano
            nell&apos;itinerario, con il blocco &quot;Arrivo&quot; già pronto. Gli orari arrivano da un servizio
            gratuito: prima di confermare al cliente controllali sempre con la compagnia.
          </>
        ),
      },
    ],
  },
  {
    id: "operativo",
    title: "14. Operativo day by day",
    intro: "La scheda di lavoro per chi segue le partenze: cosa succede ogni giorno e cosa va confermato.",
    steps: [
      {
        id: "operativo-scheda",
        title: "Servizi per giorno e riconferme",
        body: (
          <>
            Dal menu <strong>Operativo</strong> vedi giorno per giorno i servizi dei viaggi (trasferimenti, hotel,
            visite) con fornitore, responsabile e stato della riconferma. Puoi guardare un intervallo di date o
            un solo viaggio, e le righe si allineano da sole all&apos;itinerario quando lo modifichi. È pensata per
            non dimenticare nessuna riconferma ai fornitori prima della partenza.
          </>
        ),
      },
      {
        id: "operativo-riconferme",
        title: "Mandare le riconferme e leggere le risposte",
        body: (
          <>
            Con <strong>Riconferme</strong> trovi i servizi di domani (il venerdì fino a lunedì) divisi per fornitore, con il
            messaggio già scritto da mandare su WhatsApp o per email. Se vedi <strong>Invia email</strong>, il messaggio parte
            dal sito e la risposta del fornitore torna qui, oltre che nella tua posta: quando scrive una conferma chiara
            («ok», «confermato», «confirmed») Zefiro segna da solo i servizi come riconfermati. Se c&apos;è un dubbio, una domanda
            o un cambio di orario non segna niente e trovi la risposta in <strong>Risposte da leggere</strong>. Riconferme e
            risposte sono anche nella <strong>Posta</strong> dei partner, nella cartella <strong>Riconferme</strong>. Gli invii dal
            sito sono limitati ogni giorno: finiti quelli, il pulsante apre il tuo programma di posta.
          </>
        ),
      },
    ],
  },
  {
    id: "clienti-messaggi",
    title: "15. Clienti, messaggi e area clienti",
    intro: "Dopo aver mandato il link, il cliente ha una sua area riservata: ecco come la segui dal gestionale.",
    steps: [
      {
        id: "area-clienti",
        title: "Cosa vede e cosa può fare il cliente",
        body: (
          <>
            Il cliente entra con la sua email e trova i suoi viaggi, i documenti sempre disponibili anche senza
            connessione, il meteo e il conto alla rovescia, il tasto <strong>SOS</strong> con il tuo numero di
            emergenza, la chat con te e, durante il viaggio, il <strong>diario con le foto</strong> per ogni luogo.
            Nella sua Home trova <strong>Da fare prima di partire</strong>: promemoria ricavati dai dati che ha già inserito
            (passaporto che scade troppo presto o mancante, carta d&apos;identità che scade prima del rientro, permessi
            d&apos;ingresso come ESTA o eTA, dati di viaggio da completare quando mancano meno di 45 giorni). Nella sua pagina
            compare anche <strong>Il tuo prossimo viaggio</strong>: idee, curiosità e giochi; i viaggi che sogna li salva con il
            cuoricino, e restano solo sul suo telefono. Dalla scheda del cliente puoi vedere tutto con{" "}
            <strong>Vedi come questo cliente</strong>. Il cliente può anche eliminare il suo account da «Il mio account»: la tua
            scheda cliente resta, scollegata.
          </>
        ),
      },
      {
        id: "cliente-inglese",
        title: "Clienti che leggono in inglese",
        body: (
          <>
            In alto nella sua area il cliente sceglie <strong>IT | EN</strong> (all&apos;inizio vale la lingua del suo telefono), e la scelta
            resta sul suo account. Cambiano i testi del sito, le notifiche, l&apos;email con cui gli mandi il viaggio e le risposte di Zefiro.{" "}
            <strong>L&apos;itinerario resta come l&apos;hai scritto tu</strong>: niente parte da solo e niente si paga. Se vuoi mandarglielo in
            inglese, apri il viaggio e usa <strong>Altro → Traduci con Zefiro</strong>: crea una copia tradotta, da rileggere prima di
            inviarla. Anche chi apre il
            link pubblico del viaggio o una scheda paese condivisa trova il pulsante IT | EN.
          </>
        ),
      },
      {
        id: "mappe-cliente",
        title: "Google Maps e Google Earth nel programma",
        body: (
          <>
            Sotto ogni tappa il cliente trova <strong>Mappa</strong> (il posto su Google Maps), <strong>Portami lì</strong> (indicazioni da dove si
            trova) e <strong>Earth</strong> (Google Earth). Anche Zefiro li propone quando il cliente chiede «Dov&apos;è il punto di
            incontro?», «Dov&apos;è l&apos;imbarco?» o «Portami in hotel»: risponde gratis, con quello che hai scritto tu. Perché
            si apra il punto giusto compila <strong>Punto di incontro</strong>, aeroporto, stazione o porto e, nel luogo, scrivi
            nome e città («Museo del Prado, Madrid»). Nel punto di incontro puoi anche incollare un{" "}
            <strong>link di Google Maps</strong>: il cliente apre esattamente quello. Se c&apos;è solo una città compare{" "}
            <strong>Vedi la zona</strong>, e se manca il punto preciso Zefiro lo dice e invita a guardare il voucher o a scriverti.
          </>
        ),
      },
      {
        id: "messaggi",
        title: "Messaggi e notifiche",
        body: (
          <>
            Dal menu <strong>Messaggi</strong> leggi e rispondi alla chat dei clienti, con un contatore dei messaggi
            non letti. Da <strong>Impostazioni → Messaggi automatici ai clienti</strong> puoi attivare le notifiche
            sul telefono della vigilia della partenza, del primo giorno e del rientro: sono firmate con il nome
            dell&apos;agenzia e non usano l&apos;AI. Il cliente riceve anche la notifica della sera per raccontare la giornata.
          </>
        ),
      },
      {
        id: "documenti-clienti",
        title: "Documenti caricati dai clienti (facoltativo)",
        body: (
          <>
            Da <strong>Impostazioni → Documenti caricati dai clienti</strong> (spento di base) permetti ai clienti con un account
            di caricare dalla loro area, in «I tuoi dati di viaggio», una copia del passaporto o della carta d&apos;identità (PDF o
            foto, fino a 8 file da 5 MB). Il file compare nella scheda di quel cliente e lo vedete solo il cliente, tu e il tuo
            team. Potete eliminarlo sia tu sia il cliente; eliminando la scheda cliente si cancellano anche i file. Grand Route
            ospita i file per tuo conto: chiedi solo ciò che ti serve e cancella le copie a pratica chiusa.
          </>
        ),
      },
      {
        id: "richieste",
        title: "Nuove richieste e preventivi",
        body: (
          <>
            Nella pagina <strong>Clienti</strong> trovi <strong>Nuove richieste</strong>: i preventivi
            chiesti dai clienti, gli amici presentati e i viaggiatori che ti hanno scelto dalla vetrina. Con{" "}
            <strong>Diventa cliente</strong> crei la scheda e, se c&apos;è un itinerario, lo ritrovi già tra i tuoi
            viaggi. Le richieste dei clienti sono serie: con <strong>Voglio partire! Chiedi un preventivo</strong> il cliente deve
            indicare il periodo (entro 3 mesi, 3–6 o 6–12 mesi), quante persone e la spesa indicativa a persona; può mandarne al
            massimo 3 in 7 giorni e non la stessa meta due volte in 30 giorni.
          </>
        ),
      },
    ],
  },
  {
    id: "vantaggi",
    title: "16. Vantaggi per i clienti e statistiche",
    intro: "Strumenti per far tornare chi ha già viaggiato con te e per capire come va l'agenzia.",
    steps: [
      {
        id: "vantaggi-programma",
        title: "Programma fedeltà e offerte",
        body: (
          <>
            Da <strong>Impostazioni → Vantaggi per i clienti</strong> attivi il programma a punti con livelli,
            crei <strong>offerte riservate</strong> (sconti sul prossimo viaggio, partenze di gruppo, early booking)
            e inserisci le convenzioni con fornitori sul posto. Il cliente le vede nella sua area, riceve un avviso
            per le nuove offerte e può presentare un amico con un link personale. L&apos;itinerario può mostrare il
            bollino &quot;verificato&quot; dall&apos;agenzia.
          </>
        ),
      },
      {
        id: "statistiche",
        title: "Statistiche",
        body: (
          <>
            Il menu <strong>Statistiche</strong> mostra partenze e incassi per mese, destinazioni più vendute,
            stagionalità, clienti più fedeli e chi è da ricontattare dopo più di un anno e mezzo. Una pagina a parte
            raccoglie i numeri dei vantaggi: amici presentati, preventivi richiesti, offerte e punti.
          </>
        ),
      },
    ],
  },
  {
    id: "viaggiatori",
    title: "17. Vetrina per i viaggiatori",
    intro: "Chi organizza da solo può farsi aiutare da un'agenzia: puoi comparire nell'elenco.",
    steps: [
      {
        id: "vetrina",
        title: "Come funziona",
        body: (
          <>
            Da <strong>Impostazioni → Vetrina per i viaggiatori</strong> (spenta di base) scrivi una presentazione, indichi i paesi
            in cui sei specializzata, la città e l&apos;indirizzo, e carichi una copertina e fino a 6 foto (se non ne metti, si usano
            quelle della tua vetrina nella Rete). I viaggiatori ti trovano nella voce <strong>Agenzie</strong> della loro app,
            anche prima di creare un viaggio: cercano per paese (prima le agenzie specializzate) e per città. Possono chiederti un
            preventivo con la sola idea (paese, periodo, persone e spesa) o mandarti un itinerario preparato da soli. La richiesta
            può essere <strong>in esclusiva per 7 giorni</strong>: in quel periodo nessun&apos;altra agenzia la riceve per la stessa
            meta; senza esclusiva arriva al massimo a 3 agenzie. In <strong>Clienti → Nuove richieste</strong> vedi «In esclusiva
            per voi fino al…» oppure «Mandata anche ad altre N agenzie» (mai quali), e ricevi una notifica. Se c&apos;è un
            itinerario, ne trovi una copia già tra i tuoi viaggi.
          </>
        ),
      },
    ],
  },
  {
    id: "community",
    title: "18. Community",
    intro: "Uno spazio per confrontarsi con altre agenzie.",
    steps: [
      {
        id: "community-uso",
        title: "Gruppi, domande e recensioni",
        body: (
          <>
            Dal menu <strong>Community</strong> puoi pubblicare domande, recensioni di fornitori e messaggi in chat,
            entrare in gruppi aperti o su invito e creare i tuoi. I contenuti sono visibili agli altri professionisti
            iscritti, non ai clienti.
          </>
        ),
      },
    ],
  },
  {
    id: "rete",
    title: "19. Partner: la rete dei professionisti",
    intro: "Un elenco di agenzie, tour operator, agenzie locali e fornitori (trasporti, barche, cibo e vino, natura e sport, cultura e artigianato, guide, strutture, foto e assistenza) verificati, per trovare chi ti serve in ogni paese. Dal gestionale ci arrivi da Community → Partner.",
    steps: [
      {
        id: "rete-profilo",
        title: "Il tuo profilo",
        body: (
          <>
            Dal menu <strong>Partner → Il mio profilo</strong> compili i dati dell&apos;attività (partita IVA, sede, licenze e
            assicurazioni previste per il tuo tipo di attività) e scegli paesi, lingue e specializzazioni. Il team li
            controlla: quando il profilo è <strong>verificato</strong> compari nell&apos;elenco. Email, telefono e dati
            fiscali non sono pubblici. In <strong>Impostazioni → Tipo di attività</strong> scegli se sei agenzia, tour
            operator o agenzia locale.
          </>
        ),
      },
      {
        id: "rete-fornitori",
        title: "Per i fornitori (guide, autisti, strutture…): Home e Agenda",
        body: (
          <>
            I fornitori scelgono la loro <strong>famiglia</strong> alla registrazione: <strong>Trasporti</strong> (transfer, NCC,
            bus, noleggio di auto, moto e bici), <strong>Barche e mare</strong>, <strong>Cibo e vino</strong> (cantine, tartufo,
            cooking class, chef privati…), <strong>Natura e sport</strong>, <strong>Cultura e artigianato</strong> (botteghe,
            laboratori), <strong>Guide e accompagnatori</strong> (anche tour leader e interpreti), <strong>Dove stare e
            mangiare</strong> (strutture, ristoranti per gruppi, enoteche) e <strong>Foto e assistenza ai viaggiatori</strong>{" "}
            (fotografi, assistenza in aeroporto). Dentro ogni famiglia si sceglie il servizio preciso e il modulo mostra solo le
            domande utili. Nella scheda pubblica, la sezione <strong>«In breve»</strong> mostra capienza, periodo, difficoltà,
            diete e simili; licenze, polizze e autorizzazioni restano riservate. Cambiare questi dati descrittivi non rimanda il
            profilo in verifica; cambiare licenze, assicurazioni o famiglia sì. Chi cerca può scrivere anche solo «tartufo
            Piemonte» o «barca Sardegna». Negli ordini di servizio: per i fornitori che lavorano con il cibo (cantine, cooking class, chef,
            ristoranti) l&apos;ordine chiede sempre <strong>allergie e intolleranze</strong> (o «nessuna»), che il fornitore vede in
            evidenza nella sua Home, nel foglio del giorno e nel calendario; si possono aggiornare senza una nuova conferma e il
            fornitore viene avvisato. Il <strong>prezzo</strong> si sceglie <strong>a persona</strong> (il totale segue il numero di
            persone), <strong>a gruppo</strong> o altro; se il fornitore ha indicato un minimo o un massimo di persone, o i mesi in cui
            lavora, ricevi un avviso quando l&apos;ordine li supera o cade fuori stagione (si può inviare comunque).{" "}
            Per le <strong>barche</strong> (noleggio, charter, gite) l&apos;ordine ha una <strong>scheda charter</strong>: porti e orari di imbarco e sbarco, imbarcazione, equipaggio, carburante (incluso, a consumo o pieno-pieno), cosa è incluso ed escluso, itinerario, <strong>caparra</strong> (percentuale e scadenza), saldo e <strong>cauzione</strong>. Le propone il profilo del fornitore (caparra, cauzione e carburante abituali) e la compilano le due parti insieme; se cambia dopo la conferma l&apos;ordine va riconfermato. Il fornitore segna quando ha ricevuto la caparra e la cauzione e quando l&apos;ha restituita: sono promemoria, i soldi non passano da Grand Route. <strong>In caso di maltempo</strong> l&apos;ordine riporta cosa si è concordato (fa parte dell&apos;accordo: se cambia va
            riconfermato) e il fornitore può mandare un avviso «maltempo» già il giorno prima. <br />
            Chi è fornitore entra direttamente nella sua <strong>Home</strong>: in alto le cose da fare (richieste da
            confermare, servizi da fatturare, fatture scadute, messaggi), poi i servizi di <strong>oggi</strong> e dei{" "}
            <strong>prossimi 7 giorni</strong>, con tasti grandi per il telefono: <strong>Conferma</strong>,{" "}
            <strong>Chiama</strong> (l&apos;agenzia), <strong>Mappa</strong> (apre il luogo su Google Maps) e{" "}
            <strong>Messaggi</strong> (la conversazione dell&apos;ordine). Sotto c&apos;è l&apos;elenco di cosa manca alla
            vetrina per essere scelti più spesso. L&apos;<strong>Agenda</strong> mostra i servizi per settimana (da
            scorrere) o per mese (tocca un giorno per aprirlo). Sul telefono la barra in basso ha Home, Agenda, Posta,
            Servizi e Profilo.
          </>
        ),
      },
      {
        id: "rete-riconferme",
        title: "Riconferma ai tuoi clienti la sera prima",
        body: (
          <>
            La riconferma <strong>dell&apos;agenzia al fornitore</strong> si fa dall&apos;<strong>Operativo</strong>. Qui
            c&apos;è quella <strong>del fornitore verso le agenzie e i tour operator</strong>: ogni giorno dopo le 16:00 per
            ogni agenzia che non ti ha ancora riconfermato i servizi di domani (il venerdì e il sabato fino a lunedì)
            si prepara <strong>una sola email in blocco</strong> con tutti i suoi servizi, divisi per giorno e in ordine di
            orario, già scritta a tuo nome. In <strong>Agenda → Riconferma ai tuoi clienti la sera prima → Modifica</strong>{" "}
            scegli come:
            <strong> Automatico</strong> (parte da sola, una per agenzia al giorno), <strong>Lo rivedo io</strong> (ti
            avvisiamo e la email resta pronta in Agenda: la leggi, la modifichi e premi «Invia ora») o <strong>Spento</strong>.
            Puoi <strong>personalizzare apertura, chiusura e oggetto</strong> (con {"{agenzia}"}, {"{fornitore}"}, {"{quando}"}) e
            vedi subito l&apos;anteprima. Le risposte arrivano a te. Non parte se l&apos;agenzia ti ha scritto oggi in Posta, o se
            hai premuto <strong>«Riconferma ricevuta»</strong> sul servizio (utile quando riconferma per WhatsApp o
            telefono). Le riconferme che arrivano da fuori (WhatsApp, telefono, altre email) Grand Route non le vede: è voluto, per portare le conversazioni dentro il sito. Se usi altri canali, cambia tu lo stato del servizio: «Riconferma ricevuta», e con «Togli» torni indietro. Nei piani gratuiti l&apos;orario preciso può slittare entro l&apos;ora (tra le 16 e le 17 circa).
          </>
        ),
      },
      {
        id: "rete-calendario",
        title: "Calendario e impegni",
        body: (
          <>
            L&apos;<strong>Agenda</strong> è il tuo calendario dentro Grand Route: <strong>Settimana</strong> (da scorrere) e{" "}
            <strong>Mese</strong>, con i servizi confermati e da confermare. Sotto trovi <strong>I tuoi impegni</strong>: con
            «Aggiungi» segni i giorni in cui <strong>non sei disponibile</strong> (ferie, altro lavoro: nel mese sono a
            righe) o una <strong>nota</strong>. Sono privati, li vedi solo tu. Con l&apos;interruttore{" "}
            <strong>«Mostra la mia disponibilità ai partner»</strong> (spento di base) le agenzie e i professionisti con cui
            hai una <strong>collaborazione attiva</strong> vedono i tuoi giorni non disponibili nella tua scheda e,
            quando ti ordinano un servizio, ricevono un avviso se scelgono una data in cui non ci sei. Puoi mostrare
            anche i giorni già impegnati con altri servizi, senza dettagli. Non vedono mai motivi, note, clienti o
            luoghi. In fondo all&apos;Agenda, <strong>«Calendario sul telefono»</strong> ti dà un indirizzo segreto da aggiungere una volta
            sola a Google Calendar, Apple Calendario o Outlook: i servizi nuovi, spostati o annullati compaiono da soli.{" "}
            <strong>Foglio del giorno</strong>: da Home e Agenda apri la pagina con tutto quello che serve per la giornata (orari,
            punti d&apos;incontro, clienti, telefoni, note), con il tasto <strong>Stampa / Salva PDF</strong> per averla anche senza
            connessione. Il giorno del servizio puoi usare <strong>«Avvisa l&apos;agenzia»</strong> («sono sul posto», «sono in
            ritardo di… minuti», «non trovo il cliente», «problema con il mezzo»): l&apos;avviso arriva sul telefono dell&apos;agenzia
            e resta nella conversazione del servizio. A fine servizio premi <strong>«Servizio svolto»</strong>: l&apos;agenzia lo
            vede e il servizio è pronto da fatturare (puoi toglierlo finché non è in fattura).{" "}
            <strong>Documenti e scadenze</strong> (dalla Home): segni le scadenze di patente, assicurazione, licenze, revisione e certificati
            (solo nome, data e una nota: non si caricano copie dei documenti). Sono private e solo un promemoria personale: Grand
            Route non controlla né certifica i documenti. Ricevi una notifica sul telefono e una email 30 giorni prima, 7 giorni prima e il
            giorno della scadenza; quando rinnovi basta cambiare la data. In Home, <strong>«Metti Grand Route sul telefono»</strong>{" "}
            spiega come installare l&apos;app (icona nella schermata Home) e attivare le notifiche; su iPhone le notifiche
            funzionano dopo l&apos;installazione.
          </>
        ),
      },
      {
        id: "rete-statistiche",
        title: "Statistiche",
        body: (
          <>
            In <strong>Statistiche</strong> scegli il periodo (questo mese, ultimi 3 mesi, quest&apos;anno, ultimi 12
            mesi) e vedi: servizi svolti, <strong>fatturato</strong> (senza IVA) e confronto con il periodo precedente,
            incassato e ancora da incassare, in quanti giorni pagano le agenzie, il grafico mese per mese, quante richieste
            ricevi, quante accetti e in quanto tempo rispondi, le agenzie che ti fanno lavorare di più e quante volte è
            stata vista la tua vetrina. Le visite non mostrano chi è stato.
          </>
        ),
      },
      {
        id: "rete-cerca",
        title: "Cercare e scrivere",
        body: (
          <>
            In <strong>Partner → Trova</strong> scrivi quello che cerchi come lo diresti a voce («guida Kyoto», «transfer
            Sicilia», «hotel Marocco»): paese e tipo di attività si riconoscono da soli e l&apos;elenco si aggiorna
            mentre scrivi. Puoi anche scegliere paese e attività dai due menu. Aprendo una scheda leggi la
            presentazione e scrivi una richiesta: chi la riceve vede il tuo nome e i tuoi recapiti e ti risponde
            direttamente. Le richieste ricevute e inviate sono in <strong>Partner → Richieste</strong>.
          </>
        ),
      },
      {
        id: "rete-vetrina",
        title: "La tua vetrina: foto e listini",
        body: (
          <>
            In <strong>Partner → Il mio profilo</strong>, sopra i dati dell&apos;attività, personalizzi come ti vedono gli
            altri: <strong>copertina</strong> (si vede già nell&apos;elenco dei risultati), <strong>logo</strong>,
            slogan, colore del profilo, fino a 8 foto nella galleria e i <strong>listini</strong> (PDF, Excel o
            immagini). Per ogni documento scegli se lo apre ogni professionista di Grand Route o solo i tuoi partner. Senza copertina
            l&apos;elenco ti mostra come prima.
          </>
        ),
      },
      {
        id: "rete-collaborazioni",
        title: "Proporre una collaborazione",
        body: (
          <>
            Nella scheda di un professionista premi <strong>Proponi una collaborazione</strong>. Quando accetta, i dati
            dell&apos;attività di entrambi (nome, recapiti, partita IVA, sede, paesi) vengono salvati da soli nelle
            rispettive rubriche: tu lo ritrovi in <strong>Anagrafiche → Fornitori</strong>. Le proposte ricevute si
            accettano o si rifiutano da <strong>Partner → Richieste</strong>. Serve avere il proprio profilo compilato.
          </>
        ),
      },
      {
        id: "rete-ordini",
        title: "Ordini ai fornitori e lavori",
        body: (
          <>
            Con un partner si lavora con gli <strong>ordini di servizio</strong>. L&apos;agenzia ordina da{" "}
            <strong>Anagrafiche → Ordini e fatture fornitori</strong> o direttamente dal viaggio (Servizi e fornitori →
            «Ordina a un partner»); il fornitore può anche registrare lui un lavoro. L&apos;altra parte conferma, e ogni
            modifica di data, prezzo o condizioni va riconfermata. Il <strong>giorno dopo la data</strong> il servizio
            risulta svolto da solo. Si annulla fino al giorno del servizio: gratis fino alla data limite indicata, poi con
            la penale concordata. Ore di attesa, spese anticipate o sconti si aggiungono come <strong>variazioni</strong>:
            chi paga ha 3 giorni per contestarle, poi valgono come accettate. Quando la fattura arriva, con un tocco copi
            l&apos;importo nel costo del servizio del viaggio. Se hai già scritto l&apos;email di richiesta, nel nuovo ordine
            premi <strong>«Incolla l&apos;email»</strong>: data, ora, persone, percorso (pickup / drop off), tariffa e nome di
            riferimento si compilano da soli (senza intelligenza artificiale); controlli e invii.
          </>
        ),
      },
      {
        id: "rete-fatture",
        title: "Fattura precompilata per i fornitori",
        body: (
          <>
            In <strong>Partner → Servizi</strong> il fornitore trova i servizi svolti, divisi per cliente: li spunta e preme{" "}
            <strong>Prepara la fattura</strong>. La bozza si compila da sola con i dati di entrambi, le righe dei servizi e
            delle variazioni, l&apos;IVA, la ritenuta e la marca da bollo secondo le{" "}
            <strong>Impostazioni di fatturazione</strong> (da fare una volta). Si può ritoccare, poi si emette: il cliente
            la vede subito collegata agli ordini. Per renderla valida si scarica il file XML e lo si carica sul portale
            «Fatture e Corrispettivi» dell&apos;Agenzia delle Entrate o nel proprio programma. Dalle fatture si scarica
            anche l&apos;elenco per il commercialista (CSV). Per correggere una fattura emessa c&apos;è la{" "}
            <strong>nota di credito</strong>: totale (annulla la fattura e i servizi tornano da fatturare) o parziale (es. una
            differenza di prezzo: il cliente paga solo il resto). Le fatture scadute vengono <strong>sollecitate da sole</strong>{" "}
            1, 7, 15 e 30 giorni dopo la scadenza (si può spegnere nelle impostazioni) e c&apos;è il tasto «Manda un sollecito
            ora». Grand Route non invia le fatture allo SDI e non sostituisce il commercialista.
          </>
        ),
      },
      {
        id: "rete-posta",
        title: "Posta con i partner",
        body: (
          <>
            La <strong>Posta</strong> (nel gestionale sta solo in <strong>Messaggi → Posta con i partner</strong>; i fornitori
            (guide, autisti, strutture…), che non hanno il gestionale, la trovano nel menu della sezione Partner) funziona come un&apos;email, ma tutta dentro Grand Route: scrivi a uno
            o più partner con cui hai una collaborazione, con oggetto, testo e <strong>allegati</strong> (fino a 20 file da
            25 MB, anche trascinandoli). Le cartelle sono <strong>In arrivo, Richieste di servizio, Inviati, Preferiti, Archiviati e Tutti</strong>;
            la ricerca guarda oggetto, testo, nomi degli allegati e partner. Come in Outlook, la <strong>risposta si scrive in alto</strong> (il riquadro cresce mentre scrivi e la bozza resta salvata
            se cambi pagina) e sotto c&apos;è la conversazione, dal messaggio più recente; in quelle lunghe i messaggi in mezzo si
            aprono con «Mostra messaggi precedenti». Puoi rispondere,
            <strong> inoltrare</strong> (anche con gli allegati), segnare come da leggere, aggiungere ai preferiti, archiviare e
            aggiungere un partner alla conversazione. Ogni <strong>ordine di servizio ha la sua conversazione</strong>: la
            richiesta parte già scritta nel formato delle vostre email (RICHIESTA SERVIZIO – data – nome × pax) e conferme,
            modifiche, variazioni, fatture e solleciti compaiono come righe di cronologia, con la scheda dell&apos;ordine in
            alto per confermare con un tocco. Per i nuovi messaggi arriva una notifica sul telefono e, al massimo ogni 10
            minuti per conversazione, un&apos;email di avviso. <strong>Zefiro è facoltativo</strong>: «Chiedi a Zefiro» trova le
            conversazioni da una domanda («la conferma del transfer Deluca»), e dentro una conversazione può riassumerla o
            preparare una bozza di risposta (costano pochi centesimi dal contatore AI). Per ora si scrive solo ai partner
            registrati su Grand Route.
          </>
        ),
      },
      {
        id: "team-posta",
        title: "Team: chi segue la posta, interni e smistamento",
        body: (
          <>
            Con un <strong>account aziendale</strong> ogni conversazione ha una persona che la segue («Lo segue»): chi scrive per
            primo, chi segue il viaggio (per le richieste di servizio) oppure, se nessuno, la <strong>Posta generale</strong>, che
            vedono i titolari. I titolari vedono tutta la posta, tranne le conversazioni che un altro titolare rende
            <strong> private</strong>; gli altri colleghi vedono solo quelle che seguono. Da dentro la conversazione si può
            <strong> prendere in carico</strong>, <strong>passare a un collega o a un reparto</strong> con una nota interna (il
            partner non la vede) o rimetterla nella posta generale. Letto, preferiti e archivio sono personali.
            In <strong>Account → Team e reparti → Reparti e smistamento</strong> ogni persona indica il suo ruolo, il <strong>reparto</strong>
            (Direzione, Booking, Operativo, Contabilità), il numero interno e se è <strong>contattabile dai partner</strong>: chi
            scrive all&apos;agenzia può scegliere una persona o un reparto invece di scrivere a tutti. Nelle ferie si indica un
            <strong> sostituto</strong>: a lui vanno le conversazioni nuove e gli avvisi, e vede anche quelle già aperte di chi
            sostituisce. I titolari decidono lo <strong>Smistamento</strong>: chi riceve le <strong>riconferme</strong> dei
            fornitori (ognuno quelle delle proprie pratiche, oppure una persona sola; con la copia a chi segue la pratica o
            all&apos;addetto), le nuove richieste di servizio, le fatture e i messaggi generali.
          </>
        ),
      },
      {
        id: "giro-zefiro",
        title: "Il giro guidato di Zefiro",
        body: (
          <>
            Quando ti registri, <strong>Zefiro ti fa fare il giro del gestionale</strong>: compare grande, oscura tutto tranne
            la parte di cui parla, ti indica i pulsanti con la manina e si sposta da una tappa all&apos;altra. Alcune tappe sono
            interattive: con «Compila per me» scrive dei <strong>dati di esempio</strong> (un cliente e un viaggio contrassegnati
            «esempio») e tu premi i pulsanti veri per crearli. Alla fine puoi <strong>cancellare gli esempi</strong> con un clic o
            tenerli per fare pratica; i tuoi dati veri non vengono mai toccati. Puoi <strong>saltare il giro</strong> quando vuoi
            con «Salta il tutorial», e puoi trascinare Zefiro dove preferisci: a giro finito resta piccolo proprio lì. Per
            rifarlo: <strong>Account → Rifai il giro con Zefiro</strong>.
          </>
        ),
      },
      {
        id: "verifica-due-passaggi",
        title: "Sicurezza: la verifica in due passaggi",
        body: (
          <>
            Da <strong>Account → Sicurezza e accesso</strong> puoi attivare la <strong>verifica in due passaggi</strong>: oltre
            alla password, per entrare serve un codice di 6 cifre generato da un&apos;app di autenticazione sul telefono
            (Google Authenticator, Microsoft Authenticator, 1Password, Authy). Inquadri il codice QR, scrivi il primo codice e
            sei a posto. Dai prossimi accessi, dopo la password, Grand Route chiede il codice. Consigliamo di registrare{" "}
            <strong>due dispositivi</strong> (per esempio telefono e tablet): se perdi il telefono, con l&apos;altro entri
            comunque. Se non hai più nessun dispositivo, scrivi a privacy@grandroute.it: dopo aver verificato che sei tu,
            togliamo il secondo passaggio dall&apos;account. È facoltativa, ma la consigliamo a tutte le agenzie perché
            protegge i dati dei clienti (passaporti, contatti): prima del lancio diventerà obbligatoria per le agenzie.
          </>
        ),
      },
      {
        id: "cambia-email",
        title: "Cambiare l'email di accesso",
        body: (
          <>
            In <strong>Account → Sicurezza e accesso → Email di accesso</strong> premi <strong>«Cambia email»</strong> e scrivi il
            nuovo indirizzo. Arrivano due email, una al nuovo indirizzo e una a quello di adesso: apri il link in{" "}
            <strong>tutte e due</strong>. Solo allora il cambio vale, così nessuno può portarti via l&apos;account. La password resta
            la stessa. È anche l&apos;indirizzo che vedono clienti, fornitori e colleghi: conviene usare quello
            dell&apos;agenzia, non quello personale.
          </>
        ),
      },
      {
        id: "elimina-account",
        title: "Eliminare l'account",
        body: (
          <>
            Da <strong>Account → Sicurezza e accesso → Elimina l&apos;account</strong> (scrivendo ELIMINA per conferma). Per i
            professionisti è una <strong>richiesta</strong>, che puoi annullare: il team di Grand Route la chiude entro 30 giorni.
            Clienti, viaggi, fornitori e documenti vengono cancellati; ordini, fatture e messaggi con i partner restano, con il
            nome «Account eliminato», perché servono anche a loro. Per clienti e viaggiatori l&apos;eliminazione è immediata.
          </>
        ),
      },
      {
        id: "chiedi-zefiro",
        title: "Un dubbio? Chiedi a Zefiro (o al team)",
        body: (
          <>
            In ogni tappa del giro c&apos;è <strong>«Hai un dubbio? Chiedi a Zefiro»</strong>, e lo stesso trovi cliccando
            Zefiro in qualsiasi pagina (<strong>«Come funziona…?»</strong>). Scrivi la domanda come la diresti a voce: Zefiro
            risponde subito leggendo questa guida e le risposte già date dal team. Se non lo sa, o se la risposta non ti basta
            («Non basta: chiedi al team»), la domanda arriva al <strong>team di Grand Route</strong>, che ti risponde: ricevi un
            avviso e la risposta resta in <strong>Account → Le mie domande</strong>. Da Zefiro e dalla stessa pagina puoi anche
            mandare <strong>un&apos;idea o dirci cosa manca</strong>: le leggiamo tutte e ci servono a migliorare il sito.
          </>
        ),
      },
      {
        id: "team-zefiro",
        title: "Team: Zefiro, budget condiviso e avvisi",
        body: (
          <>
            Il <strong>briefing di Zefiro</strong> in Home ha un selettore <strong>I miei viaggi / Tutti</strong>: con «I miei
            viaggi» guarda solo i viaggi che segui tu (per i colleghi è la scelta di base, per i titolari «Tutti»). Il
            <strong> budget giornaliero di Zefiro è dell&apos;agenzia</strong>: i consumi di tutte le persone si sommano, e nelle
            Impostazioni, sotto «Consumi di Zefiro», i titolari vedono chi ha usato quanto; i limiti di richieste all&apos;ora e al
            giorno restano per persona. L&apos;<strong>avviso «il viaggio parte tra 3 giorni»</strong> arriva sul telefono a chi
            segue il viaggio (o al suo sostituto in ferie), e ai titolari se non lo segue nessuno. Nella chat con il cliente i
            messaggi dei colleghi compaiono con il loro nome, e con «Tu» quelli che hai scritto tu.
          </>
        ),
      },
      {
        id: "team-registro",
        title: "Team: registro delle modifiche",
        body: (
          <>
            Con un account aziendale il sito tiene un <strong>registro delle modifiche</strong>: chi ha cambiato cosa e quando su
            viaggi, attività, servizi, pagamenti, documenti, clienti, fornitori, operativo e ruoli del team. Lo leggono i
            titolari in <strong>Account → Team e reparti → Registro delle modifiche</strong>, con i filtri per persona, tipo e periodo. Dentro ogni
            viaggio la sezione <strong>Cronologia modifiche</strong> mostra la storia di quel viaggio a tutti i colleghi: serve
            quando in un&apos;emergenza qualcuno corregge il lavoro di un altro. Le modifiche ripetute sullo stesso elemento
            entro 10 minuti diventano una riga sola, e le attività aggiunte di seguito (per esempio da un itinerario creato con
            Zefiro) si raggruppano. Dei <strong>dati personali dei clienti</strong> e dei contatti dei fornitori si registra solo
            quale campo è cambiato, mai il valore (niente numeri di passaporto nel registro). Le modifiche si conservano 12 mesi;
            il registro parte da quando l&apos;agenzia lavora con un team.
          </>
        ),
      },
      {
        id: "rete-valutazioni",
        title: "Valutazioni anonime",
        body: (
          <>
            Puoi dare un voto <strong>positivo o negativo</strong>, senza testo e senza nome: nessuno, nemmeno il
            valutato, vede chi ha votato, e i totali compaiono dal terzo voto. Non si valuta chi fa il tuo stesso
            mestiere (un&apos;agenzia non valuta le agenzie, una guida non valuta le guide).
          </>
        ),
      },
    ],
  },
];
