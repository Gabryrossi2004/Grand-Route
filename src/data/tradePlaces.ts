// Mete per «dove li mando?», «weekend lungo da Torino», «vogliono Praga ma senza folla» (solo server, in italiano).
// Scelte da noi. Il periodo NON si scrive qui: si legge dalla scheda del paese (zona «a», tabella «Quando andare»), così non può discordare.
// Regole: docs/ZEFIRO-MESTIERE.md. Prova: scripts/check-trade.ts controlla che paese e zona esistano davvero.

export type Theme = "mare" | "citta" | "natura" | "montagna" | "terme" | "shopping" | "animali" | "architettura" | "cibo" | "musei" | "bimbi" | "cammino" | "mercati" | "vino" | "neve" | "romantico";
export type Meta = {
  /** come si chiama */
  n: string;
  c: string;
  /** inizio del nome della zona nella scheda */
  a: string;
  /** b: fino a circa 3 ore di volo dall'Italia (o in Italia); m: 3-6 ore; l: di più */
  h: "b" | "m" | "l";
  t: Theme[];
  why: string;
  /** sul posto di solito si spende meno che in Italia */
  cheap?: true;
};

export const METE: Meta[] = [
  // vicino
  { n: "Canarie", c: "ES", a: "Canarie", h: "m", t: ["mare", "natura", "cammino", "bimbi"], why: "clima mite tutto l'anno, spiagge e vulcani. D'inverno l'acqua è fresca: più passeggiate che bagni" },
  { n: "Madeira", c: "PT", a: "Madeira", h: "m", t: ["natura", "cammino", "romantico"], why: "sentieri, giardini e oceano. Poche spiagge: non è una meta da sdraio" },
  { n: "Algarve", c: "PT", a: "Algarve", h: "b", t: ["mare", "natura", "bimbi"], why: "scogliere e spiagge lunghe. L'oceano resta fresco anche d'estate", cheap: true },
  { n: "Creta", c: "GR", a: "Creta", h: "b", t: ["mare", "cibo", "natura", "bimbi"], why: "mare, montagna e taverne. È grande: meglio una zona sola" },
  { n: "Rodi e Dodecaneso", c: "GR", a: "Dodecaneso", h: "b", t: ["mare", "architettura", "bimbi"], why: "borgo medievale e mare caldo fino a ottobre" },
  { n: "Corfù e Cefalonia", c: "GR", a: "Isole Ionie", h: "b", t: ["mare", "bimbi", "natura"], why: "mare verde e colline, più riparate dal vento delle Cicladi" },
  { n: "Milos, Paros e Naxos", c: "GR", a: "Cicladi", h: "b", t: ["mare", "romantico"], why: "case bianche e mare splendido. A luglio e agosto c'è il vento, che rinfresca" },
  { n: "Minorca e Formentera", c: "ES", a: "Baleari", h: "b", t: ["mare", "bimbi", "romantico"], why: "calette chiare e sabbia fine, più tranquille di Ibiza e Maiorca" },
  { n: "Istria e Quarnaro", c: "HR", a: "Istria", h: "b", t: ["mare", "cibo", "bimbi"], why: "si arriva in auto dal nord, mare pulito e borghi. Le spiagge sono di roccia o ghiaia" },
  { n: "Lissa, Brač e Hvar", c: "HR", a: "Dalmazia centrale", h: "b", t: ["mare", "romantico"], why: "isole in fila, da girare in traghetto" },
  { n: "Malta e Gozo", c: "MT", a: "Malta interna", h: "b", t: ["architettura", "mare", "cammino"], why: "volo breve, storia ovunque e calette. Inverno mite" },
  { n: "Cipro", c: "CY", a: "Paphos", h: "m", t: ["mare", "architettura"], why: "tra i mari più caldi d'Europa in autunno, e siti archeologici" },
  { n: "Djerba", c: "TN", a: "Djerba", h: "b", t: ["mare", "bimbi"], why: "spiagge basse e hotel comodi con i bambini", cheap: true },
  { n: "Mar Rosso", c: "EG", a: "Mar Rosso", h: "m", t: ["mare", "natura", "bimbi"], why: "barriera corallina a poca distanza dalla riva", cheap: true },
  { n: "Capo Verde", c: "CV", a: "Sal", h: "m", t: ["mare", "natura"], why: "sole e oceano a circa sei ore. Il vento c'è quasi sempre" },
  { n: "Puglia, Sicilia e Sardegna", c: "IT", a: "Mare del sud", h: "b", t: ["mare", "cibo", "bimbi", "romantico"], why: "nessun documento da preparare e tanti orari per arrivarci" },
  { n: "Riviera albanese", c: "AL", a: "Riviera albanese", h: "b", t: ["mare"], why: "mare ionico chiaro. Le strade della costa sono lente", cheap: true },
  { n: "Bocche di Cattaro", c: "ME", a: "Bocche di Cattaro", h: "b", t: ["architettura", "natura", "romantico"], why: "un fiordo mediterraneo con borghi veneziani", cheap: true },
  { n: "Budapest", c: "HU", a: "Budapest", h: "b", t: ["citta", "terme", "architettura", "romantico", "cibo"], why: "bagni termali storici, palazzi liberty e un centro facile da girare", cheap: true },
  { n: "Bled e Bohinj", c: "SI", a: "Alpi Giulie", h: "b", t: ["natura", "terme", "romantico", "cammino", "bimbi"], why: "laghi, passeggiate facili e hotel con piscine. Dal nord ci si arriva in auto" },
  { n: "Lubiana", c: "SI", a: "Lubiana", h: "b", t: ["citta", "mercati", "architettura", "cibo"], why: "piccola, verde e quasi senza auto in centro" },
  { n: "Merano e Bressanone", c: "IT", a: "Montagna", h: "b", t: ["terme", "montagna", "neve", "natura", "cibo", "bimbi"], why: "terme con vista sulle montagne e mercatini, arrivando in treno" },
  { n: "Val d'Orcia e Saturnia", c: "IT", a: "Campagne e borghi", h: "b", t: ["terme", "vino", "cibo", "natura", "romantico"], why: "acqua calda all'aperto, borghi e cantine. Serve l'auto" },
  { n: "Lago di Garda e Verona", c: "IT", a: "Liguria e laghi", h: "b", t: ["terme", "natura", "bimbi", "vino", "romantico"], why: "terme a Sirmione, parchi e barca, a poche ore dal centro-nord" },
  { n: "Vienna", c: "AT", a: "Vienna", h: "b", t: ["citta", "musei", "architettura", "shopping", "animali", "bimbi", "cibo"], why: "musei, caffè e lo zoo di Schönbrunn, uno dei più antichi al mondo" },
  { n: "Salisburgo", c: "AT", a: "Salisburgo", h: "b", t: ["natura", "architettura", "romantico", "cammino"], why: "centro barocco e laghi a mezz'ora" },
  { n: "Praga", c: "CZ", a: "Praga", h: "b", t: ["citta", "architettura", "romantico"], why: "gotico, barocco e cubismo a piedi. Meglio al mattino presto", cheap: true },
  { n: "Cracovia", c: "PL", a: "Cracovia", h: "b", t: ["citta", "architettura", "musei", "cibo"], why: "centro medievale, quartiere ebraico e miniera di sale", cheap: true },
  { n: "Sofia e Plovdiv", c: "BG", a: "Centro", h: "b", t: ["citta", "architettura", "vino"], why: "teatro romano e quartieri di artisti, ancora poco battute", cheap: true },
  { n: "Transilvania", c: "RO", a: "Transilvania", h: "b", t: ["natura", "architettura", "animali"], why: "città sassoni, castelli e un rifugio per orsi vicino a Brașov", cheap: true },
  { n: "Barcellona", c: "ES", a: "Barcellona", h: "b", t: ["citta", "architettura", "shopping", "mare", "cibo", "bimbi"], why: "Gaudí, mercati e mare in un fine settimana" },
  { n: "Valencia", c: "ES", a: "Valencia", h: "b", t: ["citta", "architettura", "animali", "bimbi", "cibo", "mare"], why: "Città delle Arti, acquario enorme e il parco nel vecchio fiume" },
  { n: "Siviglia e Granada", c: "ES", a: "Andalusia", h: "b", t: ["citta", "architettura", "cibo", "romantico"], why: "patii, tapas e l'Alhambra, da prenotare con molto anticipo" },
  { n: "Lisbona", c: "PT", a: "Lisbona", h: "b", t: ["citta", "architettura", "shopping", "cibo", "animali", "romantico"], why: "quartieri in collina, azulejos e l'Oceanario" },
  { n: "Porto e il Douro", c: "PT", a: "Porto", h: "b", t: ["citta", "vino", "cibo", "architettura", "romantico"], why: "cantine, fiume e una città a misura d'uomo", cheap: true },
  { n: "Parigi", c: "FR", a: "Parigi", h: "b", t: ["citta", "shopping", "musei", "architettura", "romantico"], why: "volo breve da molte città italiane, bella con qualsiasi tempo" },
  { n: "Provenza", c: "FR", a: "Provenza", h: "b", t: ["natura", "vino", "mercati", "romantico"], why: "mercati, borghi di pietra e lavanda tra giugno e luglio" },
  { n: "Alsazia", c: "FR", a: "Alsazia", h: "b", t: ["vino", "architettura", "mercati", "romantico"], why: "case a graticcio e strada dei vini. A dicembre i mercatini" },
  { n: "Londra", c: "GB", a: "Londra", h: "b", t: ["citta", "shopping", "musei", "mercati", "bimbi"], why: "negozi, mercati e grandi musei gratuiti. Per gli italiani servono passaporto e autorizzazione elettronica" },
  { n: "Edimburgo e le Highlands", c: "GB", a: "Scozia", h: "b", t: ["natura", "architettura", "cammino", "romantico"], why: "castelli e brughiere. Servono passaporto e autorizzazione elettronica" },
  { n: "Amsterdam", c: "NL", a: "Amsterdam", h: "b", t: ["citta", "musei", "shopping", "architettura", "animali"], why: "canali e musei a piedi o in bici" },
  { n: "Monaco e la Baviera", c: "DE", a: "Baviera", h: "b", t: ["citta", "musei", "animali", "natura", "bimbi"], why: "uno zoo nel verde, castelli e laghi. Dal nord-est ci si va in treno" },
  { n: "Berlino", c: "DE", a: "Berlino", h: "b", t: ["citta", "architettura", "musei", "shopping", "animali"], why: "architettura contemporanea, storia e mercatini dell'usato" },
  { n: "Copenaghen", c: "DK", a: "Copenaghen", h: "b", t: ["citta", "architettura", "cibo", "bimbi"], why: "design, porto balneabile e Tivoli. I prezzi sono alti" },
  { n: "Città d'arte italiane", c: "IT", a: "Città d'arte", h: "b", t: ["citta", "musei", "architettura", "shopping", "cibo"], why: "in treno, senza controlli e senza perdere mezza giornata" },
  { n: "Atene", c: "GR", a: "Atene", h: "b", t: ["citta", "architettura", "musei", "cibo"], why: "Acropoli al mattino, mare a mezz'ora" },
  // medio raggio
  { n: "Istanbul", c: "TR", a: "Istanbul", h: "b", t: ["citta", "shopping", "mercati", "cibo", "architettura"], why: "bazar, moschee e traghetti tra due continenti", cheap: true },
  { n: "Marrakech", c: "MA", a: "Città imperiali", h: "m", t: ["citta", "shopping", "mercati", "architettura", "romantico"], why: "riad, giardini e souk a poche ore di volo", cheap: true },
  { n: "Giordania", c: "JO", a: "Petra", h: "m", t: ["architettura", "natura", "cammino"], why: "Petra, Wadi Rum e Mar Morto in una settimana" },
  { n: "Oman", c: "OM", a: "Muscat", h: "m", t: ["natura", "mare", "architettura"], why: "deserto, canyon e coste tranquille" },
  { n: "Dubai e Abu Dhabi", c: "AE", a: "Dubai", h: "m", t: ["mare", "shopping", "architettura", "bimbi"], why: "sole d'inverno, spiaggia e servizi facili con i bambini" },
  { n: "Lapponia", c: "FI", a: "Lapponia", h: "m", t: ["neve", "animali", "bimbi", "natura"], why: "renne, slitte e aurora. Da vestirsi sul serio" },
  { n: "Islanda del sud", c: "IS", a: "Costa sud", h: "m", t: ["natura", "terme", "animali"], why: "cascate, ghiacciai e piscine calde" },
  // lungo raggio
  { n: "Maldive", c: "MV", a: "Atolli centrali", h: "l", t: ["mare", "romantico"], why: "laguna e silenzio. Con più di una settimana qualcuno si annoia: chiedilo" },
  { n: "Zanzibar", c: "TZ", a: "Zanzibar", h: "l", t: ["mare", "mercati", "romantico"], why: "mare e un centro storico vero. Attenzione alle maree sulla costa est" },
  { n: "Mauritius", c: "MU", a: "Costa ovest", h: "l", t: ["mare", "natura", "bimbi", "romantico"], why: "mare, montagne e hotel molto adatti alle famiglie" },
  { n: "Seychelles", c: "SC", a: "Praslin", h: "l", t: ["mare", "natura", "romantico"], why: "graniti e palme, da girare a piedi e in bici" },
  { n: "Phuket e Krabi", c: "TH", a: "Mare delle Andamane", h: "l", t: ["mare", "cibo", "bimbi"], why: "isole di roccia e cucina strepitosa", cheap: true },
  { n: "Koh Samui e Koh Tao", c: "TH", a: "Golfo del Siam", h: "l", t: ["mare", "cibo", "bimbi"], why: "è il mare thailandese giusto per la nostra estate", cheap: true },
  { n: "Bali", c: "ID", a: "Bali", h: "l", t: ["mare", "natura", "cibo", "romantico"], why: "templi, risaie e onde. Per il mare da cartolina meglio aggiungere le Gili", cheap: true },
  { n: "Sri Lanka del sud", c: "LK", a: "Costa sud", h: "l", t: ["mare", "natura", "animali"], why: "spiagge, tè ed elefanti da vedere liberi nei parchi", cheap: true },
  { n: "Vietnam centrale", c: "VN", a: "Centro", h: "l", t: ["mare", "cibo", "architettura"], why: "Hoi An, Hué e la spiaggia nello stesso posto", cheap: true },
  { n: "Riviera Maya e Yucatán", c: "MX", a: "Riviera Maya", h: "l", t: ["mare", "natura", "architettura"], why: "Caraibi, cenote e siti maya" },
  { n: "Bayahibe", c: "DO", a: "Bayahibe", h: "l", t: ["mare", "bimbi"], why: "Caraibi tranquilli e barca per Saona" },
  { n: "Polinesia Francese", c: "PF", a: "Tahiti", h: "l", t: ["mare", "romantico"], why: "il viaggio è lunghissimo: ha senso da due settimane in su" },
];

