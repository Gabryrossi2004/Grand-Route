import type { TradeAnswer } from "./tradeAnswers";

// Occasioni, famiglie e gruppi, viaggiare bene, escursioni, itinerari e mete. Regole: docs/ZEFIRO-MESTIERE.md
export const TRADE_3 = {
  // ——— occasioni ———
  proposta_matrimonio: {
    s: "Posto bello ma riservato, orario con poca gente (alba o un'ora prima del tramonto), una sola persona complice. Le proposte che riescono sono semplici: niente folla, niente schermi, niente applausi a sorpresa.",
    m: `Chiedi a chi fa la proposta: all'altra persona piacciono le sorprese in pubblico?
Fotografo: da lontano, come un turista qualsiasi. Accordatevi su un segnale.
Permessi: spiagge private, parchi e monumenti possono chiederli. Verifica con chi gestisce il posto.
Piano B al coperto, deciso prima: terrazza dell'hotel, camera con vista.
Anello nel bagaglio a mano, in una custodia anonima. Ai controlli si può chiedere di aprirlo in privato.
Dopo: un tavolo prenotato per due, tranquillo.
Decidete come vi sentite tu e chi organizza, così la sorpresa resta tale.`,
    c: ["clima"],
  },
  rinnovo_voti: {
    s: "Per una cerimonia simbolica servono poche cose: un posto autorizzato, un celebrante, due parole scritte da loro, un fotografo e un piano per la pioggia. Non ha valore legale, quindi di solito niente documenti: va comunque chiesto alla struttura.",
    m: `Chiarisci subito: simbolico o legale? Un matrimonio con valore civile è un'altra pratica, con consolato, traduzioni e mesi di tempo.
Posto: hotel e resort hanno spesso un pacchetto. Per spiagge e siti pubblici chiedi i permessi.
Celebrante: guida, amico o officiante locale. Decidete la lingua.
Costi da farti scrivere: allestimento, fiori, foto, musica, cena.
Orario: un'ora e mezza prima del tramonto.
Rispetto: i riti locali solo con persone del posto, e spiegandone il senso.`,
    cm: ["clima"],
  },
  luna_miele: {
    s: "Metà movimento e metà riposo, il posto più bello alla fine. Romantico senza zucchero vuol dire: tempo libero, camere curate, due esperienze solo per loro. Niente petali se non li chiedono.",
    m: `Primi due giorni leggeri: arrivano stanchi dal matrimonio. Se possono, meglio partire due o tre giorni dopo.
Una spesa forte sola (la camera, il volo comodo o un'esperienza) dà più di tanti piccoli extra.
Scrivi agli hotel che sono in viaggio di nozze: a volte arriva un'attenzione. Chiedila, non prometterla.
I nomi sui biglietti devono essere quelli del documento con cui partono.
Lista nozze: puoi dividere il viaggio in quote da regalare.
Domande utili: cosa fate la domenica? Mare fermo o giro? Cosa vi farebbe dire «troppo turistico»?`,
    c: ["clima"],
    cm: ["vedere", "prenotare"],
    go: ["nuovo"],
  },
  anniversario: {
    s: "La sorpresa migliore parla di loro, non della destinazione: rifare un dettaglio del primo viaggio, una cena in un posto insolito, una lettera in camera. Chiedi come si sono conosciuti: l'idea arriva da lì.",
    m: `Tre idee credibili: barca privata al tramonto, cena in un posto piccolissimo, una giornata con un artigiano che realizza qualcosa per loro.
Una sola sorpresa, nel giorno giusto. Il resto del viaggio tranquillo.
Verifica con il fornitore prima di proporla: disponibilità, meteo, cosa succede se piove.
Foto: mezz'ora con un fotografo del posto è un regalo che resta.
Scrivi all'hotel la data esatta dell'anniversario.`,
    cm: ["vedere"],
  },
  compleanno_tondo: {
    s: "Un momento forte per tutti e il resto facile: una cena o un'esperienza privata il giorno del compleanno, due attività a scelta, tempo libero. Il gruppo si ricorda quella sera, non il programma.",
    m: `Prima di tutto: quanti sono davvero, budget a testa e chi paga la parte del festeggiato.
Idee: casa con cuoco, cena privata in un posto insolito, giornata in barca o a cavallo, laboratorio di cucina.
Quote chiare: base uguale per tutti, extra a parte.
Un referente nel gruppo e una scadenza per confermare.
Hotel piccolo tutto per loro, se il numero lo permette.
Sorpresa: un video con i messaggi di chi non può venire.
Piano B se piove e un brindisi già pagato: evita i conti al tavolo.`,
    cm: ["clima", "vedere"],
  },
  laurea: {
    s: "Autonomia con una rete sotto: volo e prime due notti prenotati, zona comoda e viva, un'attività per conoscere altri ragazzi, un numero da chiamare. Il resto lo decide chi parte.",
    m: `Alloggio: hotel semplice o ostello ben recensito, con camera privata se è la prima volta.
Budget chiaro: cosa è già pagato e quanto resta al giorno.
Un tour a piedi il primo giorno: ci si orienta e si conosce gente.
Assicurazione medica e una copia dei documenti a chi resta a casa.
Se è un regalo: consegna un buono con due mete possibili, così sceglie.
Per i genitori: decidete prima quando sentirsi. Un messaggio al giorno basta.`,
    c: ["trasporti"],
    cm: ["sicurezza"],
  },
  san_valentino: {
    s: "Evita la cena a menu fisso del 14: prenota la sera prima o un pranzo lungo. Poi una cosa sola fuori dal solito: una visita a due, un bagno termale, una camera con vista e nessun programma.",
    m: `Prova a partire il 15 o il weekend dopo: di solito c'è meno gente.
Scegli un quartiere, non la città intera: caffè, librerie, una passeggiata sull'acqua.
Chiedi una cosa che fanno insieme a casa e portala lì: cucinare, ballare, camminare.
Prenota presto: ristoranti piccoli e camere belle finiscono per primi.
Un biglietto scritto a mano in camera vale più dei cuori.`,
    c: ["clima"],
    cm: ["vedere"],
  },
  madre_figlia: {
    s: "Un appuntamento al giorno e il resto libero: una mattina in un mercato, un pomeriggio alle terme o in un caffè, una sera in un ristorante scelto insieme. Il viaggio è il tempo per parlare.",
    m: `Chiedi a tutte e due, separatamente: quanto camminate, a che ora vi svegliate, cosa volete assolutamente.
Camera: doppia con letti separati e bagno comodo, o due singole vicine.
Alterna: un giorno sceglie una, un giorno l'altra.
Un'esperienza da fare con le mani: cucina, profumi, ceramica.
Shopping: una via o un mercato alla volta.
Transfer prenotati: la stanchezza rovina le chiacchiere.`,
    cm: ["acquisti", "vedere"],
  },
  viaggio_importante: {
    s: "Meno tappe e più comodità: volo diretto, massimo due hotel, autista privato, una cosa bella al giorno e una persona del posto sempre raggiungibile. Il ricordo lo fanno la calma e le attenzioni, non i chilometri.",
    m: `Chiedi con tatto cosa sognano di vedere e cosa li stanca. Metti la cosa più desiderata nei primi giorni.
Salute: quanto camminano, farmaci, eventuale parere del medico. Nella polizza controlla limite di età e malattie già note.
Assistenza in aeroporto gratuita, da chiedere almeno 48 ore prima.
Un giorno vuoto ogni tre.
Un fotografo per un'ora, se fa loro piacere.
Avvisa hotel e guida con discrezione: niente feste, solo cura.
Un familiare come contatto e un programma stampato in caratteri grandi.`,
    c: ["clima"],
    cm: ["salute"],
  },

  // ——— famiglie e gruppi ———
  escursioni_bimbi: {
    s: "Massimo due ore, al mattino, con un animale, dell'acqua o una cosa da toccare. E una via d'uscita: se si stufano si torna. Privata costa di più, ma con i bimbi piccoli ripaga.",
    m: `Chiedi prima: quanto si sta seduti, bagno a bordo o lungo il percorso, ombra, seggiolini, età minima.
Barca: salvagenti della misura giusta, mare calmo, rientro possibile prima.
In borsa: merenda, acqua, cambio, cappello, un gioco.
Dai un compito: contare i pesci, tenere la mappa, fare le foto.
Mai due escursioni nello stesso giorno, mai dopo pranzo.
Premio finale già deciso: gelato o piscina.`,
    c: ["bambini"],
  },
  adolescenti: {
    s: "Tre ganci: qualcosa di fisico (zip line, surf, bici, kayak), qualcosa da raccontare agli amici, un po' di autonomia. E lascia scegliere a loro un'attività su tre: cambia tutto.",
    m: `Sveglia: niente visite prima delle 10, se si può.
Un museo sì, ma con una caccia al tesoro, una visita di notte o un tema che li riguarda.
Cibo di strada e mercati funzionano meglio dei ristoranti lunghi.
Wifi in camera e una eSIM: evita metà delle discussioni.
Due camere, o una con zona separata.
Un'ora al giorno da soli in un posto sicuro, con un orario di ritrovo.
Verifica età minima e altezza per le attività.`,
    cm: ["vedere", "sicurezza"],
  },
  bimbi: {
    s: "Un hotel solo o al massimo due, vicino a un parco o alla spiaggia, una cosa al mattino e il pomeriggio tra riposo e piscina. Con bambini piccoli il programma giusto sembra sempre troppo vuoto.",
    m: `Hotel: camera family o comunicanti garantite, piscina bassa, cena presto, frigo e bollitore.
Trasferimenti sotto le due ore, con seggiolino confermato per iscritto.
Volo: orari compatibili con il sonno. Posti vicini scelti prima.
Pasti: il ristorante alle 19, non alle 21.
Con il caldo niente visite tra le 12 e le 16.
Piano pioggia pronto: acquario, museo da toccare, laboratorio.
Chiedi le età precise alla data del viaggio: cambiano tariffe, camere e attività.
Ogni bambino deve avere il suo documento.`,
    c: ["bambini"],
    cm: ["clima"],
  },
  nonni: {
    s: "Una base sola, giornate a due velocità: la mattina una cosa insieme, il pomeriggio i nonni riposano e i nipoti fanno altro. Le cose che funzionano per tutti: animali, barca, treno, cucina.",
    m: `Camere vicine, non per forza la stessa. Bagno comodo, ascensore, pochi gradini.
Spostamenti brevi e porta a porta.
Un'attività da fare con le mani: pane, pasta, disegno, raccolta di conchiglie.
Pasti a orari regolari e un parco vicino.
Se i genitori non ci sono: per i minori di 14 anni serve la dichiarazione di accompagnamento della Questura, più tessera sanitaria e recapiti.
Lascia un pomeriggio senza niente: spesso è il ricordo più bello.`,
    c: ["bambini"],
    cm: ["trasporti"],
  },
  amici_litigi: {
    s: "Regole prima di partire: budget massimo a testa, cosa si fa tutti insieme e cosa no, chi decide se piove. E pagamenti separati: ognuno paga la sua quota direttamente all'agenzia.",
    m: `Un sondaggio con tre domande: budget, sveglia, cosa non vuoi fare. Le risposte dicono già dove si litigherà.
Programma: una cosa al giorno tutti insieme, il resto a scelta.
Cassa comune per pasti e taxi, con un'app per dividere le spese.
Camere decise prima e scritte, con il supplemento singola chiarito.
Un referente per te, non otto chat.
Cosa succede al prezzo degli altri se uno rinuncia: va detto per iscritto prima dell'acconto.
Una sera libera per tutti: la pausa salva l'amicizia.`,
  },
  azienda: {
    s: "Mezza giornata di lavoro e mezza insieme, tutto nello stesso posto o a pochi minuti. Un'attività in cui collaborano, non in cui qualcuno perde: cucina, vela, orienteering, un laboratorio.",
    m: `Da chiedere: obiettivo, budget a persona, fatturazione, esigenze alimentari e di mobilità, chi decide.
Sala: luce naturale, schermo provato, wifi, tavoli da spostare, caffè continuo.
Traccia per due giorni: arrivo e pranzo, lavoro 14-17, attività breve, cena. Il giorno dopo lavoro 9-12, esperienza insieme, partenza alle 16.
Camere singole, salvo richiesta diversa.
Trasferimenti unici con orari scritti.
Chiedi al fornitore tariffa di gruppo, numero minimo e penali.
Alcol e attività fisiche sempre facoltativi.`,
    cm: ["clima", "vedere"],
  },
  amiche: {
    s: "Una prenotazione al giorno e basta: un trattamento, un tavolo bello, un giro di negozi con qualcuno del posto. In mezzo, tempo libero. Così non è un tour e non si perde mezz'ora a decidere.",
    m: `Alloggio: camere doppie vicine o un appartamento con due bagni.
Zona a piedi, viva la sera, con rientro facile.
Shopping: una via o un quartiere alla volta, con un caffè fissato come punto di ritrovo.
Cena importante la seconda sera, prenotata prima.
Spa: prenota l'orario per tutte insieme, i posti sono pochi.
Quota uguale per tutte, gli extra ognuna per sé.
Lascia una mattina senza sveglia.`,
    cm: ["acquisti", "cucina"],
  },
  famiglia_grande: {
    s: "Camere: ogni nucleo la sua, vicine e sullo stesso piano, oppure una casa grande con più bagni. Giornate a moduli: colazione e cena insieme, in mezzo due proposte diverse tra cui scegliere.",
    m: `Chiedi una lista con nome, età, chi dorme con chi, esigenze di cibo e movimento.
Intorno alle 10 persone chiedi la tariffa di gruppo e controlla numero minimo e penali.
Pasti: prenota sempre, un tavolo da 10 non si trova. Mezza pensione o cuoco risolvono.
Trasporti: un pulmino con autista è spesso meglio di due auto.
Un'attività per tutti, breve, a inizio viaggio.
Pagamenti separati per nucleo, con le stesse scadenze.
Un solo referente e un gruppo per i messaggi di servizio.`,
    cm: ["vedere"],
  },
  gusti_diversi: {
    s: "Dividi il viaggio, non la coppia: prima metà di uno, seconda metà dell'altra. Oppure una base sola con tutte e due le cose a meno di un'ora: mattina per uno, pomeriggio per l'altra.",
    m: `Con 4-5 giorni una base sola: due hotel fanno perdere mezza giornata.
Con 7 o più: due basi, il riposo alla fine.
Ognuno sceglie una cosa irrinunciabile, l'altro la fa volentieri. Solo una, però.
Prevedi mezza giornata separata: è normale e fa bene.
Cerca il punto in comune: mercato sul porto, città di mare, museo con terrazza, cena vista acqua.
Se le distanze del paese non lo permettono dillo, e proponi una meta che unisce davvero le due cose.`,
    c: ["clima"],
    cm: ["vedere", "trasporti"],
  },
  da_solo: {
    s: "Alloggio piccolo in zona viva e ben collegata, transfer prenotato all'arrivo, un'attività in piccolo gruppo ogni due giorni: cucina, cammino, visita a piedi. Si conosce gente senza essere obbligati.",
    m: `Prima notte sempre prenotata e arrivo di giorno, se possibile.
La sera: rientro con taxi ufficiale o app, tragitto già salvato.
Posizione condivisa con una persona di fiducia, non sui social in tempo reale.
Chiedi il supplemento singola: a volte si evita con camere piccole o in bassa stagione.
Al ristorante: bancone, mercati, pranzo invece della cena.
Chiedi a chi parte cosa serve per stare tranquilli, senza dare niente per scontato.
Un contatto locale e il tuo numero.`,
    c: ["sicurezza"],
    cm: ["trasporti"],
  },

  // ——— viaggiare bene ———
  zone_sera: {
    s: "Tre regole che valgono in ogni città: strade illuminate e con gente, rientro con mezzi ufficiali, telefono e portafoglio non in vista. Per i quartieri fatti indicare dall'hotel cosa evitare a piedi dopo una certa ora.",
    m: `Chiedi alla reception: «a piedi o in taxi, per tornare la sera?». È la domanda che dà la risposta più onesta.
Da guardare con attenzione quasi ovunque: dintorni delle stazioni, parchi di notte, vie dei locali all'ora di chiusura.
Taxi: solo ufficiali o con app, controllando la targa.
Bevande sempre davanti agli occhi.
Aggiornamenti: viaggiaresicuri.it e notizie locali, perché le situazioni cambiano.
Dillo al cliente come un consiglio pratico, non come un elenco di pericoli.`,
    c: ["sicurezza"],
  },
  truffe: {
    s: "Le più comuni quasi ovunque: taxi senza tassametro, finti addetti che vendono biglietti, chi ti «aiuta» al bancomat, cambio in strada, il ristorante senza prezzi. La difesa: niente fretta e prezzo chiesto prima.",
    m: `Taxi: ufficiale, tassametro acceso o prezzo concordato prima di salire.
Biglietti: solo dal sito ufficiale o alla cassa.
Bancomat: dentro la banca, di giorno, coprendo il codice.
«La via è chiusa, vieni di qua»: si ringrazia e si prosegue.
Firme, braccialetti e fiori regalati: poi chiedono soldi.
Telefono e portafoglio in tasche davanti, soprattutto su metro e code.
Se succede: allontanarsi, denuncia, blocco carte. Discutere non serve.`,
    c: ["sicurezza"],
  },
  acqua: {
    s: "Se c'è un dubbio: acqua in bottiglia sigillata, niente ghiaccio, frutta da sbucciare. Cibo di strada sì, dove c'è fila e lo cuociono davanti a te.",
    m: `Mani pulite prima di mangiare: gel in tasca.
Attenzione a insalate, crudi, buffet tiepidi e succhi allungati con acqua.
Bambini, donne in gravidanza, anziani e chi ha lo stomaco delicato: più prudenza.
Quali farmaci portare lo dice il medico o il farmacista prima di partire.
Fonti: viaggiaresicuri.it e Ministero della Salute.`,
    c: ["acqua"],
    cm: ["salute", "cucina"],
  },
  natura_rispetto: {
    s: "Restare sul sentiero, riportare tutti i rifiuti, non toccare e non dare da mangiare agli animali, non portare via niente. Meno rumore si fa, più si vede.",
    m: `Permessi e numero chiuso: verifica sul sito ufficiale del parco, possono esaurirsi.
Droni: spesso vietati nelle aree protette.
Fuochi e campeggio solo dove è permesso.
Crema solare e repellente: attenzione dove ci sono coralli o sorgenti. In alcuni posti certi filtri sono vietati.
Guide del posto: sanno dove si può andare e il guadagno resta lì.
Gruppi piccoli e in orari diversi dai pullman.
Un reperto o un sasso «ricordo» può essere reato.`,
    c: ["divieti"],
  },
  animali: {
    s: "Regola semplice: sì a chi li guarda da lontano nel loro ambiente, no a chi li tocca, li cavalca, li fa esibire o li tiene in braccio per una foto.",
    m: `Da evitare: elefanti da cavalcare o lavare, tigri e felini da accarezzare, delfini in vasca, scimmie e rapaci al guinzaglio, serpenti per strada.
Buoni segnali: distanze minime, gruppi piccoli, avvistamento non garantito, guida naturalista, nessun cibo dato agli animali.
«Santuario» e «rifugio» sono parole libere: chiedi da dove arrivano gli animali, se si riproducono lì, se è permesso il contatto.
Barche per cetacei: motore lento e tempo limitato vicino agli animali.
Al cliente: «se promettono il contatto, non è un rifugio».
Un binocolo in valigia cambia l'esperienza.`,
  },
  volontariato: {
    s: "È serio se chiede competenze, dura abbastanza, risponde a un bisogno espresso da chi vive lì e mostra i conti. Se basta pagare e scegliere la settimana, è turismo.",
    m: `Mai orfanotrofi e attività a contatto con bambini per pochi giorni: può fare danni, anche con le migliori intenzioni.
Domande da fare: chi ha deciso il progetto? Cosa succede quando i volontari vanno via? Quanto della quota resta lì? Si toglie lavoro a qualcuno del posto?
Se il cliente ha poco tempo: meglio dormire, mangiare e muoversi con imprese locali, e donare a un'organizzazione verificata.
Visto e assicurazione: verifica, spesso il visto turistico non basta.
Foto di persone, soprattutto bambini: solo con permesso e con un motivo.`,
  },
  comunita: {
    s: "Quattro scelte fanno la differenza: alloggi di proprietà locale, guide del posto pagate il giusto, mangiare dove non ci sono pullman, comprare da chi produce. E dirlo al cliente, perché lo apprezza.",
    m: `Chiedi al corrispondente: quanto prende la guida? Di chi è l'hotel? Il laboratorio lavora anche senza turisti?
Più notti in meno posti: i soldi restano e il viaggio migliora.
Autisti locali invece del grande autonoleggio, dove ha senso.
Artigianato: comprare nel laboratorio, senza tirare troppo sul prezzo.
Visite alle comunità solo se le gestiscono loro e se sono d'accordo con foto e orari.
Nel programma scrivi chi incontreranno: è la parte che si vende da sola.`,
    cm: ["acquisti", "mance"],
  },
  folla: {
    s: "Tre leve: orario (all'apertura o nell'ultima ora), giorno (metà settimana, mai quando arrivano le navi), quartiere accanto. Il posto famoso si vede in un'ora, il resto del tempo si passa dove non va nessuno.",
    m: `Biglietti con orario, comprati dal sito ufficiale appena escono.
Dormire dentro la zona famosa, se si può: presto e la sera cambia tutto.
Pranzo alle 12 o alle 14.30, fuori dalle vie principali.
Mesi di mezzo invece dell'alta stagione, guardando prima il clima.
Per ogni posto pienissimo mettine uno simile e tranquillo nello stesso giorno.
Controlla il calendario di crociere, festività e ponti.
Spiega al cliente la scelta: «ci andate alle 8, poi lo lasciate agli altri».`,
    c: ["clima"],
    cm: ["vedere", "prenotare"],
  },
  sostenibile: {
    s: "Proponi scelte che si vedono, non etichette: arrivare in treno se è ragionevole, più notti in meno posti, un hotel che spiega cosa fa con acqua ed energia, guide e ristoranti del posto.",
    m: `Di solito il volo pesa più di tutto il resto: uno solo, diretto e per più giorni è già una scelta.
Hotel: chiedi una certificazione riconosciuta, per esempio secondo i criteri GSTC, o fatti concreti. «Eco» da solo non vuol dire niente.
Muoversi a piedi, in bici, con i mezzi.
Mangiare di stagione e locale.
Evita di promettere «a impatto zero»: le affermazioni ambientali vanno dimostrate.
Scrivi al cliente cosa avete scelto e perché, compreso quello che non è sostenibile: è lì che ti crede.`,
    cm: ["trasporti"],
  },

  // ——— escursioni ed esperienze ———
  porto: {
    s: "Escursione della nave se il posto è lontano o lo scalo è breve: se quella ritarda, la nave di regola aspetta. Fai da te se si resta vicino al porto e si torna almeno un'ora e mezza o due prima della partenza.",
    m: `Il tempo vero è quello a terra meno un'ora: sbarco, controlli, rientro anticipato.
Attenzione al fuso: conta l'ora di bordo, non quella del telefono.
Terza strada: tour privato con un operatore locale. Chiedi per iscritto cosa succede se si perde la nave.
Porto e città possono essere distanti: controlla sulla mappa e guarda se serve la lancia.
Portare documento, numero dell'agente portuale e una carta di pagamento.
Se il mare è mosso lo scalo può saltare: meglio prenotazioni rimborsabili.`,
    cm: ["trasporti"],
  },
  crociera: {
    s: "Prima l'itinerario, poi la nave, poi la cabina. Guarda quante ore si sta davvero in ogni porto e quanti giorni di navigazione ci sono: è quello che decide se piacerà.",
    m: `Con ragazzi: nave grande con attività per la loro età. Con chi cerca calma: nave media o piccola.
Cabina: a centro nave e ponti bassi se qualcuno soffre il mare. Lontano da discoteca, ascensori e ponte piscina se dormono leggero.
Balcone: vale di più con tanti giorni di mare e bei paesaggi, meno se si scende sempre.
Costi in più: mance di bordo, bevande, wifi, escursioni, ristoranti a tema, arrivo al porto.
Famiglie: cabina quadrupla o due comunicanti? Chiedi i metri quadri.
Documenti: valgono le regole di tutti i paesi toccati.
Se il volo è a parte, arrivare il giorno prima: la nave non aspetta.`,
    cm: ["clima"],
  },
  tour_gruppo: {
    s: "Piccolo (fino a 12-16 persone): più flessibile, più contatto con la guida, di solito prezzo più alto. Grande (30-50): costa meno, ma tempi fissi, attese e hotel per gruppi.",
    m: `Chiedi il numero massimo garantito, non «gruppi piccoli».
Guida: solo in italiano o in due lingue? Con due lingue ogni spiegazione dura il doppio.
Pasti: compresi, a menu fisso o liberi?
Tempo libero: quanto, e in posti dove ha senso averlo?
Partenza garantita o con un minimo di iscritti? Entro quando te lo dicono?
Ritmo: quanti hotel in quanti giorni.
Per chi: piccolo a chi ama fare domande e soste, grande a chi vuole spendere meno e non organizzare niente.`,
    cm: ["clima"],
  },
  tour_privato: {
    s: "Consiglialo se il tempo è poco, se ci sono bambini, anziani o interessi precisi, o se sono in quattro: diviso per quattro la differenza spesso si riduce molto. Altrimenti il condiviso va benissimo.",
    m: `Il privato compra tre cose: orario, ritmo e domande. Se per loro non contano, è una spesa inutile.
Via di mezzo: privato il primo giorno, per orientarsi, e condiviso per gli altri.
Oppure privato solo per la visita a cui tengono di più.
Chiedi cosa è compreso: ingressi, auto, pranzo, attesa.
Al cliente: «per questo giorno ti consiglio il privato, per quell'altro no». Il «no» rende credibile il «sì».`,
  },
  guida_privata: {
    s: "Vale la spesa dove il posto non si spiega da solo, dove la lingua è un ostacolo o se il tempo è poco. Mezza giornata all'inizio rende più di una giornata intera alla fine.",
    m: `Prima di prenotare chiedi: è autorizzata? Che lingua parla davvero? Chi sceglie il programma? Ingressi e trasporti sono compresi?
Fatti dire in che cosa è specializzata: arte, cucina, fotografia, bambini.
Chiarisci che non volete soste in negozi convenzionati.
Alternativa: visita a piedi in piccolo gruppo il primo giorno, poi in autonomia.
Tariffe e disponibilità si chiedono: niente cifre a memoria.`,
    cm: ["mance", "sicurezza"],
  },
  food_tour: {
    s: "È autentico se il gruppo è sotto le 10-12 persone, se si mangia dove ci sono persone del posto e se la guida ci vive. Se tutte le tappe sono nella via principale, è una passeggiata tra vetrine.",
    m: `Chiedi: quante tappe, quanto si mangia (assaggi o pasto), bevande comprese, lingua.
Allergie e diete: dirlo alla prenotazione e ripeterlo all'inizio.
Meglio il primo o il secondo giorno: poi sanno dove tornare.
Mattina con mercato, oppure sera con cibo di strada.
Leggi le recensioni che nominano i piatti e la guida, non solo «bellissimo».
Dopo, niente cena prenotata.`,
    c: ["cucina"],
  },
  barca: {
    s: "Prima del prezzo chiedi quattro cose: licenza e assicurazione, giubbotti per tutti (anche per bambini), numero massimo a bordo, cosa succede se il mare è brutto. Se rispondono male a una sola, si cambia.",
    m: `Compreso o no: carburante, skipper, pranzo, bevande, attrezzatura, tasse del parco, trasferimento al molo.
Rimborso o altra data in caso di maltempo: per iscritto.
Chi decide se si esce? Deve essere il comandante, non il venditore.
Ombra a bordo, bagno, radio o telefono che prende.
Mal di mare: il farmacista consiglia cosa prendere e quando.
Snorkeling: qualcuno in acqua con loro e nessun ancoraggio sul corallo.`,
    c: ["clima"],
    cm: ["sicurezza"],
  },
  prenota_prima: {
    s: "Va prenotato in anticipo tutto quello che ha posti contati: attrazioni con ingresso a orario, siti a numero chiuso, ristoranti famosi, treni panoramici, esperienze con poche persone.",
    m: `Compra solo dal sito ufficiale: molti siti simili aggiungono costi.
Segna quando escono i biglietti: a volte 30, 60 o 90 giorni prima.
Orari: controlla giorno di chiusura e festività prima di fissare le tappe.
A volte il biglietto è nominativo e chiedono il documento.
Non riempire tutto: una prenotazione a orario al giorno, al massimo due.
Se è finito: visita guidata autorizzata, ultima fascia, posti restituiti il giorno prima.`,
    c: ["prenotare"],
  },
  natura_sicura: {
    s: "Scegli in base alla persona più lenta, non alla più allenata: dislivello, ore, fondo del sentiero. Per chi va da solo: percorso frequentato, guida o piccolo gruppo, e qualcuno che sa a che ora rientra.",
    m: `Chiedi l'esperienza vera: «l'ultima camminata quanto è durata?».
Per chi non è allenato: fino a 3 ore e 300 metri di salita.
Meteo guardato la mattina stessa, partenza presto.
In zaino: acqua, strato caldo, antipioggia, batteria, fischietto, mappa senza internet.
Operatore: guida abilitata, assicurazione, numero massimo di persone, cosa fa se il tempo cambia.
Assicurazione del cliente: copre il soccorso e quell'attività?
Un'alternativa facile lo stesso giorno, senza farla sembrare una rinuncia.`,
    c: ["clima"],
    cm: ["sicurezza"],
  },
  avventura: {
    s: "Adrenalina sì, con tre controlli: operatore con licenza e assicurazione, attrezzatura e manutenzione dichiarate, requisiti scritti (età, peso, salute). Chi non sa rispondere non è l'operatore giusto.",
    m: `Livelli: facile (zip line, kayak tranquillo), medio (rafting, canyoning, vie ferrate), alto (parapendio, bungee, immersioni profonde).
Assicurazione del viaggiatore: molte escludono questi sport. Chiedi un'estensione.
Dopo le immersioni non si vola subito: di solito si aspettano 18-24 ore, lo dice il centro sub.
Niente alcol la sera prima. Problemi di salute: decide il medico.
Meglio a metà viaggio, non il giorno prima del volo.
Moduli di scarico di responsabilità: leggerli prima, non sul posto all'ultimo minuto.`,
    cm: ["vedere", "salute"],
  },
  esperienza_vera: {
    s: "È vera se quelle persone lo farebbero anche senza turisti: un pescatore, un forno, un laboratorio, una lezione in casa. Se c'è un palco e un orario fisso ogni sera, è uno spettacolo.",
    m: `Dove cercare: corrispondente locale, associazioni di artigiani, cooperative di guide, il proprietario dell'hotel piccolo.
Chiedi: quante persone alla volta? Chi ci guadagna? Cosa si fa con le mani?
Paga il giusto e non trattare sul prezzo di una giornata di lavoro.
Prepara il cliente: orari elastici, posti semplici, foto solo con permesso.
Una ogni tre o quattro giorni basta: se sono troppe sembrano una collezione.`,
    c: ["vedere"],
    cm: ["usanze"],
  },
  mercati: {
    s: "Vanno visti al mattino presto. Il mercato giusto ha persone del posto con la borsa della spesa. Assaggiare quello che ha più fila.",
    m: `Orari e giorni di chiusura vanno verificati: cambiano con stagione e festività.
Igiene: cotto al momento, mani e taglieri puliti, frutta da sbucciare.
Contanti piccoli e una borsa di tela.
Foto: prima si compra qualcosa, poi si chiede.
Un giro con una guida o un cuoco vale la spesa se poi si cucina.
Attenzione alle borse nelle corsie strette.
Per i nomi dei mercati scrivimi «cerca su internet i mercati di …».`,
    c: ["cucina"],
    cm: ["orari", "acquisti"],
  },
  cena_speciale: {
    s: "Cerca il posto per la cucina e chiedi il tavolo per la vista, non il contrario. Prenota per il tramonto, segnala l'occasione e chiedi se c'è un menu fisso o una spesa minima.",
    m: `Per dei nomi veri scrivimi «cerca su internet» e cosa vuoi: uso l'AI e ti porto siti e fonti.
Leggi le recensioni recenti sui piatti. Se parlano solo del panorama, il cibo è così così.
Alternative che sorprendono: cena in una casa privata, un cuoco in hotel, un posto piccolo.
Chiedi abbigliamento, deposito, cancellazione, allergie.
Trasporto per il ritorno già organizzato.
Un piano al coperto se il tavolo è all'aperto.`,
    c: ["cucina"],
  },
  sera: {
    s: "Tre idee che piacciono quasi sempre: passeggiata nel centro illuminato con un dolce, musica dal vivo in un posto piccolo, un panorama dopo il tramonto. E il rientro deciso prima di uscire.",
    m: `Per chi viaggia lontano per la prima volta: una visita serale con guida il primo giorno. Si orientano e si sentono sicuri.
Altre idee: teatro o concerto in un luogo storico, mercato notturno, giro in barca, osservazione delle stelle fuori città.
Con ragazzi: gelato, sala giochi, stadio.
Orari: in alcuni paesi si cena alle 18 e presto è tutto chiuso, in altri si comincia alle 22.
Rientro: taxi ufficiale o app, ultimo mezzo controllato.
Programmi e biglietti vanno verificati per la data.`,
    c: ["vedere"],
    cm: ["sicurezza", "orari"],
  },
  museo: {
    s: "Scegli quello che racconta il posto, non per forza il più famoso: quello che non troverebbero in nessun'altra città. Se hanno due ore, uno solo, con cinque opere o sale decise prima.",
    m: `Chiedi cosa incuriosisce: storia, arte, mare, scienza, moda. Un piccolo museo giusto batte un grande museo generico.
Con poco tempo: prima apertura o ultime due ore.
Biglietto a orario dal sito ufficiale. Controlla giorno di chiusura, lavori e giorni gratuiti, che spesso sono i più affollati.
Una guida di un'ora vale più di tre ore da soli.
Quando piove ci vanno tutti: meglio averlo già in programma.`,
    c: ["vedere"],
    cm: ["orari", "prenotare"],
  },
  giornata_lenta: {
    s: "Una traccia: colazione lunga in un caffè di quartiere, mattina in un parco o sull'acqua, pranzo al mercato, due ore senza niente, un aperitivo con vista. Una sola prenotazione, la cena.",
    m: `Scegli un quartiere e restaci: gli spostamenti sono quello che stanca.
Mettila a metà viaggio, dopo la giornata più piena.
Un posto dove sedersi ogni ora: panchina, libreria, terrazza.
Terme o una lezione breve se vogliono «fare qualcosa».
Nel programma scrivi proprio «giornata lenta», con tre idee facoltative: altrimenti sembra un buco.
Controlla che non sia il giorno di chiusura di caffè e mercati.`,
    c: ["vedere"],
    cm: ["orari"],
  },

  // ——— itinerari ———
  pioggia: {
    s: "Tre mosse adesso: 1) guarda il meteo ora per ora, a volte piove solo mezza giornata; 2) sposta le cose all'aperto a dopodomani; 3) per domani una cosa al coperto e una coccola: museo o laboratorio, poi terme, mercato coperto o un pranzo lungo.",
    m: `Per chi è sportivo: palestra di arrampicata, piscina, camminata breve con l'attrezzatura giusta. Pioggia non vuol dire pericolo, temporale e vento sì.
Chiama i fornitori adesso: molti spostano senza penale se li avvisi il giorno prima.
Sentieri, barche e quota: decide l'operatore o l'autorità del posto, mai il cliente da solo.
Con l'auto: a volte basta spostarsi dall'altra parte della regione.
Tieni la giornata più bella all'aperto per quando torna il sole.`,
    c: ["vedere"],
  },
  giorno_libero: {
    s: "Lascialo libero davvero e scrivi sotto tre idee facoltative: una vicina e gratuita, una con prenotazione, una per chi non vuole fare niente. Con la frase «se vi va».",
    m: `Posizione giusta: dopo la giornata più intensa, mai il primo o l'ultimo giorno.
Controlla che non sia festivo o giorno di chiusura.
Per ogni idea scrivi tempo, come arrivarci e se serve prenotare.
Dai un numero da chiamare se cambiano idea la mattina stessa.
Non è un buco nel programma: è quello che poi raccontano.`,
    c: ["vedere"],
    cm: ["orari"],
  },
  aggiungi_tappa: {
    s: "Una tappa in più ci sta se lascia almeno due notti piene e non costa più di mezza giornata di viaggio. Altrimenti è una maratona: conta porta a porta, con valigie, check-out e check-in.",
    m: `Prova così: togli dal totale le mezze giornate di spostamento. Se restano meno di due giorni interi per tappa, è troppo.
Una notte sola vuol dire vedere il posto stanchi e al buio.
Se ci tengono: metti la tappa all'inizio o alla fine, arrivando in una città e ripartendo da un'altra.
Oppure trasformala in gita di un giorno, se è sotto le due ore.
Chiedi cosa sono disposti a togliere: se la risposta è «niente», la risposta è no.
Se il viaggio è già su Grand Route aprilo e usa «Controlla il viaggio»: segnala tappe strette e trasferimenti lunghi.`,
    cm: ["trasporti"],
  },
  togli_tappe: {
    s: "Taglia in quest'ordine: 1) le notti singole; 2) le tappe che richiedono più di due ore solo per arrivarci; 3) i doppioni, cioè due posti che danno la stessa emozione. Salva sempre il posto per cui hanno scelto il viaggio.",
    m: `Con 4 giorni: una base, al massimo due. Con 7: due o tre. Con 10: tre o quattro.
Un'alternativa al taglio: la tappa diventa una sosta di due ore lungo la strada.
Tieni una mezza giornata vuota: gli imprevisti ci sono sempre.
Racconta il taglio come un guadagno: «vi ho dato una sera in più qui».
Quello che togli mettilo in una riga: «per la prossima volta».
Se il viaggio è già su Grand Route, «Controlla il viaggio» trova da solo le giornate troppo piene.`,
    cm: ["vedere"],
  },
  ordine_tappe: {
    s: "Metodo: segna sulla mappa arrivo, partenza e tappe, poi unisci i punti senza incrociare le linee. Se la prima e l'ultima città sono lontane, valuta di arrivare in una e ripartire dall'altra.",
    m: `L'ultima notte vicino all'aeroporto di partenza, soprattutto con volo al mattino.
Il posto più riposante alla fine, quello più faticoso nei primi giorni.
Controlla i giorni: mercati, musei chiusi, traghetti che non partono tutti i giorni.
Se una tappa obbliga a tornare indietro, falla come gita di un giorno.
Quando il viaggio è su Grand Route apri «Mappa del percorso»: gli zig zag si vedono a occhio.
Per partire dalle tappe che hai già scritto incollale in «Parti da una richiesta», in Nuovo viaggio.`,
    cm: ["trasporti"],
    go: ["nuovo"],
  },
  ritmo: {
    s: "Regola umana: una cosa importante al giorno, una facile, e un pomeriggio libero ogni tre giorni. Vedere tutto stanca e si ricorda poco: meglio scegliere cinque cose e viverle bene.",
    m: `In 10 giorni: tre basi, mai quattro spostamenti di fila.
Metti le visite che richiedono testa al mattino, la natura e i paesi al pomeriggio.
Dopo un trasferimento oltre le tre ore, niente visite: passeggiata e cena.
Ogni tre giorni una sveglia libera.
Dai una lista «se avete energia»: così non sentono di perdere qualcosa.
Al cliente: «le cose sono in ordine d'importanza. Se siete stanchi saltate l'ultima».`,
    cm: ["vedere", "trasporti"],
  },
  regge: {
    s: "Controlla cinque cose, in ordine: ore di spostamento al giorno (sopra 3-4 è pesante), notti per tappa (almeno due), giorni di chiusura, margine prima dei voli, una pausa ogni tre giorni.",
    m: `Se il viaggio è su Grand Route aprilo, premi Zefiro e poi «Controlla il viaggio»: i controlli automatici, gratis e senza AI, trovano sovrapposizioni, notti senza hotel, giornate troppo piene, festività e musei chiusi.
A mano: scrivi per ogni giorno ora di uscita e di rientro. Se superano le 11 ore, togli qualcosa.
Tempi di strada: aggiungi il 30% a quelli della mappa, soste comprese.
Primo e ultimo giorno contano come mezze giornate.
Orari di apertura: vanno verificati sui siti ufficiali per quelle date.
Prova del nove: tu lo faresti con quelle persone?`,
    cm: ["trasporti", "errori"],
    go: ["viaggi"],
  },
  prima_volta: {
    s: "La prima volta si va sul classico, ma fatto bene: i due o tre posti famosi negli orari giusti, un quartiere o un paese normale, un'esperienza con chi ci vive. Si saltano i posti nati per i pullman.",
    m: `Trappole tipiche: ristoranti con le foto dei piatti davanti ai monumenti, negozi «consigliati» dall'autista, spettacoli serali con cena, tour che toccano dieci cose in un giorno.
Meno tappe del previsto: la prima volta si sottovalutano le distanze.
Primo giorno leggero, con qualcuno che li accoglie.
Dai una riga su cosa aspettarsi: caldo, folla, rumore, tempi lenti. Così non sono sorprese.`,
    c: ["vedere"],
    cm: ["errori", "prenotare"],
  },
  tema: {
    s: "Scegli una base sola al centro del tema e muoviti a raggiera. Un'esperienza forte al giorno, sempre con qualcuno che lo fa di mestiere, e una giornata senza tema per respirare.",
    m: `Cammino leggero: percorsi ad anello di 2-4 ore, con sosta per pranzo e ritorno sicuro.
Mercati: controlla i giorni, decidono loro l'ordine delle tappe.
Vino: due cantine al giorno al massimo, con autista, prenotate.
Musei: uno grande al mattino, uno piccolo e strano al pomeriggio.
Paesi autentici: dormici, non solo visitarli.
Architettura e arte: una guida specializzata per mezza giornata.
Oltre i 7 giorni cambia base una volta.
Verifica stagione e aperture: i viaggi a tema si rompono su quelle.`,
    c: ["vedere"],
    cm: ["clima"],
  },

  // ——— mete ———
  paura_meta: {
    s: "Non dire «è sicurissimo» e non dire «lasci perdere»: chiedi di cosa ha paura, poi separa le zone. Leggete insieme viaggiaresicuri.it e lascia decidere al cliente.",
    m: `Traccia: «capisco il timore. Le zone da evitare sono queste, noi andiamo in quest'altra. Ci muoviamo così, e questo è il numero da chiamare».
Cose concrete che tranquillizzano: transfer privati, hotel in zona centrale, guida locale, rientro la sera organizzato, polizza medica.
Segna data e fonte di quello che hai letto: le situazioni cambiano.
Se dopo tutto resta la paura, cambia meta: un viaggio vissuto in ansia non è un regalo.
Se la Farnesina sconsiglia il viaggio, non si propone.`,
    c: ["sicurezza"],
    copy: `Capisco il dubbio, e fai bene a chiedere. Ti dico le cose come stanno.
Ci sono zone da evitare: [zone]. Il vostro viaggio passa da [zone del viaggio], e oggi viaggiaresicuri.it dice [cosa dice, con la data].
In più vi organizzo: [transfer privati, hotel in zona centrale, un contatto locale].
Guardiamo insieme la pagina ufficiale? Se dopo non ti senti tranquillo cambiamo meta, senza problemi.`,
  },
  moda: {
    s: "Una meta di moda vale la pena se piacerebbe anche senza foto sui social. Tre domande: vogliono quel posto o quella foto? Reggono folla e prezzi? C'è un periodo o una zona in cui è ancora se stessa?",
    m: `Perché una meta diventa richiesta: voli nuovi, una serie tv, un prezzo buono, passaparola. Capire quale ti dice quanto durerà.
Per chi funziona: chi ama le novità e può andare nei mesi di mezzo.
Per chi no: chi cerca silenzio in alta stagione o ha un budget stretto.
Proponi una versione tua: stessa meta, zona meno battuta, orari diversi.
O la meta accanto, con la stessa atmosfera.
Di' la tua con onestà: se secondo te è sopravvalutata per loro, spiega il motivo.`,
    c: ["clima"],
    cm: ["vedere", "errori"],
  },
  lusso_discreto: {
    s: "Lusso silenzioso: poche camere, spazio, natura, personale che ricorda il tuo nome. Cerca case storiche, lodge, piccoli hotel di famiglia di alto livello. Il lusso vero è la guida giusta e nessuna fila.",
    m: `Dove spendere: camera migliore in un posto piccolo, transfer privato, guida bravissima, volo comodo.
Dove non serve: marmi, cene stellate ogni sera, auto vistose.
Parole da usare: riservato, su misura, silenzioso. Da non usare: esclusivo, VIP, top.
Un'esperienza fuori orario (museo a porte chiuse, chef in casa) vale più di una suite. Va verificata con il fornitore.
Chiedi l'ultimo posto in cui si sono sentiti bene: è la guida più precisa.
Avvisa le strutture: niente sorprese vistose, solo attenzioni.`,
    c: ["clima"],
    cm: ["vedere"],
  },
  viaggio_vita: {
    s: "Con tante settimane la tentazione è aggiungere: meglio andare a fondo. Tre o quattro basi, una sola parte faticosa, gli ultimi quattro giorni di riposo. Ha senso se la stagione è buona in quasi tutto il percorso.",
    m: `Traccia: prima settimana città e cultura, seconda natura o strada, terza una zona poco battuta e poi riposo.
Controlla il clima zona per zona, non del paese intero.
Un secondo paese solo se è vicino e aggiunge qualcosa di diverso.
Tieni due giorni senza programma: servono.
Budget: su un viaggio lungo il volo pesa meno al giorno. Hotel semplici per strada, uno speciale alla fine.
Prenota presto quello che ha posti contati, lascia libero il resto.`,
    c: ["clima"],
    cm: ["vedere", "prenotare"],
    go: ["nuovo"],
  },
  stagione: {
    s: "Ti dico cosa risulta per quel posto. Il meteo resta una probabilità: nessuno può garantire il sole, e un'indicazione onesta oggi evita una lamentela domani.",
    m: `Le medie parlano di anni: la settimana del cliente può essere diversa. Previsioni affidabili solo negli ultimi 5-7 giorni.
Stagione delle piogge a volte vuol dire acquazzoni brevi, a volte giornate intere: dipende dal posto.
Metti nel programma alternative al coperto e lascia spostabili le cose all'aperto.
Bassa stagione: meno gente, ma qualche chiusura. Verifica hotel, traghetti e parchi.
Al cliente: «di solito in quel periodo…», mai «ci sarà».`,
    c: ["clima"],
    cm: ["valigia"],
  },
} satisfies Record<string, TradeAnswer>;
