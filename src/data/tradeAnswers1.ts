import type { TradeAnswer } from "./tradeAnswers";

// Emergenze, esigenze particolari, documenti, bagagli, voli e hotel. Regole: docs/ZEFIRO-MESTIERE.md
export const TRADE_1 = {
  come_ieri: {
    s: "Non so a quale viaggio ti riferisci, e non voglio indovinare. Scrivimi il nome del cliente o il titolo del viaggio di partenza.",
    m: `Se il viaggio è già su Grand Route scrivi «duplica il viaggio di …»: ne fai una copia e cambi destinazione e notti.
Se il paese è diverso conviene partire da un viaggio nuovo e riprendere solo stile, budget e numero di persone.
Una notte in più cambia voli, quota e a volte la stagione tariffaria: il prezzo va rifatto, non aggiustato.`,
    go: ["viaggi"],
  },

  // ——— emergenze ———
  volo_cancellato: {
    s: "Adesso, in quest'ordine: 1) niente biglietti nuovi di tasca propria prima di aver sentito la compagnia; 2) chiedere subito un altro volo, al banco e insieme dall'app o dal telefono; 3) farsi scrivere il motivo della cancellazione; 4) tenere tutte le ricevute.",
    m: `Il cliente sceglie tra un altro volo appena possibile, un volo in un'altra data o il rimborso del biglietto.
Se parte dall'Unione Europea, o ci arriva con una compagnia europea, ha diritto ad assistenza: pasti, due comunicazioni, hotel e trasferimento se serve la notte.
La compensazione (250, 400 o 600 euro secondo la distanza) spetta se è stato avvisato meno di 14 giorni prima e la causa non è una circostanza straordinaria, come il maltempo. È una cosa in più rispetto al rimborso.
Tu intanto avvisa hotel, transfer ed escursioni della prima notte, perché non segnino un mancato arrivo.
Se il volo è dentro un pacchetto, è l'organizzatore a dover trovare la soluzione: chiamalo subito.
Le regole europee sono state riviste, ma le novità valgono dal 23 ottobre 2027: fino ad allora resta il regolamento 261 del 2004.`,
    copy: `Ho visto del volo, ci sto già lavorando.
1. Vai al banco della compagnia e chiedi il primo volo disponibile. Prova anche dall'app.
2. Non comprare altri biglietti prima di avermi sentito.
3. Fatti dare per iscritto il motivo della cancellazione e tieni gli scontrini di pasti, taxi e hotel.
Ti aggiorno entro [ora].`,
  },
  documento_perso: {
    s: "Passi in ordine: 1) denuncia alla polizia del posto; 2) contattare l'ambasciata o il consolato italiano; 3) portare denuncia, fototessere e una copia del documento, se c'è; 4) avvisare te e la compagnia aerea.",
    m: `Per rientrare il consolato può rilasciare un documento di viaggio provvisorio (ETD): vale solo per tornare in Italia, e i consolati onorari di solito non lo rilasciano.
Con l'ETD non si prosegue il giro: le tappe e gli scali in altri paesi vanno rivisti.
Numeri e indirizzi sono su viaggiaresicuri.it e sul sito dell'ambasciata, con il numero per le emergenze.
Se il documento ricompare dopo la denuncia non si può più usare.
Controlla la polizza: molte rimborsano le spese per rifare i documenti, con la denuncia.`,
    cm: ["emergenze"],
    copy: `Niente panico, succede più spesso di quanto pensi. Fai così:
1. Vai alla polizia e fai la denuncia di smarrimento, tieni l'originale.
2. Chiama il consolato italiano: ti mando il numero tra un attimo.
3. Prepara due fototessere e, se ce l'hai, la foto del documento.
Non cambiare il volo da solo: lo guardiamo insieme appena sai quando è pronto il documento.`,
  },
  furto: {
    s: "Prima la sicurezza, poi i soldi: 1) allontanarsi e stare in un posto tranquillo; 2) bloccare subito tutte le carte, anche sul telefono; 3) denuncia alla polizia appena possibile; 4) avvisare te e l'assicurazione.",
    m: `Il blocco si fa dall'app della banca o dal numero per chi chiama dall'estero: cercalo sul sito ufficiale della banca, non su un annuncio.
Se hanno preso il telefono: bloccarlo da un altro dispositivo e cambiare le password di email e banca.
Contanti d'emergenza: carta virtuale sul telefono, un familiare che invia denaro con un servizio di trasferimento, un aiuto dall'hotel.
Se manca anche il documento serve il consolato italiano.
La denuncia è necessaria per qualsiasi rimborso: controllare che ci sia l'elenco di quello che è stato rubato.`,
    c: ["emergenze"],
  },
  bagaglio_smarrito: {
    s: "Prima di uscire dalla zona bagagli: 1) andare all'ufficio Lost & Found; 2) far aprire il PIR, la denuncia di mancata consegna, e tenere il codice; 3) lasciare l'indirizzo dell'hotel e un telefono; 4) comprare solo il necessario e tenere gli scontrini.",
    m: `Se è già uscito, contattare subito la compagnia dal sito o dall'aeroporto: senza PIR diventa tutto più difficile.
Con il codice del PIR si segue la valigia online. Di solito quando arriva la portano in hotel.
Se il cliente cambia città, va comunicato ogni nuovo indirizzo con le date.
Tempi del reclamo scritto: 7 giorni dalla consegna se è danneggiata, 21 giorni dalla riconsegna se è arrivata in ritardo. Dopo 21 giorni si considera persa.
Con più voli ci si rivolge di solito alla compagnia dell'ultimo tratto.
Guarda anche la polizza di viaggio: spesso copre gli acquisti di prima necessità dopo alcune ore di ritardo.`,
    copy: `Tranquillo, la maggior parte delle valigie si ritrova in pochi giorni.
Adesso: vai all'ufficio bagagli smarriti PRIMA di uscire, fatti fare il PIR e mandami una foto del foglio.
Lascia l'indirizzo dell'hotel. Compra pure il necessario per stasera e tieni gli scontrini.
Se cambi hotel dimmelo, così aggiorniamo l'indirizzo.`,
  },
  coincidenza_persa: {
    s: "Dipende dal biglietto. Se i voli sono su un biglietto unico, la compagnia deve portarlo a destinazione e, se serve la notte, di regola pensare a hotel e pasti. Con biglietti separati il secondo volo di solito è perso e la notte è a carico del cliente.",
    m: `Subito: banco trasferimenti della compagnia, o app e telefono se c'è fila. Chiedere la carta d'imbarco nuova e i buoni per hotel e pasti.
Se i buoni non li danno, tenere le ricevute: le spese ragionevoli si chiedono dopo.
Non saltare un volo e proseguire in altro modo senza dirlo alla compagnia: può annullare le tratte che restano, ritorno compreso.
Chiedere dove sono le valigie: di solito seguono il nuovo volo.
Con biglietto unico e arrivo con almeno 3 ore di ritardo può spettare anche la compensazione europea, se la causa dipende dalla compagnia.
Tu avvisa hotel e transfer dell'arrivo in ritardo.`,
  },
  rientro_urgente: {
    s: "Prima la persona, poi la logistica: 1) chiedi dove si trova, chi c'è insieme e se ha il documento a portata di mano; 2) chiama la compagnia del volo di ritorno, prima di comprarne uno nuovo; 3) chiama l'assicurazione, che può coprire il rientro anticipato.",
    m: `Il biglietto si può a volte modificare per motivi gravi: chiedi condizioni e documenti richiesti (di solito un certificato).
Se conviene comprare un volo nuovo, controlla che non faccia decadere il resto della prenotazione.
Molte polizze chiedono di essere avvisate prima di spendere, altrimenti non rimborsano. Fatti dare un numero di pratica.
Avvisa hotel, transfer e corrispondente: le notti non godute a volte si recuperano se lo si dice subito.
Verifica orari e posti veri prima di dare un'ora al cliente.
Una persona sola come riferimento, messaggi brevi, una cosa da fare per volta.`,
    copy: `Mi dispiace molto. Penso io al rientro, tu pensa ai tuoi.
Mi servono solo due cose: dove sei adesso e se hai il documento con te.
Ti scrivo appena ho il primo volo possibile, entro [ora].`,
  },
  sciopero: {
    s: "Muoviti prima del giorno dello sciopero: controlla se il volo o il treno è confermato, chiedi alla compagnia se si può cambiare senza costi e tieni pronta una sola alternativa vera, non tre ipotesi.",
    m: `In Italia ENAC pubblica i voli garantiti: in genere sono protette le fasce 7-10 e 18-21.
Alternative da valutare: anticipare al giorno prima con una notte vicino all'aeroporto, partire da un altro aeroporto, fare la prima parte in treno o in auto.
Se il volo viene cancellato restano il diritto a un altro volo o al rimborso, e l'assistenza. La compensazione dipende da chi sciopera: se è il personale della compagnia di solito spetta, se sono i controllori di volo o l'aeroporto no.
Scrivi al cliente prima che legga la notizia da solo: cosa sai, cosa stai facendo, quando lo richiami.
Avvisa hotel e transfer del possibile arrivo in ritardo.`,
    copy: `Per il giorno della partenza è previsto uno sciopero. Per ora il tuo volo risulta [confermato / da confermare].
Ho già pronta un'alternativa: [alternativa]. Ti aggiorno entro [giorno e ora], nel frattempo non devi fare niente.`,
  },
  clima_rischio: {
    s: "Rischio stagionale vuol dire probabilità, non certezza. Se si parte lo stesso, tre cose: tariffe modificabili, tappe spostabili e una polizza stipulata prima che ci sia un'allerta.",
    m: `Leggi nella polizza se eventi naturali e maltempo sono compresi, in quali casi e fino a quale importo: un evento già annunciato di solito è escluso.
Metti all'inizio del viaggio le esperienze che dipendono dal mare o dal cielo, così c'è tempo per recuperarle.
Tieni un giorno libero prima del volo di rientro se l'ultima tappa è un'isola.
Per seguire la situazione: viaggiaresicuri.it e il servizio meteo ufficiale del paese.
Dillo per iscritto al cliente: periodo, cosa può succedere, cosa copre la polizza. Decide lui con le informazioni giuste.`,
    c: ["clima"],
  },
  allerta_meteo: {
    s: "Non rassicurare e non annullare d'istinto: guarda l'allerta ufficiale (zona, livello, ore), chiedi alla compagnia e all'hotel se sono operativi, poi decidi con il cliente. Se le autorità dicono di non muoversi, non si parte.",
    m: `Fonti: viaggiaresicuri.it, protezione civile e servizio meteo del paese, stato del volo sul sito della compagnia.
Se il volo parte e il cliente rinuncia, in genere valgono le penali normali. Se la compagnia cancella, spettano un altro volo o il rimborso.
In un pacchetto, se circostanze straordinarie sul posto toccano davvero il viaggio, il cliente può recedere senza penali: serve una situazione documentata, non un timore.
Chiama subito l'assicurazione e fatti dire per iscritto cosa copre.
Proponi due strade concrete: spostare di qualche giorno o cambiare la prima tappa.
Dai al cliente un orario preciso per il prossimo aggiornamento e rispettalo.`,
    cm: ["emergenze"],
  },
  malato_prima: {
    s: "Digli così: prima pensa a stare bene e senti il medico, alla pratica ci penso io. Poi, appena può, un certificato con la data di oggi: di solito serve all'assicurazione.",
    m: `Controlla subito se c'è la polizza annullamento e in quanti giorni va fatta la denuncia: i tempi sono spesso brevi.
Annullare presto costa meno: la penale di solito cresce avvicinandosi alla partenza.
Prima di annullare chiedi a hotel e compagnia se si può spostare. In un pacchetto il viaggio si può cedere a un'altra persona avvisando almeno 7 giorni prima.
Se viaggia con altri, chiedi se partono lo stesso: cambia il costo della camera.
Se può partire o no lo decide il medico, non l'agenzia.`,
    copy: `Prima di tutto pensa a rimetterti, al viaggio ci penso io.
Quando puoi, chiedi al medico un certificato con la data di oggi e mandamelo: serve per l'assicurazione.
Intanto controllo le condizioni e le possibilità di spostare. Ti scrivo entro [ora] con le opzioni chiare.`,
  },
  hotel_diverso: {
    s: "Prima di cambiare hotel: foto e video adesso, reclamo alla reception con il nome di chi risponde, richiesta di un'altra camera per stanotte. Intanto tu chiami il fornitore che ha venduto la camera.",
    m: `Il cliente non deve andarsene di sua iniziativa: rischia di pagare due volte.
Chiedi al fornitore, per iscritto, una soluzione entro un'ora precisa: altra camera, altro hotel o rimborso.
Distingui: camera diversa da quella confermata (il voucher parla chiaro) o aspettativa diversa dalle foto (si risolve con una cortesia).
In un pacchetto l'organizzatore deve rimediare in tempi ragionevoli. Se non lo fa, il cliente può arrangiarsi e chiedere le spese.
Se si sposta: verifica disponibilità vera, chi paga e la conferma scritta che la prima prenotazione è chiusa senza penali.`,
    copy: `Hai fatto bene a scrivermi. Mandami foto e un breve video della camera, e dimmi con chi hai parlato alla reception.
Chiedi intanto un'altra camera per stanotte. Io sto chiamando il fornitore: ti do una risposta entro [ora].
Non lasciare l'hotel prima di avermi sentito, così non rischi di pagare due volte.`,
  },

  // ——— accessibilità ed esigenze ———
  allergia_cartello: {
    s: "Ecco una frase breve in quattro lingue. Se la lingua del posto è un'altra falla preparare all'hotel o al corrispondente. In ogni caso, per un'allergia grave, falla controllare a una persona madrelingua.",
    m: `Scrivi l'alimento preciso con i derivati: «arachidi, olio e farina di arachidi», non solo «frutta secca».
Stampane due copie e tieni la foto sul telefono. In cucina vale più un foglio che una frase detta a voce.
Le medicine d'emergenza prescritte dal medico viaggiano nel bagaglio a mano, con la prescrizione, anche in inglese.
Se il ristorante non è sicuro della risposta, si cambia ristorante.`,
    copy: `ITALIANO: Ho un'allergia grave a [alimento]. Anche una piccola traccia può farmi stare molto male. Il piatto contiene [alimento] o è stato preparato con gli stessi utensili? Se non è sicuro me lo dica, grazie.

ENGLISH: I have a severe allergy to [food]. Even a small trace can make me very ill. Does this dish contain [food], or was it prepared with the same utensils? If you are not sure, please tell me. Thank you.

ESPAÑOL: Tengo una alergia grave a [alimento]. Incluso una pequeña cantidad puede ponerme muy mal. ¿Este plato contiene [alimento] o se ha preparado con los mismos utensilios? Si no está seguro, dígamelo, por favor. Gracias.

FRANÇAIS : J'ai une allergie grave à [aliment]. Même une trace peut me rendre très malade. Ce plat contient-il [aliment] ou a-t-il été préparé avec les mêmes ustensiles ? Si vous n'êtes pas sûr, dites-le-moi, s'il vous plaît. Merci.`,
  },
  allergia_grave: {
    s: "Piano prudente in quattro punti: 1) parere del medico e farmaci d'emergenza con prescrizione; 2) avviso scritto a compagnia, hotel e ristoranti, con risposta scritta; 3) frase tradotta da mostrare in cucina; 4) ospedale più vicino segnato per ogni tappa.",
    m: `Compagnia aerea: avvisala alla prenotazione. Di solito non garantisce un volo senza un certo alimento: conviene portarsi il proprio cibo.
Farmaci sempre nel bagaglio a mano, con prescrizione in inglese. Quanti portarne lo dice il medico.
Hotel: preferisci chi sa spiegare come evita le contaminazioni. Un appartamento con cucina è un buon paracadute.
Assicurazione: l'allergia è una condizione già nota. Leggi se va dichiarata e se è coperta.
Le escursioni lontane da un ospedale vanno valutate con la famiglia.
Non promettere mai «senza rischio»: puoi garantire le verifiche fatte, non il risultato.`,
    cm: ["emergenze"],
  },
  sedia_rotelle: {
    s: "Quattro conferme scritte prima di proporre: assistenza in aeroporto, veicolo con pedana o rampa, camera con doccia a filo e misure delle porte, percorsi e bagni delle visite.",
    m: `Chiedi subito: sedia manuale o elettrica, misure e peso, tipo di batteria, se la persona fa qualche passo, se viaggia con qualcuno.
Assistenza in aeroporto: va chiesta alla compagnia almeno 48 ore prima della partenza. È gratuita.
La sedia viaggia gratis sui voli dall'Unione Europea. Per quella elettrica la compagnia vuole i dati della batteria: mandali per tempo.
Hotel: «accessibile» sul sito non basta. Chiedi foto del bagno, larghezza delle porte, altezza del letto, gradini all'ingresso.
In città controlla ascensori della metro e fondo stradale: a volte la soluzione è un taxi accessibile, da prenotare.
Prevedi meno tappe, pause e un'alternativa per ogni giorno.`,
    cm: ["trasporti"],
  },
  mobilita: {
    s: "Prima di proporre chiedi quanto cammina, se fa le scale e se usa un ausilio. Poi verifica per iscritto tre cose: hotel, trasferimenti e visite.",
    m: `Domande gentili e concrete: «quanti minuti cammina senza fermarsi?», «riesce a salire su un minibus?», «preferisce la doccia o la vasca?».
Hotel: ascensore vero, pochi gradini all'ingresso, camera vicina all'ascensore, doccia comoda.
Aeroporto: assistenza gratuita, da chiedere alla compagnia almeno 48 ore prima.
Trasferimenti porta a porta e guida privata: costano di più, ma fanno risparmiare fatica.
Visite: distanze a piedi, panchine, bagni, ingresso prioritario.
Una cosa importante al giorno e un pomeriggio leggero. Mai dare per scontato: si chiede, senza imbarazzo.`,
    cm: ["trasporti"],
  },
  hotel_accessibile: {
    s: "Non fidarti della parola «accessibile»: chiedi all'hotel per iscritto, con foto, se l'ascensore arriva al piano, quanti gradini ci sono dalla strada alla camera, se la doccia è a filo pavimento e se ci sono maniglie.",
    m: `Chiedi anche: larghezza della porta del bagno, sedile in doccia, altezza del letto, distanza tra camera e colazione.
Ascensore «vero»: a volte parte dal primo piano o non arriva all'ultimo.
Guarda dove si ferma il taxi: una via pedonale o in salita annulla tutto il resto.
Fai scrivere «camera accessibile garantita», non «su richiesta».
Leggi le recensioni recenti cercando «gradini», «scale», «steps», «lift».`,
    copy: `Buongiorno,
per una persona con difficoltà a camminare vi chiediamo di confermarci per iscritto, se possibile con foto:
- l'ascensore arriva al piano della camera?
- quanti gradini ci sono dalla strada alla camera e alla sala colazione?
- la doccia è a filo pavimento? Ci sono maniglie o un sedile?
- la camera è garantita o su richiesta?
Date: [date]. Grazie e buon lavoro.`,
  },
  ipovedente: {
    s: "Punta su esperienze che si vivono con mani, naso, orecchie e palato, con una guida abituata a descrivere. E chiedi alla persona cosa vede e cosa la aiuta: cambia molto da caso a caso.",
    m: `Idee: laboratori di cucina o ceramica, mercati, degustazioni, concerti, giardini, barca, musei con percorsi tattili o audiodescrizione (da verificare sul sito del museo).
Guida privata meglio del gruppo: ritmo libero e descrizioni.
Aeroporto: assistenza gratuita da chiedere alla compagnia almeno 48 ore prima.
Cane guida: regole diverse per compagnia e paese, da verificare presto.
Hotel: camera vicina all'ascensore e un giro di orientamento all'arrivo.
Documenti di viaggio in un testo leggibile dal telefono, non in una foto.`,
    cm: ["vedere"],
  },
  autismo: {
    s: "La chiave è la prevedibilità: poche tappe, stesso hotel più giorni, programma mostrato prima con foto e sempre una via d'uscita. Chiedi alla famiglia cosa lo fa stare bene e cosa lo mette in difficoltà.",
    m: `Prepara un racconto per immagini: aeroporto, aereo, hotel, camera, luoghi. Basta un documento semplice.
Aeroporto: chiedi alla compagnia l'assistenza, e all'aeroporto se usa il cordoncino dei girasoli (Sunflower) o un varco prioritario.
Voli diretti e in orari tranquilli. Cuffie antirumore e cibo conosciuto nel bagaglio a mano.
Hotel piccolo, camera silenziosa, pasti a orari fissi. Chiedi se si può mangiare prima degli altri.
Una sola attività al giorno, nelle ore meno affollate, con un'alternativa pronta.
La famiglia è l'esperta: proponi, ascolta e correggi.`,
    cm: ["clima"],
  },
  gravidanza: {
    s: "La prima domanda va al medico: è lui a dire se e quando si può partire. Tu puoi preparare un viaggio comodo: volo corto o diretto, pochi spostamenti, un buon ospedale vicino e una polizza che copra la gravidanza.",
    m: `Compagnia aerea: di solito dalla 28ª settimana può chiedere un certificato, e nelle ultime settimane non accetta a bordo. Le regole cambiano: verificale prima di prenotare.
Assicurazione: controlla fino a quale settimana copre, se include il parto prematuro e le cure del neonato.
Da chiedere al medico: vaccini, zanzare (Zika, dengue, malaria), altitudine, caldo.
Posto corridoio, pause, scarpe comode, niente sterrato o barche veloci.
Tariffe modificabili: è il viaggio in cui servono davvero.
Nel bagaglio a mano una copia della cartella e i farmaci prescritti.`,
    c: ["salute"],
  },
  dieta: {
    s: "Ci si organizza con poco: hotel avvisato prima, due o tre indirizzi per tappa e uno spuntino di riserva per i trasferimenti. Quanto sia facile dipende dal posto: ecco cosa si mangia lì.",
    m: `Chiedi quanto è stretta la scelta: vegano o vegetariano? E brodi, burro, salsa di pesce, miele?
Avvisa l'hotel per iscritto, soprattutto per la colazione, che spesso è il pasto più difficile.
Volo: il pasto speciale si chiede alla compagnia almeno 24-48 ore prima.
Escursioni con pranzo: segnalalo a ogni fornitore, uno per uno.
Prepara la frase nella lingua locale con l'elenco di quello che NON mangia: «vegano» da solo non sempre si capisce.
Nomi e orari dei ristoranti vanno verificati poco prima della partenza.`,
    c: ["cucina"],
  },
  celiaco: {
    s: "Si gestisce con tre mosse: avviso scritto a hotel e compagnia, una frase nella lingua del posto che parli anche di contaminazione, e pochi ristoranti scelti prima.",
    m: `Hotel: chiedi pane confezionato, tostapane separato e chi è il referente in cucina.
Volo: il pasto speciale si prenota almeno 24-48 ore prima, più uno spuntino in borsa.
Ristoranti: le associazioni celiachia di molti paesi hanno elenchi di locali. Chiama comunque: i menu cambiano.
Attenzione a salsa di soia, fritti nello stesso olio, zuppe e salse addensate.
Per le allergie gravi serve un piano con il medico e i farmaci nel bagaglio a mano.
Mai scrivere «garantito»: scrivi «confermato dalla struttura il …».`,
    c: ["cucina"],
    copy: `Buongiorno,
una persona della prenotazione [nome e date] non può mangiare [glutine / alimento], nemmeno in tracce.
Vi chiediamo di confermarci se a colazione e a cena ci sono piatti sicuri, preparati con utensili e superfici separate, e con chi può parlare in cucina all'arrivo.
Grazie.`,
  },
  religione: {
    s: "Chiedilo direttamente, con naturalezza: «c'è qualcosa di cui devo tener conto per cibo, orari o luoghi?». Ogni persona osserva a modo suo, e una domanda vale più di qualsiasi supposizione.",
    m: `Cibo: halal, kosher o altro. Chiedi se serve una certificazione o basta evitare alcuni alimenti.
Orari: preghiere, giorno di riposo, digiuni. Evita trasferimenti e visite in quei momenti.
Hotel: camera tranquilla, frigorifero, distanza a piedi dal luogo di culto.
Luoghi di culto: indirizzi e orari vanno verificati con la comunità del posto.
Pasto speciale in volo: si chiede almeno 24-48 ore prima, meglio alla prenotazione.
Controlla se il viaggio cade durante una festività che cambia aperture e trasporti.`,
    cm: ["usanze"],
  },
  volo_paura: {
    s: "Cose che aiutano: volo diretto al mattino, posto corridoio vicino alle ali, arrivo in aeroporto senza fretta, equipaggio avvisato all'imbarco e qualcosa da fare già scelto per ogni ora.",
    m: `Vicino alle ali si sente meno il movimento.
Se il volo è lungo, per alcuni uno scalo comodo è un sollievo, per altri raddoppia l'ansia. Chiedilo.
Raccontagli prima cosa succede: rumore del carrello, turbolenza, tempi. Sapere riduce la paura.
Poca caffeina, niente alcol, respirazione lenta, cuffie, film già scaricati.
Dillo all'equipaggio: ci sono abituati.
Se la paura è forte, consiglia con delicatezza uno psicologo o uno dei corsi per chi ha paura di volare. Eventuali farmaci li decide solo il medico.`,
  },
  ansioso: {
    s: "Togli le sorprese: un foglio per giorno con orari, foto dei posti, chi c'è ad aspettare e un numero da chiamare. E lascia sempre un piano B già scritto.",
    m: `Prima di partire: una telefonata di dieci minuti per ripassare i primi due giorni. Sono quelli che spaventano di più.
Transfer con il cartello del nome, primo hotel comodo, niente incastri stretti.
Poche tappe, stesso ritmo ogni giorno, tempo libero dichiarato nel programma.
Scrivi «se succede questo, fai così»: volo in ritardo, valigia, malessere, telefono scarico.
Decidete quando vi sentite: un messaggio al giorno alla stessa ora tranquillizza più di «chiamami quando vuoi».
Se l'ansia è forte, è giusto che ne parli con un professionista: noi possiamo solo rendere il viaggio più semplice.`,
    cm: ["sicurezza"],
  },
  anziano: {
    s: "Comodità prima delle tappe: volo diretto, trasferimenti porta a porta, hotel centrale con ascensore, una cosa bella al giorno e il pomeriggio libero di riposare.",
    m: `Chiedi quanto cammina, se fa le scale, se ha farmaci da tenere al fresco e se viaggia con qualcuno.
Assistenza in aeroporto gratuita, da chiedere almeno 48 ore prima: utile anche solo per evitare lunghe distanze.
Assicurazione medica: controlla il limite di età e le malattie già note.
Farmaci nel bagaglio a mano, con ricetta e nomi dei principi attivi.
Un foglio in tasca con hotel, contatti, allergie e numero di un familiare.
Meglio due notti in più nello stesso posto che una tappa in più.`,
    cm: ["salute"],
  },

  // ——— documenti e salute ———
  transito: {
    s: "Dipende da quattro cose: cittadinanza, paese dello scalo, se si resta nell'area transiti e se i voli sono su un biglietto unico. Dimmele e sappiamo quale regola cercare.",
    m: `Attenzione ai paesi che chiedono un'autorizzazione anche per il solo transito: gli Stati Uniti, per esempio, vogliono l'ESTA o il visto.
Con biglietti separati, o se si ritira la valigia o si cambia aeroporto, di solito si entra nel paese: valgono le regole d'ingresso.
Uno scalo notturno in un aeroporto che chiude equivale a entrare.
Dove verificare: viaggiaresicuri.it, consolato del paese di scalo e compagnia, che può negare l'imbarco.
Fai la verifica con la nazionalità del documento con cui il cliente viaggia, e segnati la data del controllo.`,
    cm: ["documenti"],
  },
  minori: {
    s: "Il minore deve avere un documento proprio valido per l'espatrio. Se viaggia con un solo genitore o con altri, alcuni paesi e compagnie chiedono anche il consenso scritto dell'altro genitore: va verificato per la destinazione.",
    m: `Sotto i 14 anni senza nessuno dei due genitori serve la dichiarazione di accompagnamento: si chiede in Questura (istruzioni su poliziadistato.it).
Con un solo genitore: utile portare un consenso firmato dall'altro, la copia del suo documento e un certificato che dimostri il rapporto. Alcuni paesi lo vogliono in inglese o autenticato.
Se i cognomi sono diversi, un certificato di nascita evita lunghe spiegazioni alla frontiera.
La compagnia aerea può avere moduli suoi, soprattutto se il minore viaggia da solo.
Dove verificare: viaggiaresicuri.it, consolato del paese e Questura.`,
    c: ["documenti"],
  },
  nome_biglietto: {
    s: "Va sistemato subito, prima del check-in: il nome sul biglietto deve corrispondere al documento. Una lettera sbagliata spesso si corregge, un cognome diverso può voler dire biglietto nuovo.",
    m: `Chiama la compagnia o chi ha emesso il biglietto. A ridosso della partenza può non essere più possibile.
Tieni pronti: codice di prenotazione, foto del documento, nome scritto esattamente come sul documento.
Secondo nome mancante: molte compagnie lo accettano, ma fattelo confermare per iscritto.
Se cambia la persona non è una correzione, è una cessione: quasi nessuna compagnia di linea la permette.
Il controllo va fatto su tutto: visto o autorizzazione elettronica, assicurazione, hotel, treni.
Dal 23 ottobre 2027, con le nuove regole europee, correggere un errore nel nome sarà gratuito. Fino ad allora decide la compagnia.`,
  },
  passaporto: {
    s: "La validità richiesta cambia da paese a paese, e contano anche gli scali. Io ti dico cosa riportano le nostre schede; la conferma va presa su viaggiaresicuri.it o dal consolato prima di rispondere al cliente.",
    m: `Cosa verificare: validità residua richiesta (dall'ingresso o dal rientro, non è uguale), pagine libere, regole degli scali, richieste della compagnia aerea.
La regola vale per la nazionalità del documento usato per il viaggio.
Per il rinnovo ci si rivolge alla Questura, dal sito della Polizia di Stato: i tempi dipendono dalla sede.
Segna nella pratica fonte e data del controllo, e avvisa il cliente per iscritto.`,
    c: ["documenti"],
  },
  visto: {
    s: "Ci sono tre casi diversi: autorizzazione elettronica (ETA, ESTA), visto elettronico (eVisa) e visto in consolato. Quale serve dipende da cittadinanza, motivo e durata del viaggio.",
    m: `Fonte giusta: viaggiaresicuri.it e il sito ufficiale del governo o del consolato. Attenzione ai siti che imitano quelli ufficiali e fanno pagare di più.
Tempi: anche quando è «in pochi minuti» conviene chiederlo con settimane di anticipo. In consolato possono servire appuntamento e documenti.
Il nome deve essere scritto come sul passaporto, e il passaporto dev'essere quello con cui parte.
Conserva la conferma in pdf e una stampa: a volte la chiedono al check-in.
Il visto non garantisce l'ingresso: decide sempre la frontiera.`,
    c: ["documenti"],
  },
  documenti_paese: {
    s: "Ecco cosa risulta nelle nostre schede per chi ha cittadinanza italiana. Prima di confermarlo al cliente controlla su viaggiaresicuri.it: le regole cambiano anche all'improvviso.",
    m: `Chiedi sempre: cittadinanza di ognuno, documento che useranno, minori nel gruppo, scali, durata e motivo del viaggio.
Con la carta d'identità attenzione ai documenti rovinati o prorogati: alcuni paesi li rifiutano.
Segna in pratica fonte e data del controllo.`,
    c: ["documenti"],
  },
  vaccini: {
    s: "Su vaccini e profilassi decide il medico. Tu puoi dire al cliente cosa chiedere e quando: il centro di medicina dei viaggi della ASL va sentito almeno 4-6 settimane prima.",
    m: `Da portare alla visita: itinerario con le zone precise, stagione, tipo di alloggi, età, malattie, farmaci, gravidanza.
Da distinguere: vaccini obbligatori per entrare (per esempio febbre gialla, anche per chi arriva da certi paesi) e vaccini consigliati.
Fonti: viaggiaresicuri.it, Ministero della Salute, Organizzazione mondiale della sanità.
Ricorda al cliente l'assicurazione medica.`,
    c: ["salute"],
  },
  assicurazione: {
    s: "Le voci che contano: spese mediche con pagamento diretto e massimale adatto alla meta, rientro sanitario, annullamento, bagaglio, responsabilità civile. E poi le esclusioni: è lì che si capisce se la polizza serve.",
    m: `Spese mediche: fuori dall'Europa il massimale deve essere importante. Negli Stati Uniti e in Canada ancora di più.
Annullamento: per quali motivi? Copre malattie già note, lavoro, un familiare che non viaggia? Con che franchigia?
Attività: immersioni, trekking in quota, sci, moto e quad sono spesso esclusi o a parte.
Persone: limite di età, gravidanza, bambini.
Quando comprarla: l'annullamento va di solito stipulato insieme alla prenotazione o entro pochi giorni.
Nell'Unione Europea la tessera sanitaria aiuta, ma non copre rientro e cure private.
Consegna al cliente il fascicolo informativo e il numero da chiamare: valgono le condizioni scritte, non le spiegazioni a voce.`,
    cm: ["salute"],
  },
  patente: {
    s: "Nell'Unione Europea la patente italiana basta. Fuori, spesso serve anche il permesso internazionale: lo può chiedere la legge del posto o il noleggiatore, e vanno verificati tutti e due.",
    m: `Il permesso si chiede alla Motorizzazione. Ne esistono due: Ginevra 1949 (vale 1 anno) e Vienna 1968 (3 anni). Dipende dal paese: controlla quale su viaggiaresicuri.it.
Vale solo insieme alla patente italiana originale. Alcuni paesi vogliono invece una traduzione ufficiale.
Noleggio: età minima, anni di patente, carta di credito a nome del guidatore, secondo guidatore, deposito.
Assicurazione dell'auto: franchigia, vetri, gomme, sottoscocca, sterrato.
Guida a sinistra, pedaggi e zone a traffico limitato: avvisa prima.`,
    c: ["trasporti"],
  },
  dogana: {
    s: "Regola prudente: niente carne, latticini, frutta, piante e semi senza aver controllato, medicine con ricetta e contanti dichiarati sopra il limite. Per i limiti esatti fa fede il sito della dogana del paese.",
    m: `In uscita dall'Unione Europea, o al rientro: da 10.000 euro in contanti serve la dichiarazione.
Al rientro nell'Unione Europea da paesi esterni di regola non si possono portare carne e latticini; per alcol, tabacco e regali ci sono limiti di quantità e valore.
Mai comprare oggetti di corallo, avorio, tartaruga, pelli o reperti antichi: si rischiano sequestro e multa.
Medicine: confezione originale e ricetta. Alcune, normali da noi, altrove sono vietate.
Dove verificare: adm.gov.it per l'Italia e la dogana del paese di arrivo.`,
    c: ["divieti"],
  },

  // ——— bagagli ———
  valigia_bimbo: {
    s: "Nel bagaglio a mano: un cambio completo per il bimbo e una maglia per te, pannolini in più, merende, acqua, il suo pupazzo, medicine prescritte e documenti.",
    m: `In valigia: vestiti in più, cappello, crema solare, maglietta anti UV per il mare, repellente adatto all'età, scarpe già usate.
Per dormire: il lenzuolino o una maglietta che sa di casa.
Per il volo: due giochi piccoli mai visti, album adesivi, cartoni già scaricati, cuffiette.
Latte e pappe per il viaggio di solito passano ai controlli anche sopra i 100 ml: va detto agli addetti.
Passeggino: quasi sempre gratis, ma chiedi se si consegna all'imbarco.
Da verificare in hotel: culla, bollitore, lavanderia. Così la valigia si dimezza.`,
    cm: ["bambini", "valigia"],
  },
  valigia_strati: {
    s: "La regola dei tre strati: maglietta che asciuga in fretta, felpa o pile leggero, giacca impermeabile sottile. Tutto dello stesso gruppo di colori, così ogni pezzo sta con gli altri.",
    m: `Per una settimana: 5 magliette, 2 pantaloni (uno leggero, uno più caldo), 1 felpa, 1 giacca antipioggia, 1 capo carino per la sera.
Un foulard pesa niente e risolve aria condizionata, vento e luoghi di culto.
Scarpe: un paio robusto per camminare e un paio leggero.
Dove c'è vento serve il cappuccio, non l'ombrello.
Guarda le previsioni tre giorni prima e togli: quasi sempre c'è qualcosa di troppo.`,
    c: ["clima"],
    cm: ["valigia"],
  },
  solo_mano: {
    s: "Sì, si può anche per più di una settimana: vestiti per 5 giorni, un lavaggio a metà viaggio, un paio di scarpe ai piedi e uno in valigia. Il vero limite è quello della compagnia: misure, peso e tariffa.",
    m: `Scrivimi «bagaglio a mano» con il nome della compagnia e ti dico misure e peso.
Liquidi: contenitori fino a 100 ml in un sacchetto trasparente da un litro. Alcuni aeroporti hanno regole più larghe: conta quello più severo del viaggio, ritorno compreso.
Batterie esterne: solo nel bagaglio a mano, massimo due, fino a 100 Wh senza permessi.
Lavanderia: quella del quartiere spesso costa meno di quella dell'hotel.
Attenzione ai voli interni: su aerei piccoli il limite è più basso.
Lascia un quarto dello spazio per il ritorno.`,
    c: ["valigia"],
  },
  lista_valigia: {
    s: "Lista corta: documenti e copie, medicine personali, caricatori e adattatore, una giacca antipioggia leggera, scarpe già usate, un cambio nel bagaglio a mano. Il resto dipende da clima e attività.",
    m: `Vestiti: contane per 5-7 giorni, qualunque sia la durata. Poi si lava.
Bagaglio a mano: documenti, soldi, medicine, elettronica, un cambio, spazzolino.
Le cose che si dimenticano: adattatore, caricatore dell'orologio, farmaci abituali per tutta la durata più due giorni.
Le cose che restano in valigia: terzo paio di scarpe, asciugacapelli, il «non si sa mai».
Per una coppia: dividete i vestiti nelle due valigie, così se una tarda avete entrambi un cambio.
Dalla scheda del viaggio puoi mandare al cliente la «Lista per la partenza» già pronta.`,
    c: ["valigia"],
    cm: ["clima", "prese"],
  },
  vestirsi: {
    s: "Regola che va bene quasi ovunque: spalle e ginocchia coperte, scarpe facili da togliere, un foulard in borsa, colori sobri. Poi si guarda cosa fanno le persone del posto e si segue.",
    m: `Niente trasparenze, scollature profonde, canottiere e pantaloncini corti: vale per uomini e donne.
Togliersi il cappello dove si usa, coprirsi il capo dove si chiede: spesso all'ingresso prestano un telo.
Silenzio, telefono muto, niente foto a chi prega.
Non indicare con il dito o con i piedi, non salire su statue o altari.
Durante le funzioni meglio aspettare fuori.
Se si sbaglia, basta scusarsi con un sorriso: l'intenzione si vede.`,
    c: ["usanze"],
  },
  scarpe: {
    s: "Scarpe da ginnastica con buona suola, già usate da almeno due settimane. Un secondo paio leggero per alternare: i piedi ringraziano dal terzo giorno.",
    m: `Città e pavé: suola ammortizzata, niente suole lisce.
Sentieri facili: scarpa bassa da trekking con suola scolpita. Scarpone solo con vera montagna o caviglia delicata.
Pioggia: impermeabile sì, ma con il caldo scalda molto.
Mare e scogli: scarpette da acqua.
Calze tecniche e cerotti per vesciche in borsa. Mai scarpe nuove comprate il giorno prima.
La sera un paio carino ma comodo: anche quello deve reggere due chilometri.`,
    cm: ["valigia"],
  },
  kit: {
    s: "Davvero utile e piccolo: copie dei documenti (carta e telefono), farmaci personali con ricetta, cerotti e disinfettante, batteria esterna carica, adattatore, una carta di riserva tenuta separata, foglio con i numeri importanti.",
    m: `Farmaci: solo quelli che il cliente già usa o consigliati dal suo medico o farmacista. Non diamo noi indicazioni.
Il foglio con i numeri: assicurazione, agenzia, hotel, consolato, blocco carte, un familiare. Su carta, perché il telefono si scarica.
Qualche banconota in una tasca diversa dal portafoglio.
Batteria esterna solo nel bagaglio a mano, massimo due.
Per i bambini: un cambio, un pupazzo e un braccialetto con il numero di un genitore.`,
    cm: ["emergenze", "salute"],
  },
  prese: {
    s: "Per telefono e computer basta un adattatore se la presa è diversa: i caricatori di oggi di solito accettano da 100 a 240 volt (è scritto sopra). Phon e piastra invece possono non funzionare o rovinarsi.",
    m: `Leggi l'etichetta del caricatore: «Input 100-240V» vuol dire che il voltaggio va bene ovunque.
Un adattatore universale con due porte USB basta per due persone.
Le spine italiane con tre poli in fila spesso non entrano nemmeno nelle altre prese europee: meglio una spina a due poli.
In crociera e nei campi tendati le prese sono poche: chiedi prima cosa è permesso portare.`,
    c: ["prese"],
  },
  fragili: {
    s: "Il modo più comodo è farle spedire dal negozio, con imballo e assicurazione. Se sono piccole, bagaglio a mano: ogni pezzo avvolto a parte, al centro, con vestiti morbidi tutto intorno.",
    m: `Chiedi al negozio: costo, tempi, assicurazione, chi paga la dogana all'arrivo. Tutto sulla ricevuta.
In stiva: scatola rigida dentro la valigia, niente a contatto con i bordi, riempi anche l'interno di vasi e tazze.
Bottiglie: in stiva, in una busta sigillata, e nei limiti di alcol permessi.
Fotografa l'oggetto prima di imballarlo e tieni lo scontrino.
Al rientro da fuori Unione Europea ci sono limiti di valore: sopra, si dichiara e si paga.
Oggetti antichi o di materiali protetti: servono permessi. Senza, meglio lasciarli lì.`,
    cm: ["acquisti", "divieti"],
  },

  // ——— voli e trasporti ———
  sigle_volo: {
    s: "PNR: il codice della prenotazione. E-ticket: il biglietto elettronico, il numero che prova che è stato emesso. Open jaw: arrivi in una città e riparti da un'altra. Stopover: ti fermi più di 24 ore nella città dello scalo.",
    m: `Da far controllare al cliente: nome uguale al documento, date e orari, aeroporto giusto, bagaglio compreso, numero di e-ticket presente.
Layover: scalo breve, di solito sotto le 24 ore.
Codeshare: compri da una compagnia e voli con un'altra. Guarda «operated by»: check-in e bagaglio seguono spesso chi vola.
No show: se non ti presenti a un volo, la compagnia può annullare anche quelli dopo, ritorno compreso.
Overbooking: venduti più posti di quelli che ci sono. Chi resta a terra contro la sua volontà ha diritto a compensazione e altro volo.`,
  },
  tariffa_bagaglio: {
    s: "Le tariffe più basse spesso comprendono solo una borsa sotto il sedile: trolley e valigia si pagano. Il rischio vero è al gate, dove il supplemento di solito è il più caro. Dimmi la compagnia e ti do le misure.",
    m: `Scrivimi «bagaglio a mano» e il nome della compagnia: ho misure e pesi di una cinquantina di compagnie.
Controlla tre cose sulla conferma: borsa piccola, trolley in cabina, valigia in stiva. «Bagaglio incluso» senza altro non dice quale.
Il bagaglio comprato insieme al biglietto di solito costa meno che dopo.
Una sola valigia in stiva per due a volte costa meno di due trolley.
Codeshare: valgono le regole scritte sul biglietto, chiedi quali.
Scrivi al cliente cosa ha comprato: evita la discussione al ritorno.`,
  },
  scalo_breve: {
    s: "Con biglietto unico è la compagnia a rispondere della coincidenza, e se l'ha venduta di solito è fattibile. Con biglietti separati sotto le 2-3 ore è un rischio serio: si ritira la valigia e si rifà il check-in.",
    m: `Da guardare: tempo minimo di coincidenza di quell'aeroporto, stesso terminal o no, controllo passaporti, bagaglio spedito fino a destinazione.
Sotto l'ora, anche con biglietto unico: posti davanti e, se si può, solo bagaglio a mano.
Chiedi quanti voli ci sono dopo quello: se è l'ultimo della giornata, meglio lo scalo più lungo.
Negli Stati Uniti di regola si ritira la valigia al primo ingresso: meglio almeno 2-3 ore.
Se non ti convince, proponi il volo precedente e spiegalo: un'ora in più di attesa pesa meno di una notte persa.`,
  },
  scelta_volo: {
    s: "Metodo semplice: dividi la differenza di prezzo per le ore risparmiate. Se è una cifra che pagherebbero volentieri, diretto. Con bambini, anziani, poche notti o l'ultimo volo della sera, quasi sempre diretto.",
    m: `Conta il viaggio porta a porta: uno scalo lungo può costare un giorno intero di vacanza.
Aggiungi le spese nascoste dello scalo: pasti, bagaglio, magari una notte.
Lo scalo ha senso se è comodo (2-4 ore), se spezza un volo molto lungo o se diventa una tappa vera.
Controlla che i voli siano su un biglietto unico.
Fuori Europa scrivimi «voli da … a …»: ti dico chi vola diretto e quali scali restano nella stessa alleanza.
Prezzi e orari si guardano al momento: presenta due proposte, non dieci.`,
  },
  treno_volo: {
    s: "Conta il tempo da porta a porta: per il volo aggiungi circa 3-4 ore tra tragitto, controlli e attesa della valigia. In genere sotto le 4-5 ore di treno vince il treno, sopra le 7-8 il volo.",
    m: `Con le valigie il treno è più comodo: limiti più larghi e si arriva in centro.
Con più di un cambio, o cambi sotto i 20 minuti, il treno stanca più dell'aereo.
Il treno notturno fa risparmiare una notte di hotel, ma non tutti ci dormono: chiedilo.
Per isole e destinazioni oltre mare il treno non è una vera alternativa.
Confronta il costo totale con bagagli, transfer e pasti, non il solo biglietto.
Orari e prezzi si guardano sui siti delle ferrovie e delle compagnie aeree.`,
  },
  open_jaw: {
    s: "Conviene quando evita di tornare indietro: se il giro va da un capo all'altro si risparmia un trasferimento, a volte mezza giornata. Se le due città sono vicine, meglio andata e ritorno dallo stesso posto.",
    m: `Cercalo come «più destinazioni» o multitratta, non come due voli di sola andata.
Metti a confronto il totale: differenza sul volo contro treno o volo interno, ore perse, notte in più.
Auto a noleggio: lasciarla in un'altra città ha spesso un supplemento. Chiedilo prima.
Tieni le tratte sullo stesso biglietto, con la stessa compagnia o la stessa alleanza.
Per il cliente è semplice se lo racconti così: «arrivi qui, riparti da lì, non rifai mai la stessa strada».`,
  },
  aeroporto_altro: {
    s: "Guarda gli aeroporti raggiungibili in 2-3 ore di treno o auto e somma tutto: tragitto, parcheggio o treno, eventuale notte prima. Se il risparmio non supera quella somma, resta dov'è.",
    m: `Per i voli lunghi dall'Italia i confronti più utili sono di solito Roma Fiumicino, Milano Malpensa e Venezia.
Prova a cambiare giorno prima di cambiare aeroporto.
Evita di comprare a parte il volo di avvicinamento: con biglietti separati, se si perde la coincidenza il volo lungo è a carico del cliente.
Orari: un volo alle 7 da un aeroporto lontano vuol dire una notte in più.
Anche all'arrivo può esserci un aeroporto vicino più economico: controlla il transfer.
Scrivimi «voli da Roma a …» e «voli da Milano a …»: ti dico chi vola e con quali scali.`,
  },
  arrivo_notte: {
    s: "Con arrivo tardi la scelta serena è un transfer prenotato, che segue l'orario del volo. In alternativa taxi ufficiale con prezzo chiesto prima, oppure una notte vicino all'aeroporto.",
    m: `Avvisa l'hotel dell'ora di arrivo: di notte la reception può essere chiusa e la camera può risultare «no show».
Se la strada è lunga o isolata, meglio dormire vicino all'aeroporto e partire al mattino riposati.
Transfer: chiedi quanto aspettano, supplemento notturno, seggiolini, numero dell'autista.
App di trasporto: comode dove ci sono, ma di notte possono costare di più.
Dai al cliente un foglio con l'indirizzo nella lingua del posto e il numero da chiamare.
Il costo va chiesto al fornitore: non promettere una cifra a memoria.`,
    c: ["trasporti"],
  },
  auto_serve: {
    s: "Auto se il bello è nei paesi, nella natura o nelle spiagge sparse. Niente auto se restano in città o su una sola base ben collegata: tra parcheggi e zone vietate diventa un peso.",
    m: `Chiedi chi guida, se se la sente all'estero e se il ritmo è lento: con due o tre escursioni bastano autista o tour.
Soluzione mista che funziona spesso: città a piedi, auto solo per i giorni centrali.
Da verificare: patente e permesso internazionale, età, deposito sulla carta di credito, franchigia, pedaggi, parcheggio in hotel.
Tempi: sulle strade secondarie calcola il 30% in più di quello che dice la mappa.
In alcuni paesi l'auto con autista toglie lo stress: chiedi un preventivo e confronta.`,
    c: ["trasporti"],
  },

  // ——— hotel ———
  sigle_hotel: {
    s: "RO: solo camera. BB: camera e colazione. HB: mezza pensione, colazione e un pasto, di solito la cena. FB: pensione completa. AI: tutto compreso, pasti e bevande secondo le regole dell'hotel.",
    m: `Chiedi sempre cosa comprende davvero: bevande ai pasti, bar della spiaggia, alcolici, orari, ristoranti a pagamento.
«All inclusive» cambia molto da hotel a hotel: fatti mandare l'elenco.
Mezza pensione: chiedi se la cena si può scambiare con il pranzo e se ci sono orari fissi.
RO conviene dove vicino ci sono bar e ristoranti. AI conviene dove intorno non c'è nulla.
La domanda che chiarisce tutto: «cosa pago in più quando sono lì?».`,
  },
  trattamento: {
    s: "Se escono tutto il giorno, camera e colazione. Se rientrano la sera e intorno c'è poco, mezza pensione. Se restano in resort e vogliono sapere subito quanto spendono, tutto compreso.",
    m: `Fai il conto: supplemento al giorno contro quanto spenderebbero fuori, bevande comprese.
Chi cambia idea spesso sta meglio con la colazione sola: resta libero, e la cena in hotel si aggiunge sul posto.
Con bambini la mezza pensione toglie il problema della sera.
Con escursioni a pranzo, la pensione completa si paga e non si usa.
Leggi due o tre recensioni recenti sul cibo: dieci cene uguali pesano.
Verifica cosa resta fuori: bevande, ristoranti alla carta, cene di gala obbligatorie nelle feste.`,
    cm: ["cucina"],
  },
  colazione: {
    s: "Inclusa conviene se escono presto, se ci sono bambini o se la differenza è piccola. Fuori conviene in città piene di bar e caffè, dove la colazione è già un pezzo di viaggio.",
    m: `Fai il conto per persona: supplemento dell'hotel contro una colazione al bar.
Controlla l'orario: con una partenza alle 6 la colazione inclusa si perde. Chiedi il cestino.
Compromesso che piace: inclusa nella prima e nell'ultima notte, libera nelle altre, se l'hotel lo permette.
Per celiaci e allergie quella dell'hotel, avvisato prima, è più semplice.
Guarda le foto dei clienti, non quelle del sito.`,
    cm: ["cucina"],
  },
  early_checkin: {
    s: "Chiedilo all'hotel come cortesia, scrivendo l'ora di arrivo: spesso danno la camera appena è pronta, ma non lo garantiscono. Intanto valigie in deposito, colazione e una doccia se c'è la spa o la palestra.",
    m: `Se la camera serve per forza, con bambini o dopo un volo notturno, l'unica certezza è la notte prima o un early check-in confermato per iscritto con il suo prezzo.
Vie di mezzo: day use in un hotel vicino, lounge con doccia in aeroporto.
Prepara una mattina leggera vicino all'hotel: colazione, passeggiata, parco. Niente visite con guida.
Chiedi di segnare la richiesta sulla prenotazione e ricontrolla due giorni prima.
Al cliente: «l'ho chiesto, non è garantito, e questo è il programma se la camera non è pronta».`,
    copy: `Buongiorno,
i nostri clienti [nome] arrivano il [data] verso le [ora].
Vi chiediamo, se possibile, la camera prima dell'orario normale. In alternativa, possono lasciare le valigie, fare colazione e usare una doccia?
Se l'ingresso anticipato è garantito con un supplemento, ci indicate il costo? Grazie.`,
  },
  hotel_lavoro: {
    s: "Chiedi all'hotel per iscritto: velocità del wifi in camera (non nella hall), scrivania vera con presa vicina, reception aperta fino all'ora di arrivo, fattura intestata all'azienda.",
    m: `Wifi: chiedi un test di velocità o cerca «wifi» nelle recensioni degli ultimi mesi.
Arrivo tardi: fai scrivere l'ora sulla prenotazione e tieni una carta a garanzia, così non diventa un «no show».
Camera silenziosa, lontana da ascensore e strada. Colazione presto o da portare via.
Posizione: vicino all'appuntamento, non al centro turistico.
Fattura: dati dell'azienda prima dell'arrivo. Correggerli dopo il check-out è difficile.
Tariffa flessibile: gli impegni di lavoro si spostano.`,
    cm: ["orari"],
  },
  hotel_romantico: {
    s: "Cerca strutture con poche camere, in un quartiere bello da girare a piedi, e scegli la camera prima dell'hotel: vista, terrazza o vasca fanno il romanticismo più delle stelle.",
    m: `Segnali buoni nelle recensioni: «ci hanno chiamato per nome», «silenzioso», «colazione in camera».
Segnali da evitare: gruppi, animazione, matrimoni ogni sabato, piscina affollata.
Chiedi all'hotel: camere che affacciano dove, età minima degli ospiti, cosa preparano per una ricorrenza.
Un dettaglio vale più di un pacchetto: una bottiglia in camera, una cena sul terrazzo, una nota scritta a mano.
Per dei nomi scrivimi «cerca su internet hotel piccoli e romantici a …»: lì uso l'AI e ti porto siti e voti. Disponibilità e prezzi restano da verificare.`,
    cm: ["clima"],
  },
  resort_boutique: {
    s: "Se non sopportano l'animazione e vogliono sentirsi in un posto vero: boutique. Se vogliono non pensare a niente, con spiaggia e servizi sotto casa: resort, ma scelto tra quelli senza animazione o per soli adulti.",
    m: `Resort: spiaggia, piscine, ristoranti, spa. In cambio più persone e meno legame con il posto.
Boutique: atmosfera, attenzione, posizione. In cambio meno servizi e spesso si esce per cena.
Soluzione che mette tutti d'accordo: prima metà boutique in giro, seconda metà un resort piccolo.
Domande che decidono: quante ore al giorno passerete in hotel? Vi piace cenare ogni sera in un posto diverso?
Nelle recensioni cerca «animazione», «musica», «lettini», «tranquillo».`,
    cm: ["clima"],
  },
  recensioni_hotel: {
    s: "Guarda le recensioni degli ultimi 6-12 mesi e cerca quello che si ripete: tre persone diverse che parlano di rumore o pulizia contano, una sola arrabbiata no.",
    m: `Problemi seri: pulizia, insetti, umidità, rumore di notte, camera diversa dalle foto, soldi non restituiti.
Problemi di gusto: colazione ripetitiva, camera piccola in centro, stile datato.
Leggi le risposte dell'hotel: chi spiega e rimedia è una buona notizia, chi litiga no.
Filtra per clienti simili al tuo: famiglie, coppie, viaggi di lavoro.
Guarda le foto dei viaggiatori e le date: una ristrutturazione cambia tutto.
Confronta due siti. Se restano dubbi chiama la struttura e fai una domanda precisa: la risposta dice molto.`,
  },
  hotel_stelle: {
    s: "Le stelle non sono uguali in tutto il mondo: ogni paese ha le sue regole. Per capire se è un quattro stelle vero guarda voto e numero di recensioni recenti, foto dei clienti e anno dell'ultima ristrutturazione.",
    m: `Tre indizi di qualità: letti e bagni nelle foto dei clienti, colazione, risposta della reception ai problemi.
Tre indizi negativi: foto solo degli esterni, metratura non indicata, «vicino al centro» senza dire quanto.
Controlla cosa c'è attorno su una mappa: rumore, salita, cantieri.
Chiedi all'hotel metratura della camera, piano e affaccio.
Se due hotel si somigliano, scegli quello con la posizione migliore.
Al cliente spiega prima che parta: «qui quattro stelle vuol dire questo».`,
  },
  camera_giusta: {
    s: "Family se vogliono stare insieme e i bambini sono piccoli. Due camere se ci sono adolescenti, sonni leggeri o un solo bagno per tutti. Per una coppia basta una matrimoniale grande.",
    m: `Family: di solito costa meno, ma spesso è una camera con divano letto e un solo bagno. Chiedi metri quadri e tipo di letti.
Due camere: più spazio e due bagni. Chiedi «comunicanti garantite», perché «su richiesta» non è una promessa.
Regole di occupazione: quanti bambini e fino a che età. Una culla può contare come persona.
In alternativa: suite con porta che si chiude, o appartamento.
Confronta il prezzo totale con colazioni comprese: a volte la differenza è piccola.
Fai scrivere nella conferma la configurazione dei letti.`,
  },
  zona_hotel: {
    s: "Scegli la zona prima dell'hotel. Centrale ma tranquillo vuol dire: a 10-15 minuti a piedi dalle cose da vedere, in una via secondaria, con una fermata vicina e qualche ristorante sotto casa.",
    m: `Sulla mappa controlla: distanza a piedi, metro o tram, strada del rientro la sera, locali notturni sotto le finestre.
Nelle recensioni cerca «noise», «rumore», «safe», «walk».
Chiedi una camera sul cortile o ai piani alti: spesso risolve da sola il rumore.
Con auto: fuori dalla zona a traffico limitato e con parcheggio. Senza auto: vicino alla stazione, ma non attaccato.
Per una sola notte prima del volo, comoda per l'aeroporto. Per tre notti, comoda per vivere la città.
Vuoi dei nomi? Scrivimi «cerca su internet» seguito da quello che ti serve.`,
    c: ["trasporti"],
    cm: ["sicurezza"],
  },
} satisfies Record<string, TradeAnswer>;