/** «Vogliono Praga ma senza folla»: la chiave è come la scrive chi chiede, già ripulita; più nomi separati da «|». */
export const QUIETER: [keys: string, list: [name: string, why: string][]][] = [
  ["turchia|istanbul", [["Georgia", "Tbilisi, monasteri e montagne, con una cucina che conquista"], ["Costa della Licia (Kaş, Patara)", "stessa Turchia, sentieri e baie senza i grandi villaggi"], ["Uzbekistan", "bazar, cupole blu e città della Via della Seta"]]],
  ["cappadocia", [["Göreme e Ihlara in bassa stagione", "stessi paesaggi, meno mongolfiere e meno pullman"], ["Mardin e Midyat", "pietra dorata e monasteri: prima leggi gli avvisi sulla zona"], ["Vardzia, in Georgia", "un monastero scavato nella roccia, quasi senza gente"]]],
  ["praga|cechia|repubblica ceca", [["Olomouc", "barocco, piazze e un orologio astronomico, senza la ressa"], ["Brno", "caffè, architettura moderna e vita da città universitaria"], ["Breslavia, in Polonia", "ponti e case colorate, prezzi gentili"]]],
  ["maldive", [["Seychelles, La Digue e Praslin", "stesso oceano, ma con natura e strade da girare in bici"], ["Isole abitate delle Maldive", "guesthouse e vita vera. Si rispettano abbigliamento e regole locali"], ["Nosy Be, in Madagascar", "isole e tartarughe, più semplice nei servizi"]]],
  ["costa rica", [["Panama, Bocas del Toro e Boquete", "foresta, caffè e Caraibi con meno gruppi"], ["Penisola di Osa", "stessa Costa Rica, ma la parte più selvaggia"], ["Ecuador, foresta nebulosa di Mindo", "colibrì e cascate a due ore da Quito"]]],
  ["santorini|mykonos|grecia|cicladi", [["Folegandros e Sifnos", "scogliere e case bianche, senza navi da crociera"], ["Citera", "spiagge, borghi e nessuna fretta"], ["Nisyros", "un vulcano da camminarci dentro e villaggi tranquilli"]]],
  ["creta", [["Creta del sud (Paleochora, Loutro)", "stessa isola, dove finisce la strada"], ["Citera", "piccola, verde e lenta"], ["Karpathos", "mare bellissimo e villaggi di tradizione"]]],
  ["barcellona|spagna", [["Valencia", "mare, architettura e tapas con più spazio"], ["Girona e la Costa Brava", "borgo medievale e calette, fuori da agosto"], ["Saragozza", "arte moresca e Goya, ci si ferma in treno"]]],
  ["ibiza|maiorca|baleari", [["Minorca", "calette e sentiero costiero"], ["Formentera a giugno o settembre", "stessa acqua, molta meno gente"], ["El Hierro o La Gomera, alle Canarie", "natura e silenzio"]]],
  ["venezia|italia", [["Chioggia e la laguna sud", "canali e pescatori, dormendo fuori dal centro"], ["Treviso", "acqua, portici e osterie"], ["Trieste", "caffè, mare e Mitteleuropa"]]],
  ["roma", [["Viterbo e la Tuscia", "borghi, terme e giardini"], ["Ravenna", "mosaici straordinari e poche file"], ["Matera fuori stagione", "la sera, quando i gruppi sono andati via"]]],
  ["firenze|toscana", [["Lucca", "mura, torri e biciclette"], ["Arezzo e il Casentino", "Piero della Francesca e foreste"], ["Marche (Urbino, Ascoli Piceno)", "stesse colline, un'altra calma"]]],
  ["cinque terre|liguria", [["Golfo dei Poeti (Tellaro, Lerici)", "borghi a picco e barche"], ["Camogli e San Fruttuoso", "sentieri e mare, meglio in settimana"], ["Finale e Noli", "spiagge, borghi e arrampicata"]]],
  ["costiera amalfitana|positano|amalfi", [["Cilento", "mare pulito, templi di Paestum e borghi"], ["Maratea", "costa verticale e poche auto"], ["Procida", "colori e ritmo lento, meglio non ad agosto"]]],
  ["dubrovnik|croazia", [["Sebenico e il parco di Krka", "centro di pietra e isole vicine"], ["Lissa (Vis)", "l'isola più lontana e più autentica"], ["Perast, in Montenegro", "un borgo veneziano sull'acqua"]]],
  ["parigi|francia", [["Lione", "cucina, passaggi nascosti e due fiumi"], ["Nancy", "liberty e una piazza bellissima"], ["Lille", "mercati, birra e accento fiammingo"]]],
  ["londra|regno unito|inghilterra", [["Bristol e Bath", "arte di strada, terme romane e campagna"], ["York", "mura, vicoli e la cattedrale"], ["Norwich", "medievale e senza gruppi"]]],
  ["cotswolds", [["Shropshire", "colline e villaggi in legno e pietra"], ["Herefordshire", "case bianche e nere, meli e sidro"], ["Yorkshire Dales", "muretti a secco e pub di paese"]]],
  ["scozia|skye|edimburgo", [["Isole di Mull e Iona", "scogliere, villaggi colorati e silenzio"], ["Galloway", "foreste e cieli stellati nel sud"], ["Orcadi", "siti preistorici e vento"]]],
  ["irlanda|galway", [["Donegal", "scogliere altissime e spiagge vuote"], ["Penisola di Beara", "come il Kerry, senza i pullman"], ["Sligo", "surf, poesia e montagne piatte"]]],
  ["islanda|reykjavik", [["Fiordi occidentali", "stessa Islanda, pochissime auto. Solo d'estate"], ["Isole Faroe", "scogliere e villaggi con il tetto d'erba"], ["Lofoten fuori da luglio", "montagne sull'acqua"]]],
  ["lisbona|portogallo", [["Coimbra e i borghi dello scisto", "università antica e villaggi di pietra"], ["Évora e l'Alentejo", "città bianche, vino e orizzonti"], ["Braga e Guimarães", "il nord più giovane e più vero"]]],
  ["amsterdam|paesi bassi|olanda", [["Utrecht", "canali a due livelli e caffè sull'acqua"], ["Haarlem", "a un quarto d'ora di treno, molto più calma"], ["Gand, in Belgio", "medievale e viva"]]],
  ["vienna|austria|salisburgo", [["Graz", "tetti rossi, design e cucina stiriana"], ["Linz", "arte contemporanea e Danubio"], ["Wachau", "vigneti e abbazie in bici"]]],
  ["budapest|ungheria", [["Pécs", "mosaici, moschee e musei"], ["Eger", "terme, vino e barocco"], ["Timișoara, in Romania", "piazze e liberty"]]],
  ["bali|ubud|indonesia", [["Lombok", "risaie e spiagge, con metà del traffico"], ["Sidemen e Munduk", "stessa Bali, dove si cammina ancora tra i campi"], ["Flores", "vulcani, villaggi e il mare di Komodo"]]],
  ["phuket|krabi|thailandia|bangkok", [["Koh Yao Noi", "la stessa baia, vista da un'isola di pescatori"], ["Trang (Koh Mook, Koh Kradan)", "acqua chiara e ritmo lento"], ["Nan, nel nord", "templi e montagne senza gruppi"]]],
  ["kyoto|giappone|tokyo", [["Kanazawa", "giardini, quartiere dei samurai e artigiani"], ["Matsue e la costa di San'in", "castello originale e tramonti sul lago"], ["Shikoku", "templi, ponti di liane e valli profonde"]]],
  ["vietnam|hanoi|halong", [["Baia di Lan Ha", "stesse rocce di Halong, meno barche"], ["Ha Giang", "montagne del nord, con guida e tempo"], ["Quy Nhon", "spiagge e torri cham"]]],
  ["machu picchu|peru|cusco", [["Choquequirao", "rovine inca raggiunte solo a piedi: serve allenamento"], ["Kuélap e Chachapoyas", "una fortezza tra le nuvole nel nord"], ["Valle del Colca", "condor e villaggi andini"]]],
  ["marocco|marrakech", [["Taroudant", "mura e mercati, senza folla"], ["Meknès e Volubilis", "una città imperiale tranquilla e rovine romane"], ["Valle dell'Ourika e Alto Atlante", "villaggi berberi e passeggiate"]]],
  ["petra|giordania", [["Piccola Petra", "stessa roccia, spesso quasi vuota"], ["Dana", "riserva naturale con sentieri e villaggio di pietra"], ["Umm Qais", "rovine romane affacciate su tre paesi"]]],
  ["zanzibar|tanzania", [["Pemba", "l'isola vicina, verde e poco costruita"], ["Isola di Mafia", "mare protetto e poche strutture"], ["Lamu, in Kenya", "città swahili senza auto: prima leggi gli avvisi sulla zona"]]],
  ["new york|stati uniti", [["Filadelfia", "storia, murales e mercati a meno di due ore di treno"], ["Chicago", "architettura e lago"], ["Hudson Valley", "arte e boschi, in giornata da New York"]]],
  ["messico|tulum|cancun", [["Bacalar", "una laguna di sette blu, in calma"], ["Valladolid", "cenote e città coloniale, comoda per i siti maya"], ["Campeche", "mura colorate sul golfo"]]],
  ["norvegia|bergen|lofoten", [["Isole Vesterålen", "montagne e balene, accanto alle Lofoten"], ["Helgeland", "isole e traghetti sulla costa del nord"], ["Ålesund e il Sunnmøre", "liberty e fiordi stretti"]]],
  ["mauritius", [["Rodrigues", "l'isola sorella, laguna e vita semplice"], ["Réunion", "vulcani e sentieri, più montagna che mare"], ["Costa sud-ovest di Mauritius", "stessa isola, lato selvaggio"]]],
  ["seychelles|mahe", [["La Digue", "biciclette e graniti, meglio dormirci"], ["Rodrigues", "laguna immensa e pochi visitatori"], ["Mahé del sud", "spiagge lunghe e quasi vuote"]]],
  ["egitto|luxor", [["Oasi di Siwa", "sale, palme e deserto: verifica prima gli avvisi sulla zona"], ["Abydos e Dendera", "templi magnifici a poca strada da Luxor"], ["Nilo in dahabeya", "barca a vela con poche cabine invece della nave"]]],
  ["slovenia|bled", [["Bohinj", "il lago accanto, dentro il parco"], ["Valle dell'Isonzo", "acqua smeraldo e sentieri"], ["Ptuj", "la città più antica, con terme"]]],
  ["patagonia|argentina", [["Aysén, in Cile", "la Carretera Austral, laghi e pochissime auto"], ["Salta e Cafayate", "montagne colorate e vino d'altura"], ["Penisola Valdés", "balene e pinguini nella stagione giusta"]]],
  ["india", [["Orchha", "palazzi sul fiume, senza ressa"], ["Bundi", "un Rajasthan piccolo e azzurro"], ["Hampi", "rovine tra massi giganti"]]],
];

/** Un posto dentro l'altro: «Zanzibar o Stone Town» non è una scelta tra due mete. */
export const INSIDE: Record<string, string> = { "stone town": "zanzibar", ubud: "bali", heraklion: "creta", palermo: "sicilia", cagliari: "sardegna", rovaniemi: "lapponia", siviglia: "andalusia", granada: "andalusia", taormina: "sicilia", edimburgo: "scozia", skye: "scozia", port: "mauritius" };

/** Regioni e isole che vogliono l'articolo; le città no. */
export const ARTICLES: Record<string, string> = {
  "isole greche": "le",
  sicilia: "la", sardegna: "la", puglia: "la", toscana: "la", calabria: "la", liguria: "la", umbria: "l'", normandia: "la", bretagna: "la", provenza: "la", corsica: "la", alsazia: "l'", andalusia: "l'", catalogna: "la", galizia: "la",
  lapponia: "la", scozia: "la", inghilterra: "l'", cornovaglia: "la", cotswolds: "le", patagonia: "la", cappadocia: "la", polinesia: "la", transilvania: "la", baviera: "la", dalmazia: "la", istria: "l'", algarve: "l'", alentejo: "l'",
  baleari: "le", canarie: "le", azzorre: "le", cicladi: "le", maldive: "le", america: "l'", olanda: "l'", corea: "la", rajasthan: "il", kerala: "il", yucatan: "lo", california: "la", florida: "la", alaska: "l'", dolomiti: "le", emirati: "gli", "corea del sud": "la",
};
/** Paesi che in italiano si dicono senza articolo. */
export const NO_ARTICLE = new Set(["CU", "MT", "CY", "IL", "MC", "SM", "SG", "TW", "HT", "MU", "CW", "AW", "PR", "HK", "MO", "AD", "BB", "AI", "GD", "LC", "VC", "KN", "TT", "AG", "DJ"]);

/** Nomi inglesi delle città più richieste, per i testi da mandare a clienti stranieri; i paesi si ricavano da soli. */
export const ENGLISH: Record<string, string> = {
  londra: "London", parigi: "Paris", roma: "Rome", firenze: "Florence", venezia: "Venice", milano: "Milan", napoli: "Naples", torino: "Turin", sicilia: "Sicily", sardegna: "Sardinia", toscana: "Tuscany", puglia: "Apulia", siviglia: "Seville", barcellona: "Barcelona",
  andalusia: "Andalusia", normandia: "Normandy", lisbona: "Lisbon", atene: "Athens", creta: "Crete", praga: "Prague", salisburgo: "Salzburg", lubiana: "Ljubljana", lapponia: "Lapland", scozia: "Scotland", edimburgo: "Edinburgh", "citta del capo": "Cape Town", "l'avana": "Havana", avana: "Havana", seul: "Seoul", samarcanda: "Samarkand", copenaghen: "Copenhagen", cracovia: "Krakow",
};
