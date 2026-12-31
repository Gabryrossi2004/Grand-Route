// Il mestiere: le domande che un agente fa a un collega («dice che è caro, cosa rispondo», «valigia non arrivata, che fa?»).
// Qui si riconosce solo di cosa si parla, senza rete e senza AI; le risposte scritte da noi sono in src/data/tradeAnswers.ts.
// Nate dalle 1000 domande di Gabriele (31/12/2026). Prove: scripts/check-trade.ts. Regole: docs/ZEFIRO-MESTIERE.md.
//
// Come si scrive una regola: gruppi uniti da « & » (servono tutti), parole alternative separate da «|», dopo « ! » quelle che la escludono.
// Una parola vale anche come inizio («bimb» trova «bimbi»); con «=» in fondo vale solo intera. La prima regola che va bene vince.
const RULES = {
  // ——— leggere una richiesta: cosa c'è, cosa manca ———
  meta_economica: ["dove|meta|mete & totali|spendere poco|budget basso|pochi soldi|economic|punizione ! dormire|mangiare|hotel", "spendendo poco|spendere il meno|a poco prezzo|con poco & dove|meta|mete ! mangiare|dormire|hotel"],
  da_solo: ["cliente sol[ao]=|viaggia sol[ao]=|viaggiatrice sola|da sol[ao]= & sicurezza|zone|social|consigli|esperienz", "cliente|ragazz[ao]|signor[ae] & sol[ao]= & sicur|consigli|incontrare ! solo un", "viaggia da sol[ao]|viaggiare da sol[ao]|parte da sol[ao]|partire da sol[ao] & "],
  pioggia: ["piov|maltempo|brutto tempo|diluvi|previsto pioggia & domani|oggi|piano b|sul posto|alternativ|cosa facc ! chi=", "se piove|quando piove|piove & dove li|cosa|che=|altern|come"],
  dove_mando: ["dove li mando|dove lo mando|dove la mando|dove mando|dove li porto|che meta|quale meta|dove andare & ", "dove & fa caldo|c e il sole|fare mare|fa fresco|c e la neve ! compr|si trova|metto", "meta=|destinazione & natale|capodanno|pasqua|ferragosto ! economic|poco"],
  ritmo: ["vuole vedere tutto|vogliono vedere tutto|ritmo umano & "],
  richiesta: [
    "budget & \\d+ giorni|\\d+ notti|una settimana|due settimane & proposta|bozza|idea",
    "bozza & giorni|notti|settiman|coppia|famiglia|persone ! viaggi in bozza|mail|email",
    "proposta|preventivo|quote= & \\d+ persone|\\d+ notti|\\d+ giorni & partenza|partenze|da= ! come|versioni|messaggio|scaduto|non risponde",
    "coppia|famiglia|\\d+ persone|siamo in \\d+ & si boutique|mare bello",
    "cliente vuole|vogliono|vuole & pero|ma= & relax|spendere|presto ! si stanca|non voli lunghi",
    "vorrei andare|vorremmo andare|vogliamo andare & siamo in|spendere|budget",
    "need|serve & quote= & family|friendly|asap|couple",
    "trascriv|senso vocale|vocale cliente|vocale del cliente",
  ],
  idee: ["\\d idee|due idee|tre idee|qualche idea & secondi|vuole|per= ! si annoia|giorno libero|post|reel|newsletter|storie", "(?:\\d|due|tre|qualche|alcune) idee & viaggio|itinerari ! weekend|week end|gruppo|figli"],
  come_ieri: ["come ieri|dell altra volta|stesso viaggio|come l altra volta|come la volta scorsa|come quello di prima|come l ultimo & ma=|per=|piu=|con="],
  // ——— emergenze: prima di tutto il resto ———
  volo_cancellato: ["volo|aereo & cancellat|annullat|soppress ! preventivo"],
  documento_perso: ["passaporto|carta d identita|document & perso|persa|persi|smarrit|rubat", "smarriment|smarrit|perso|perdut|rubat & passaporto|carta d identita|document & chi=|cosa|come|dove|aiut|fare"],
  furto: ["rubat|scippat|borseggiat|derubat|furto|scippo & "],
  bagaglio_smarrito: ["valigi|bagagl & non e arrivat|non arrivat|non sono arrivat|persa=|perso=|perse=|smarrit|dispers|disperat|non trovano"],
  coincidenza_persa: ["perso|persa|perdono|hanno perso & coincidenza|volo=|aereo|treno|nave"],
  sciopero: ["scioper"],
  clima_rischio: ["uragan|monson|tifon|ciclon & assicurazion|piano|stagione ! si sta bene|allerta"],
  allerta_meteo: ["allerta|uragan|tifon|alluvion|ciclone|maltempo forte"],
  rientro_urgente: ["rientr|torna & subito|urgent|emergenza|anticipat|lutto & ", "devono|deve & rientrare|tornare & prima|subito|urgen ! partir|partenza"],
  malato_prima: ["sta male|e malat|si e ammalat|ammalat|febbre|infortun|ricoverat|si e rotto & ", "varicella|febbre|influenza|ricoverat|si e ammalat|si e fatt[oa] male|si e rott[oa]|infortunat|operat & partono|partire|partenza|parte="],
  hotel_diverso: ["hotel|camera|struttura|albergo & diverso da|diversa da|non e come|sporc|vuole cambiare|vogliono cambiare|pessim"],
  // ——— accessibilità ed esigenze: prima di «famiglia», «hotel» e «volo» ———
  allergia_cartello: ["allerg|celiac & frase|cartell|bigliett|tradott|traduc"],
  allergia_grave: ["allergia grave|allergie gravi|gravemente allergic|anafilas|adrenalina autoiniett"],
  sedia_rotelle: ["sedia a rotelle|carrozzina|disabil & "],
  mobilita: ["mobilita ridotta|cammina poco|fa fatica a camminare|difficolta a camminare|non cammina bene|stampell & "],
  hotel_accessibile: ["ascensore|doccia facile|doccia a filo|doccia accessibile|senza gradini & "],
  ipovedente: ["ipovedent|non vedent|cieco|cieca= & "],
  autismo: ["autistic|autismo|neurodiverg|adhd & "],
  gravidanza: ["gravidanz|incinta|babymoon|coppia in attesa|dolce attesa|in dolce attesa & "],
  dieta: ["vegan|vegetarian & mang|organizz|come|cosa|trov|ristorant|bene"],
  celiaco: ["celiac|senza glutine|intolleran|allergi & gestisc|ristorant|hotel|mangi|come"],
  religione: ["osservante|halal|kosher|preghiera|musulman|ebre[oi] & "],
  volo_paura: ["paura di volare|paura dell aereo|paura del volo|ansios\\w* per= volo|ansia da volo|terrore dell aereo & ", "ansios|paura|ansia|terrorizzat & volo|volare|aereo"],
  ansioso: ["ansios|molto ansia|in ansia & prevedibil|cliente|tranquill|rassicur"],
  anziano: ["cliente|signor|clienti & [7-9]\\d anni|anziano fragile|molto anzian"],
  // ——— documenti e salute ———
  transito: ["scalo|transito & visto|esta=|autorizzazion"],
  minori: ["minor[ei]=|minorenn|figli|bambin|bimb|ragazz|nipot & solo genitore|un genitore|senza genitori|coi nonni|con gli zii|con i nonni|delega|consenso|autorizzazione", "sedicenn|quindicenn|diciassettenn|quattordicenn|minorenn & document|autorizz"],
  nome_biglietto: ["nome|cognome & bigliett|prenotazione|volo & diverso|sbagliat|scritto male|scritt[oa] mal|errore|errato|non corrisponde"],
  passaporto: ["passaporto & scade|scadenza|validita|valido & partenza|partono|viaggio|rischi|basta|mesi ! chi=|elenco|clienti"],
  visto: ["visto=|visti=|evisa|e visa|eta= & online|consolato|serve|tempi|quanto ci vuole|come si fa ! visto che|ho visto|hai visto|ha visto|hanno visto|abbiamo visto|visto lo|visto la|visto un|bambin", "visto=|evisa & ci vuole|occorre|si chiede|chiedere|richied|obbligatorio|per= (?:il|la|l|lo|gli)= ! visto che|ho visto|hai visto|ha visto|hanno visto|abbiamo visto|visto lo|visto la|visto un|scalo"],
  documenti_paese: ["documenti|documento & servono|serve|per entrare|a italian|cosa ci vuole ! chiedi|chiedere|visto=|spesa|pratica|privacy", "serve|servono|basta & per entrare|per andare|per viaggiare & carta d identita|passaporto|documenti ! minor|bambin|figli|scad"],
  vaccini: ["vaccin|profilassi|malaria|febbre gialla & "],
  assicurazione: ["assicurazion|polizza & copr|serve|quale|cosa|conviene|consiglio ! annull"],
  patente: ["patente & internazional|italiana|basta|serve|guid|noleggi"],
  dogana: ["dogana|portare cibo|portare regali|portare medicin|riportare & ", "cibo regali|cibo e regali & portare|limiti"],
  // ——— bagagli ———
  valigia_bimbo: ["valigi & bambin|bimb|neonat|figli piccoli"],
  valigia_strati: ["valigia|vestiti|abbigliamento & strati|meteo incerto|tempo incerto|variabile"],
  solo_mano: ["solo bagaglio a mano|solo il bagaglio a mano|solo trolley|solo zaino|solo bagaglio piccolo & ", "solo con lo zaino|solo con il trolley|senza valigia in stiva|senza imbarcare & "],
  lista_valigia: ["lista|elenco|checklist|cosa mett & valigi"],
  vestirsi: ["vestir|vest[eo]=|veston|mettersi|indossa|vestit|abbigliament|coprirsi|spalle coperte & templ|sacr|moschee|moschea|chies|offend|rispett"],
  scarpe: ["scarpe|scarponi & "],
  kit: ["kit & emergenz|pronto soccorso|viaggio|medicin"],
  prese: ["prese elettric|adattator|presa elettrica|spina|voltaggio & "],
  fragili: ["ceramic|fragil|porcellan|vetro|bottigli & casa|porta|inter|sped|valigi|imball"],
  // ——— voli e trasporti ———
  sigle_volo: ["pnr|eticket|e ticket|stopover|codeshare|code share|no show|overbooking & parole semplici|spieg|cosa|vuol dire|significa|differenz|per="],
  tariffa_bagaglio: ["tariffa light|tariffa base|tariffa basic|tariffa economy light & ", "bagagl & gate|tariffa|incluso nel|include"],
  scelta_volo: ["scalo|volo diretto|diretto & diretto|economico|meglio|conviene ! giorni scalo"],
  scalo_breve: ["scalo|coincidenza|transito & \\d+ min|un ora|breve|corto|strett|ce la fanno|basta"],
  treno_volo: ["treno o volo|treno o aereo|volo o treno|aereo o treno|meglio il treno|treno oppure & "],
  open_jaw: ["open jaw & ", "entrata|arrivo & uscita|ripartenza & altra|un altra|conviene|complic|divers", "arrivare|arrivo|atterrare & ripartire|tornare|rientrare & da= & conviene|meglio|ha senso|si puo"],
  aeroporto_altro: ["volo|voli|volare|aeroport & alternativ|altro aeroporto|aeroporti vicini|altri aeroporti|vicino da cui"],
  arrivo_notte: ["arrivano tardi|arrivo tardi|arrivano di notte|arrivo di notte|atterrano tardi|atterrano di notte|notte fonda & ", "atterran|arrivan|arriv[oi]= & a mezzanotte|all una di notte|di notte|a notte|tarda sera|dopo le 2[1-4]|alle 2[2-4]"],
  auto_serve: ["auto|macchina & serve|si gira|senza|noleggi|conviene ! patente|autobus"],
  // ——— hotel ———
  sigle_hotel: ["hb=|bb=|ro=|fb=|all inclusive|mezza pensione|solo camera & differenz|spieg|sigl|vuol dire|significa"],
  trattamento: ["bb=|mezza pensione|pensione completa|all inclusive & conviene|meglio|scelgo|consigli"],
  colazione: ["colazione & inclusa|conviene|bar=|meglio|compresa"],
  early_checkin: ["early check|check in anticipat|camera subito|camera presto & ", "arrivano alle [1-9]|arrivano presto|arrivano all alba & camera|check|hotel", "camera & appena arriv|subito all arrivo|al mattino presto"],
  hotel_lavoro: ["trasferta|viaggio di lavoro|business & hotel|wifi|scrivania|check|camera|albergo"],
  resort_boutique: ["resort & boutique|piccolo hotel|hotel piccolo"],
  hotel_romantico: ["hotel|albergo|struttura & romantic ! miglior|\\d+ hotel|top="],
  recensioni_hotel: ["hotel|struttura|albergo & recensioni & miste|segnali|negativ|leggere|fid|guard|affidabil|vere=|finte|capisc ! rispond|rispost|chied"],
  hotel_stelle: ["stelle & sulla carta|vero=|vere=|veri=|capisco|davvero|finte"],
  camera_giusta: ["camera family|camera famil|due camere|camere comunicanti|camere separate|tripla|quadrupla & "],
  // ——— preventivi e soldi ———
  due_versioni: ["2 versioni|due versioni|due proposte|2 proposte|due opzioni & preventivo|essenziale|comfort|differenz"],
  preventivo_inglese: ["preventivo & in inglese|cliente straniero"],
  preventivo_scaduto: ["preventivo|prezzo|quotazione & scadut|e cambiato|cambiato prezzo|aumentat|salito"],
  cliente_sparito: ["cliente|clienti|preventivo & non (?:mi |ci )?rispond\\w*(?: piu)?|non (?:mi |ci )?ha(?:nno)? (?:piu )?risposto|silenzio|sparit|nessuna risposta|non si fa sentire|follow up non ! chi=", "non (?:mi )?rispond & preventivo"],
  messaggio_preventivo: ["messaggio|whatsapp|due righe|testo|mail & preventivo & mand|invi|accompagn ! chi=|a [a-z]+@"],
  costruire_preventivo: ["preventivo & imposto|imposta=|impostare|strutturo|costruisc|cosa ci metto|quali voci|senza sparare"],
  dati_minimi: ["dati & preventivo|cliente|raccogliere|privacy & che dati|quali dati|chied|troppo|servono ! modifica|cambia"],
  online_meno: ["online|su internet|su booking|sul sito|in rete & costa meno|a meno|meno caro|piu basso|trovato|risparmi", "online|su internet|in rete|booking|expedia & in meno|meno= ! senza folla|affollat"],
  sconto_sempre: ["sconto & ogni volta|sempre|continua|imposto limite|mettere un limite"],
  sconto: ["sconto|sconti= & chied|vuol|offr|invece|cosa ! rotta|zefiro", "sconto= & insist|pretend|avere|chiede=|vuole ! \\d+ clienti|rotta"],
  tagliare_costi: ["scendere di|scendere a|tagliare|dove taglio|risparmiare|rientrare nel budget|abbassare & euro|costi|budget|viaggio|prezzo", "fuori budget|sopra il budget|oltre il budget & "],
  costi_extra: ["costi extra|costi nascosti|spese extra|extra da avvisare|tasse mance|tassa di soggiorno|spese non incluse & "],
  margine: ["ricarico|ricaricare|margine|markup|mark up|fee= & quanto|come|senza|giusto|che="],
  acconto_saldo: ["acconto & saldo & imposto|come=|spavent|quanto chied|percentual ! chi=", "acconto|caparra & quanto|come=|chied|percentual|giusto ! chi=|paga(?:to|re)=|pratic|viaggi"],
  al_giorno: ["al giorno|giornaliero|a testa al giorno & mangiare|girare|mettere da parte|spese|calcol|budget ! preventivo|coppia"],
  caro: ["e caro|troppo caro|costa troppo|costa tanto|prezzo alto & "],
  // ——— vendita e fiducia ———
  ci_penso: ["ci (?:devo|deve|devono|vuole|vogliono|voglio) pensar|ci (?:ripens|riflett)|ci devo pensare|ci pensa|ci penso|deve pensarci|ne parla con|ci dobbiamo pensare & "],
  perche_agenzia: ["perche prenotare|perche dovrebb|perche dovrei|a cosa serve l agenzia|perche venire in agenzia|argomenti concreti & "],
  fiducia: ["truff|diffident|non si fida|fregatur & fiducia|teme|cliente|pagare|online ! turist|comuni|da dire"],
  non_adatto: ["non voglio spingere|non e adatt|non fa per loro|non fa per lui|sconsigli & come|dico|rapporto|spinger"],
  gia_stato: ["gia fatto|gia stat|ci e gia|gia vist & volte|diverso|nuovo|proporre"],
  ultimo_minuto: ["partenza|partono|partire & tra \\d+ giorni|fra \\d+ giorni|last minute|ultimo minuto|settimana prossima & disponib|prezz|dico|trov|possibile"],
  coppia_divisa: ["uno vuole|una vuole|lei vuole & altro no|altra no|altro vuole|lui no|non d accordo|decidere", "lui= & lei= & non si decid|non riescono a decid|litigan|non sono d accordo"],
  gruppo_bloccato: ["blocca tutto|non si decid|non decide|indecis|sblocc ! tra=|fra="],
  // ——— messaggi al cliente ———
  trad_transfer_es: ["in spagnolo|in inglese|in francese & fornitore|transfer|autista|corrispondente & cambio|orario|spost ! traduci"],
  recensione_inglese: ["recensione & in inglese & rispond|rispost"],
  recensione_rispondi: ["recensione & rispond|rispost|replica & negativ|google|professional|cattiva"],
  recensione_chiedi: ["recensione & chied|chiedi|invit|lasciare"],
  testimonianza: ["recensione|testimonianza|feedback & post=|storia|trasform|pubblicare"],
  non_disponibile: ["non disponibil|non c e piu posto|e pieno|al completo|sold out & messaggio|dire|alternativ|cliente|scriv"],
  chiedi_documenti: ["chied & documenti & messaggio|mail=|pratica|cliente|sicuro|semplice|modo"],
  pre_partenza: ["pre partenza|prepartenza|prima della partenza|briefing & messaggio|cose importanti|cosa scriv|testo|senza panico", "ricordo|ricordare|dico|dire & giorno prima|prima di partire|prima della partenza & client"],
  arrabbiato: ["furios|arrabbiat|infuriat|inviperit|incazzat|minaccia & "],
  spiega_pacchetti: ["non capisc & differenz|pacchett|propost"],
  auguri_partenza: ["auguri|buon viaggio & partenza|whatsapp|messaggio|brevi ! chi=|compleann|oggi|natale"],
  // ——— modifiche e pratiche ———
  condizioni: ["condizioni|penali|penale & annullament|parole semplici|cliente|cancellazion|recesso & spieg|semplic|parole|cliente"],
  prenota_prima: ["prenotato prima|prenotare prima|salta fila|saltafila|restano fuori|rimangono fuori|va prenotato & ", "bigliett|musei|museo|attrazioni|ingressi & in anticipo|vanno presi|presi prima|prenotat|prenotare ! volo|aereo|treno|nave", "bisogna|serve|va=|vanno|conviene & prenotare in anticipo|prenotare prima|prenotato prima|prenotati prima ! volo|treno|aereo"],
  cambio_date: ["cambiano date|cambiano le date|cambia date|cambiare date|cambiare le date|cambio date|spostano|spostare le date|spostare il viaggio & ", "posticipare|anticipare|rimandare|spostare & partenza|viaggio|date=|vacanza & cosa|come|control|penal|cliente|clienti"],
  annullano: ["annullano|annulla il viaggio|vuole annullare|vogliono annullare|disdic|disdett|rinuncia & "],
  reclamo_fornitore: ["fornitor|hotel|dmc=|corrispondente & reclamo|sbagliat|disservizio|lamentar"],
  voucher: ["voucher & controll|coincid|verific|cosa deve|scritto"],
  checklist_pratica: ["checklist|lista|passi & pratica|conferma & partenza|dimentic"],
  scadenze_metodo: ["scadenze & organizz|gestisc|gestire|metodo|sistema=|impazzire"],
  documenti_spesa: ["documenti|ricevut|giustificativ & spesa|rimborso|detrazion|commercialista ! bagagl"],
  archiviare: ["archivi & pratica|ritrov ! descrizioni"],
  priorita: ["\\d+ pratiche|troppe pratiche|sommers|urgenze & ordin|priorita|da dove|organizz|comincio|urgenz"],
  // ——— marketing dell'agenzia ———
  post: ["idea post|idee post|post su|post per|un post|post instagram|post facebook & "],
  reel: ["reel|tiktok|video breve & "],
  newsletter: ["newsletter|mail ai clienti|dem= & "],
  storie: ["storie instagram|storia instagram|sondaggio & "],
  calendario_contenuti: ["piano contenuti|calendario editoriale|piano editoriale|calendario contenuti & "],
  pagina_sito: ["testo pagina|testo per il sito|pagina del sito|testo sito|sito agenzia & "],
  evento: ["serata in agenzia|evento in agenzia|serata a tema|evento & agenzia|clienti|imposto|organizz"],
  differenziarsi: ["fanno tutti|come tutti|uguale agli altri|distingu|differenziar|concorrenza & "],
  // ——— lingue e testi ———
  traduci_mail: ["traduci|tradurre|traduzione|traducimi & mail|messaggio|richiesta|testo|hotel ! viaggio|itinerario"],
  frasi_locali: ["frasi|frase|parole & lingua locale|essenziali|utili|saluti|grazie", "frasi|frase|parole|parola & (?:in )?\\w+ese=|in [a-z]+o= & utile|utili|semplic|clienti ! traduc|messaggio|preventivo|riscriv|inglese per= un", "come si dice & grazie|buongiorno|ciao|per favore|scusi|in [a-z]+ese=|in arabo|in greco|in turco|in tedesco|in spagnolo ! traduc"],
  menu: ["menu|piatti & non capisc|tipic|spieg|consigliare"],
  pronuncia: ["pronunci|si legge & "],
  riscrivi: ["riscriv|sistema il testo|migliora il testo|rendi piu bello & itinerario|testo|descrizion|programma"],
  // ——— occasioni ———
  proposta_matrimonio: ["chiedere la mano|proposta di matrimonio|chiederle di sposar|dichiarar|anello & "],
  rinnovo_voti: ["rinnov & voti|promesse"],
  luna_miele: ["luna di miele|viaggio di nozze|sposi & budget|romantic|sdolcinat|idee|consigli|proporre"],
  anniversario: ["anniversario & sorpresa|proporre|idea|speciale|festegg"],
  compleanno_tondo: ["[3-8]0 anni & amici|memorabil|festegg|esperienza"],
  laurea: ["laurea|laureat|maturita|diploma & "],
  san_valentino: ["san valentino & "],
  madre_figlia: ["tempo insieme|chiacchier & madre|mamma|figlia"],
  viaggio_importante: ["coppia anziana|viaggio importante & senza stress|farlo bene|bene"],
  // ——— famiglie e gruppi ———
  sera: ["sera|serata|dopo cena|oltre cena & cosa fare|fare|cosa si fa|si fa|andare|oltre cena ! agenzia|evitare"],
  crociera: ["crociera & cabina|scegli|guardo|quale|itinerario|consigli|prima ! di=\\s"],
  natura_sicura: ["escursion|trekking|cammino & natura|montagna|parco & sicur|adatt|facil"],
  escursioni_bimbi: ["escursion|gite|gita|visite & bambin|bimb|figli"],
  adolescenti: ["adolescent|teenager|1[3-7] anni|1[2-7] e 1[3-8]|ragazzi & annoi|aggan|mett|fare|figli"],
  bimbi: ["famiglia|genitori & bambin|bimb|neonat|figli & ritmo|hotel|giust|piccol|anni"],
  nonni: ["nonn & nipot|insieme|corse"],
  amici_litigi: ["amici|gruppo|comitiva & litig|dividere|soldi|d accordo"],
  azienda: ["team|aziendal|incentive|dipendenti & lavoro|ritiro|cosa bella|persone|building", "incentive|team building|viaggio aziendale|convention|dipendenti & persone|dipendenti|come|dove|cosa|consigli|organizz"],
  amiche: ["amiche & relax|shopping|tour serrato|programma"],
  famiglia_grande: ["persone|famiglia & eta diverse|allargata|numerosa|imposto camere"],
  gusti_diversi: ["lui= & lei= ! lei deve|lei ha|chi=", "gusti diversi|compromesso & "],
  // ——— viaggiare bene ———
  zone_sera: ["zone da evitare|quartieri da evitare|zone sicure|zone pericolose & ", "zone|quartieri|vie=|strade & evit|pericolos|sicur ! hotel|dormire"],
  truffe: ["truff|raggir|fregatur & turist|comuni|avvis|attent|evit|dire"],
  acqua: ["acqua|cibo di strada|street food & precauzion|sicur|si puo bere|potabile|rubinetto|cibo di strada"],
  natura_rispetto: ["natura|escursion|parco|riserva & regole|rovinar|rispett"],
  animali: ["animali|elefant|delfin|tigri & evitare|ok=|etic|maltratt|interazion"],
  volontariato: ["volontariat & "],
  comunita: ["gente locale|persone del posto|comunita local|artigiani & soldi|spendere|imposto|sosten"],
  folla: ["pienissim|affollat|meno gente|overtourism|troppa gente|troppi turisti & orari|alternativ|viverla|evit|come", "folla|code=|ressa & evit|salt|orari|meno gente"],
  sostenibile: ["sostenibil|greenwashing|a basso impatto|ecologic & "],
  // ——— escursioni ed esperienze ———
  porto: ["escursione nave|escursione della nave|fai da te|poche ore & scalo|porto|nave|crociera", "sbarc|crociera|nave= & \\d+ ore & tour|escursion|soli|autonomia|fai da te"],
  tour_gruppo: ["tour di gruppo|gruppo piccolo|gruppo grande & piccol|grand|differenz|meglio"],
  tour_privato: ["tour privato|visita privata & costa|condiviso|consiglio|vale|quando"],
  guida_privata: ["guida privata|guida turistica & ha senso|merita|vale|spesa|conviene|serve"],
  food_tour: ["food tour|tour gastronomic|tour del cibo & "],
  avventura: ["adrenalin|avventur|rafting|parapendio|bungee|zip ?line & sicur|per=|adatt|attivit"],
  esperienza_vera: ["esperienz & local|vera=|autentic|show"],
  mercati: ["mercati|mercato & valgono|assaggi|quali|merita ! giro|tour|solo"],
  cena_speciale: ["cena speciale|cena romantica|cena per l anniversario|cena importante & "],
  museo: ["museo & solo uno|un solo|solo un|quale scelgo|quale"],
  giornata_lenta: ["giornata lenta|giorno lento|giornata tranquilla|caffe parchi & "],
  // ——— itinerari ———
  giorno_libero: ["giorno libero|giornata libera|mezza giornata libera & "],
  aggiungi_tappa: ["ci sta|ci stanno|aggiung|inseri|infil & in mezzo|tappa|maratona|troppo"],
  togli_tappe: ["troppo pien|troppo caric|troppe tappe|troppa roba|cosa tolgo|cosa taglio|alleggeri|sfolt & "],
  ordine_tappe: ["ordine logico|riordin|zig zag|ordine giusto|ordine delle tappe & "],
  regge: ["regge=|fattibil|sta in piedi|e realistic|ce la fanno a fare & "],
  prima_volta: ["prima volta|mai stat & cosa|evit|consigli|manc|imperdibil"],
  tema: ["giro|itinerario|viaggio|tour & solo|tema|dedicat & trekking|vino|mercat|arte|cibo|cucina|foto|musica|natura|artigian|storia|terme|surf|yoga|generica"],
  // ——— mete ———
  paura_meta: ["paura|preoccupat|spaventat & cosa (?:gli|le) (?:dico|rispondo)|come (?:lo|la|li) (?:tranquillizzo|rassicuro)|cosa dico|minimizz|rassicur|sicur ! volo|volare|aereo"],
  moda: ["tutti chiedono|tutti vogliono|di moda|solo moda|sopravvalutat & "],
  senza_folla: ["senza folla|meno turistic|piu tranquill|meno affollat|meno conosciut|fuori rotta & alternativ|simil|vogliono|cerco|posti"],
  lusso_discreto: ["budget alto|lusso|fascia alta|alto livello & ostentaz|discret|sobri|coccol|pacchian"],
  weekend: ["weekend|week end|fine settimana|ponte del & lungo|breve|ore di viaggio|da=|meta|idee ! chi="],
  viaggio_vita: ["viaggio della vita|settimane & ha senso|vita|vale|come distribu"],
  zona_hotel: ["dove=|che zona|quale zona|zona migliore|quartiere & dormire|alloggiare|alloggio=|hotel|li metto|lo metto|la metto|soggiornare ! sera", "dormire|alloggiare|soggiornare|pernottare & meglio|conviene ! giorni di|barca|treno"],
  barca: ["barca|catamaran|gommone|yacht & controll|sicurezz|costi|giornata", "barca|catamarano|gommone & privat|condivis|noleggi"],
  valuta: ["cambiare soldi|cambiare i soldi|cambio soldi|contanti|bancomat|carta ok|carte accettate|valuta & ! prima", "dollari|pesos|sterline|contanti|euro= & o= & meglio|conviene ! budget|sconto|scalo|volo|\\d+ euro"],
  stagione: ["si sta bene|rischio pioggia|rischi\\w* pioggia|rischio monson|e il periodo giusto|stagione giusta|e caldo|fa caldo|fa freddo & ", "fa troppo caldo|troppo caldo|piove tanto|piove molto|troppo freddo|c e il monsone|che tempo fa & "],
  confronto_mete: ["pro contro|pro e contro|pregi e difetti|meglio & [a-z]+ o [a-z]+", "indecis & tra=|fra= & e= ! grupp"],
} satisfies Record<string, string[]>;

export type TradeId = keyof typeof RULES | "glossario";
export const TRADE_IDS = [...Object.keys(RULES), "glossario"] as TradeId[];

type Rule = { need: RegExp[]; not: RegExp | null };
const words = (group: string) => new RegExp(`\\b(?:${group.trim().split("|").map((w) => w.trim()).map((w) => (w.endsWith("=") ? `${w.slice(0, -1)}\\b` : w)).filter(Boolean).join("|")})`);
const compile = (list: string[]) =>
  list.map((text): Rule => {
    const [yes, no] = text.split(/\s!\s/);
    return { need: yes.split(/\s&(?:\s|$)/).filter((g) => g.trim()).map(words), not: no ? words(no) : null };
  });
const fits = (r: Rule, said: string) => r.need.every((g) => g.test(said)) && !r.not?.test(said);
const COMPILED = (Object.entries(RULES) as [TradeId, string[]][]).map(([id, list]) => ({ id, rules: compile(list) }));

// «cosa vuol dire allotment», «che significa release»: il glossario (src/data/tradeAnswers.ts)
const MEANING = /\b(?:cosa vuol dire|che vuol dire|cosa significa|che significa|cos e|cosa e|che cos e|significato di|cosa si intende per|sigla)\b/;
export const GLOSSARY_WORDS =
  /\b(?:pax|allotment|release|open jaw|stopover|layover|pnr|e ?ticket|voucher|dmc|tour operator|fit|bb|hb|fb|ro|ai|all inclusive|mezza pensione|pensione completa|early check ?in|late check ?out|e visa|day use|no show|overbooking|overtourism|codeshare|code share|charter|net rate|tariffa netta|markup|mark up|rooming list|supplemento singola|dbl|sgl|trp|twn|dus|gds|bsp|iata|low cost|opzione|repeater|incentive|fam trip|incoming|outgoing|self drive|fly (?:and|e) drive|jolly|quota gestione pratica|ztl|eta|esta|evisa)\b/;

/** «come faccio a cambiare la valuta di un viaggio»: è il sito, non il mestiere. */
const THE_SITE = /^(?:come (?:si|faccio|posso|si fa|si puo)|dove (?:si|posso|trovo|metto|vedo)) (?:a |ad )?(?:pubblic|cambi|cre[ao]|import|esport|aggiung|invit|modific|elimin|cancell|scaric|stamp|colleg|carico|carica|imposta|salv|dupl|archivia(?:re|no) |il logo|la firma|i colori)/;
/** «preventivo Norvegia»: se poi non è un posto, la barra cerca il nome come sempre. */
const BARE_QUOTE = /^preventivo (?:per )?(?:(?:il|la|lo|l|gli|le|i) )?[a-z]+(?: [a-z]+)?$/;

/** «i 5 migliori ristoranti», «quanto costa…»: serve cercare davvero, non un consiglio. */
const LOOK_IT_UP = /\b(?:(?<!periodo )miglior[ei](?! (?:periodo|mese|momento|stagione))|top \d+|best|quanto costa(?:no)?)\b/;
/** Cose che cambiano ogni giorno: orari, prezzi e meteo si cercano. */
const LIVE = /\b(?:orari[oi]|a che ora|apre|chiude|aperto|chiuso|adesso|in questo momento|ultime notizie|previsioni|dove (?:si )?mangia(?:re|no|mo)?|ristorant[ei] (?:a|in|di) |tasso|telefono|indirizzo|sito ufficiale)\b/;

/** I dati dell'agenzia («quali fornitori non hanno risposto», «voucher del viaggio di Rossi») li cerca il sito. */
const OURS = /^(?:nuov[oa] (?!cliente cosa)|nota |elenco |quali (?:fornitori|clienti|viaggi|preventivi|pratiche) |chi (?:ha|parte|torna|non) |viaggi |clienti che |quant[ie] (?:clienti|viaggi|preventivi) |margine medio|compagnie )|\b(?:su|del|nel|al|sul|per il) viaggio di [a-z]+$|\bquest anno$/;
const MONTH = /\b(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|natale|pasqua|inverno|estate|primavera|autunno)\b/;

/** Di cosa parla la domanda, se è una di quelle del mestiere. «said»: già passata da spoken() e norm(). */
export function tradeAsk(said: string): TradeId | null {
  const n = said.split(" ").length;
  if (MEANING.test(said) && GLOSSARY_WORDS.test(said)) return "glossario";
  // una o due parole sono un nome da cercare o una pagina, mai una domanda
  if (BARE_QUOTE.test(said) && !/\b(?:rapid[oi]|veloce|nuovo|inviat|accettat|scadut|word|excel|pdf|in inglese)/.test(said)) return "richiesta";
  if (n < 3 || THE_SITE.test(said) || OURS.test(said) || LOOK_IT_UP.test(said) || (/^che tempo fa/.test(said) && !MONTH.test(said))) return null;
  for (const { id, rules } of COMPILED) if (rules.some((r) => fits(r, said))) return id;
  return null;
}

// ——— Parole più larghe: valgono solo se il sito non ha capito altro (mai al posto di un comando o dei dati dell'agenzia) ———
// L'ordine conta: prima i casi precisi (documenti, salute, imprevisti), poi vendita, poi mete.
const LOOSE: [TradeId, string[]][] = [
  ["documento_perso", ["non trova|non trovo|non trovano & passaport|carta d identita|document", "perso|smarri|rubat|perdut|sparit & passaport|carta d identita|carta di identita|document"]],
  ["furto", ["rubat|scipp|derubat|borsegg|furto|rapina ! assicur"]],
  ["bagaglio_smarrito", ["valigi|bagagl & rimast", "valigi|bagagli & perso|perse|smarri|non arriv|non trova|danneggiat|rott|sparit|ritardo"]],
  ["coincidenza_persa", ["non (?:e|sono) salit|non (?:ha|hanno) fatto in tempo|non ce l hanno fatta & volo|aereo|coincidenza", "perso|perdono|perde|persa & coincidenza|collegamento|secondo volo|il volo|secondo=|aereo"]],
  ["volo_cancellato", ["cancellat|annullat|soppress & client|bloccat|rest & bloccat|aeroport|a terra", "volo|aereo|compagnia|voli & cancellat|annullat|soppress|in ritardo|ritardo di"]],
  ["sciopero", ["scioper"]],
  ["allerta_meteo", ["uragan|tifon|alluvion|terremot|eruzion|incendi|allerta|maltempo|ciclon|vulcan & part|clienti|viaggi|cosa|come|mete|sul posto|rischi"]],
  ["rientro_urgente", ["devono|deve|vogliono|vuole & rientrare prima|tornare prima|rientrare subito|tornare subito|rientrare in italia", "rientr|tornare|torna= & urgen|emergenza|subito|lutto|anticipat|prima del previsto"]],
  ["malato_prima", ["malat|febbre|ricover|operat|frattur|rotto|varicella|influenza|covid|infortun & partir|partenz|partono|parte=|prima del viaggio|rinunc"]],
  ["allergia_cartello", ["allerg & cartell|tradu|bigliett|scritto in|in lingua"]],
  ["allergia_grave", ["allerg|shock anafil|epipen|adrenalina"]],
  ["celiaco", ["celiac|glutine"]],
  ["dieta", ["vegan|vegetarian|lattosio|diabetic|dieta"]],
  ["religione", ["kosher|halal|musulman|ebre[oi]|ebraic|osservant|ramadan|preghiera"]],
  ["sedia_rotelle", ["sedia a rotelle|carrozzin|disabil|accessibil|barriere architettoniche"]],
  ["ipovedente", ["ipoveden|non veden|cieco|cieca|sord[oai]="]],
  ["autismo", ["autis|asperger|adhd|iperattiv"]],
  ["gravidanza", ["(?:quint|sest|settim|ottav|quart|terz)o mese|mese di gravid & ", "incinta|gravidanz|dolce attesa|mese di gravidanza"]],
  ["mobilita", ["stampell|bastone|cammina poco|fatica a camminare|fa fatica|problemi al ginocchio|protesi|anca=|poche scale|non puo camminare|difficolta motori"]],
  ["volo_paura", ["paura|terror|ansia|panico & volo|volare|aereo"]],
  ["minori", ["sedicenn|diciassettenn|quindicenn|quattordicenn|minor & document|autorizz|serv", "minor[ei]=|minorenn|figli|bambin|bimb|ragazzin|nipot|neonat & document|autorizz|delega|passaport|carta d identita|consenso|affido|separat"]],
  ["porto", ["nave|crociera|sbarc|scalo a & escursion|\\d+ ore|poche ore|cosa fare|vedere"]],
  ["transito", ["scalo|transito & visto|esta=|eta=|passaport|uscire dall aeroporto"]],
  ["passaporto", ["passaport & scad|validit|valido|mesi|rinnov|vecchio"]],
  ["visto", ["visto|visti=|esta=|eta=|evisa & per=|serve|ci vuole|occorre|obblig|costa|tempi|online|chied|fare|si fa|aeroporto|turistic ! ho visto|ha visto|hanno visto|abbiamo visto|visto che"]],
  ["vaccini", ["vaccin|profilassi|malaria|antimalaric|febbre gialla|dengue"]],
  ["documenti_paese", ["document|carta d identita|passaporto & entrare|andare|ingresso|viaggiare|basta|serv|partire"]],
  ["assicurazione", ["assicur|polizz|copertura & "]],
  ["patente", ["patente|guidare & internazional|italian|estero|serve|vale|sinistra"]],
  ["dogana", ["dogana|sigarett|souvenir|alcolici|formagg|salumi & port|spedi|quant|limit|regol"]],
  ["kit", ["farmac|medicin|pronto soccorso|repellente & "]],
  ["prese", ["adattator|prese|presa|spina|corrente & "]],
  ["valigia_bimbo", ["valigi|bagagl|portare & neonat|bimb|bambin"]],
  ["solo_mano", ["bagaglio a mano|solo zaino|solo lo zaino|trolley & bast|sett|giorni|notti|si puo|riesc"]],
  ["vestirsi", ["vest|abbigliament|abiti|copri & templ|chies|mosche|deserto|paese|serve|come|cosa"]],
  ["scarpe", ["scarp|sandal|scarpon"]],
  ["lista_valigia", ["cosa & si port|porto|portano|portarsi|portare|metto in valigia ! farmac|document|regal", "valigi|portare|mettere in borsa|bagaglio & cosa|lista|consigli|serve|elenco|che cose"]],
  ["fragili", ["fragil|vetro|ceramic|bottigli|vino & "]],
  ["tariffa_bagaglio", ["tariff|biglietto & bagagl|valigi|stiva|inclu|light"]],
  ["scalo_breve", ["cambio aereo|cambio volo & minut|ora=|ore=", "(?:un ora|\\d+ or[ae]|\\d+ minuti|mezz ora) & cambio|cambiare aereo|gate & bast|suffic|riesc|ce la|rischi", "scalo|coincidenza|collegamento & minut|un ora|\\d+ ore|\\d+ min|bast|rischi|corto|breve|stretto|sicur"]],
  ["scelta_volo", ["volo|voli|scalo|diretto & meglio|conviene|consigli|vale la pena|differenza"]],
  ["aeroporto_altro", ["bergamo|malpensa|linate|orio|ciampino|fiumicino|treviso|pisa|bologna|aeroport & invece|meglio|conviene|alternativ|vicin|risparm|al posto"]],
  ["open_jaw", ["arriv|atterr|entra & ripart|torn|usci|rientr & altra|da=|divers & conviene|meglio|possibile|si puo"]],
  ["treno_volo", ["treno & aereo|volo|volare|auto=|macchina"]],
  ["arrivo_notte", ["arriv|atterr & notte|mezzanotte|tardi|tarda ! camera|check"]],
  ["auto_serve", ["auto=|macchina|noleggi|scooter|motorino & serv|necessari|conviene|bisogn|meglio|utile|senza|indispensabil|obblig|consigli|ci vuole"]],
  ["sigle_hotel", ["bb=|hb=|fb=|all inclusive|mezza pensione|pensione completa & differenz|dire|signific|vuol|sigl"]],
  ["trattamento", ["mezza pensione|all inclusive|pensione completa|solo colazione|pernottamento & "]],
  ["early_checkin", ["camera|stanza|check in|checkin|hotel & prest|mattin|appena|subito|anticipat|alle [5-9]="]],
  ["hotel_lavoro", ["lavoro|trasferta|business|riunion & hotel|albergo|dormire|alloggi"]],
  ["recensioni_hotel", ["recension & hotel|albergo|struttura|fid|contrast|fals|vere"]],
  ["recensione_rispondi", ["una stella|due stelle|commento negativo & google|tripadvisor|facebook|scriv|rispond", "recension & rispond|rispost|negativ|cattiv|brutta|una stella"]],
  ["recensione_chiedi", ["recension|feedback|passaparola"]],
  ["hotel_stelle", ["stelle|categoria & vale|davvero|differenz|verificar|capir|mantien|sembra|reali"]],
  ["resort_boutique", ["boutique|resort|villaggio|agriturismo|appartamento|glamping & o=|meglio|differenz|oppure"]],
  ["hotel_romantico", ["romantic & hotel|albergo|camera|struttura|alloggi"]],
  ["non_disponibile", ["non ci sono piu|non c e piu|finit & camer|post|disponibil", "non disponibil|non e disponibile|al completo|esaurit|sold out|tutto pieno|finiti i posti|non c e posto|non ci sono posti"]],
  ["camera_giusta", ["camer|tripla|quadrupla|doppia|matrimoniale|stanze & amic|famigl|figli|che=|quale|meglio|person|separat|culla|comunicant ! disponibil"]],
  ["zona_hotel", ["dove (?:li|la|lo|le) (?:sistemo|metto|alloggio|faccio dormire) & ", "dormire|alloggi|soggiornar|pernottar|hotel|base= & zona|quartier|dove|centro|meglio|vicino"]],
  ["hotel_diverso", ["stanza|camera & lament|piccol|sporc|rumor & vogliono|vuole|cambiar|lament", "hotel|camera|albergo|struttura & sporc|diverso|pessim|brutt|rumor|cambiare|spostar|lament|delus|foto"]],
  // ——— vendita e messaggi ———
  ["preventivo_inglese", ["preventiv|proposta|offerta|quotazion & ingles|tradu|tedesc|frances|spagnol|stranier"]],
  ["preventivo_scaduto", ["preventiv|quotazion|offerta|prezzo|prezzi|tariff & scad|aument|cambiat|salit|alzat|non e piu valid"]],
  ["cliente_sparito", ["non ho piu notizie|nessuna notizia|non ho piu sentito|silenzio & client|preventiv|propost|marito|moglie", "risposta|rispost[oi]=|rispond|fatto sapere|fatto sentire|sentito|sparit|silenzio|ghost & nessun|non=|piu=|dopo ! recension"]],
  ["messaggio_preventivo", ["mando|inviare|accompagn|mandare|presentare & preventiv|proposta|offerta"]],
  ["online_meno", ["online|internet|booking|expedia|da solo|da soli|per conto suo|fai da te|altra agenzia|concorren|altrove & meno|spend|cost|prezzo|econom|risparm"]],
  ["perche_agenzia", ["valore aggiunto & ", "agenzia & perche|serve|vantagg|valore|a cosa|differenza|utile|convinc ! marketing|social"]],
  ["fiducia", ["truff|diffid|fidar|si fida|fiducia|fregatur & client|convinc|rassicur|prim|agenzia"]],
  ["sconto_sempre", ["sconto|sconti & sempre|ogni volta|continua|abitu|tutte le volte"]],
  ["valuta", ["dollari|pesos|euro=|sterline|yen=|baht|dirham|lire turche|valuta locale & meglio|cambi|port|pag|conviene ! \\d+ euro|budget|sconto", "valuta|monet|contant|carta di credito|bancomat|cambiare|cambio|prelev|pagare con & sold|euro|carta|dove|come|quale|che=|conviene|meglio|pagare"]],
  ["sconto", ["sconto|sconti=|scontare|ribasso|abbassare il prezzo|abbassi"]],
  ["caro", ["sopra le (?:sue|loro) possibilita|oltre le (?:sue|loro) possibilita|non se lo puo permettere|fuori dal (?:suo|loro) budget & ", "car[oa]=|costos|troppo alto|prezzo alto|troppo cost|costa troppo|costa tanto|fuori portata|esagerat"]],
  ["ci_penso", ["parlarne con|parlare con|sentire il|sentire la|chiedere a & marit|mogli|famigl|compagn|genitor|figli|amic", "pensarci|pensa|pensan|riflett|decid & client|dice|dicono|detto|devono|vuole|vogliono ! gruppo|amici"]],
  ["tagliare_costi", ["scend|togliere|recuper & \\d+ euro ! biglietto|sconto", "scendere|abbassare|ridurre|contenere & totale|costo|costi=|prezzo|spesa", "tagli|risparmi|abbass|ridurr|rientrare|sforat|fuori budget|budget & cost|budget|spes|prezzo|euro|viaggio"]],
  ["acconto_saldo", ["quando|come|quanto & chied & saldo|acconto|caparra", "acconto|caparra|saldo|rate= & "]],
  ["margine", ["margin|ricaric|markup|guadagn|commission & quant|che=|quale|applic|giust|mett|viaggi|normal"]],
  ["costi_extra", ["mance|mancia|tasse di soggiorno|tassa di soggiorno & spieg|dic|quant|come|avvis", "extra|nascost|tassa di soggiorno|tasse locali|mance|mancia|non inclus|imprevist & cost|spes|quant|avvis|segnal|quali|si lascia|lascia"]],
  ["ritmo", ["quante cose|quante tappe|quante visite|ritmo|stancar|stanchi|stancant|di corsa & "]],
  ["al_giorno", ["al giorno|a testa|giornaliero & spend|budget|mangiare|pasti|cost"]],
  ["condizioni", ["penal|cancellazion|recesso|condizioni|rimborsabil & spieg|come|cosa|semplic|chiar|differenz"]],
  ["annullano", ["non parte piu|non partono piu|si sono lasciat|si e lasciata|si lasciano|non vogliono piu partire|non vuole piu partire & ", "annull|disdi|disdett|rinunc|cancellare il viaggio & "]],
  ["cambio_date", ["partire & una settimana dopo|dopo la data|un altra data|altre date|piu tardi|qualche giorno dopo", "spostar|posticip|anticip|rimand|cambiare data|cambiare le date|cambiare date & "]],
  ["arrabbiato", ["arrabbiat|furios|infuriat|incazzat|nervos|lamentel|si lamenta|si e lamentat|delus|scontent|insoddisfatt|protest"]],
  ["reclamo_fornitore", ["reclam|contestar|disservizio & "]],
  ["chiedi_documenti", ["messaggio|mail|scriv|chied & document|passaport|dati anagrafici"]],
  ["pre_partenza", ["prima della partenza|prima di partire|pre partenza|vigilia|giorno prima & messaggio|scriv|mando|mandare|ricord|dire|dico|consigli|whatsapp|checklist"]],
  ["auguri_partenza", ["buon viaggio|bentornat|buone vacanze|augur & "]],
  ["voucher", ["voucher"]],
  ["documenti_spesa", ["fattur|ricevut|scontrin|rimborso spese|nota spese & "]],
  ["dati_minimi", ["cosa|quali|che=|domande & chied|domand|informazion|dati|sapere & client|preventiv|viaggio|prima ! recension|documenti"]],
  ["checklist_pratica", ["checklist|check list|passi|passaggi|fasi & pratica|conferma|viaggio|prenotazion"]],
  ["scadenze_metodo", ["scadenz & organizz|ricord|gestir|non dimenticare|metodo|tenere"]],
  ["priorita", ["troppo lavoro|troppe cose|priorita|urgenze|sommers|in arretrato|incasinat|organizzare la giornata|organizzo la giornata|da dove comincio|da dove inizio"]],
  // ——— farsi conoscere ———
  ["reel", ["reel|tiktok|video|storie|stories & idea|idee|fare|fammi|scriv|gir|social|instagram|consigli"]],
  ["newsletter", ["newsletter"]],
  ["calendario_contenuti", ["piano editoriale|calendario editoriale|contenuti|cosa pubblicare|cosa pubblico & mese|settiman|social|post|instagram|calendario"]],
  ["post", ["che pubblico|cosa pubblico|cosa posto|post=|didascalia|caption|instagram|facebook|pubblic|social ! viaggio"]],
  ["evento", ["evento|serata|porte aperte|open day & agenzia|organizz|client|tema"]],
  ["differenziarsi", ["differenzi|distingu|concorren & "]],
  ["frasi_locali", ["parole|frasi & base|spagnolo|greco|giappones|arabo|turco|portoghes|tedesc|frances ! traduc|preventiv|mail", "fras|parol|come si dice|si dice|salut|grazie|buongiorno & in [a-z]+|lingua|utili|locale|local"]],
  ["traduci_mail", ["tradu|in inglese|in francese|in spagnolo|in tedesco & mail|messaggio|testo|hotel|fornitor|scriv"]],
  // ——— chi viaggia ———
  ["proposta_matrimonio", ["proposta di matrimonio|chiederle di sposar|chiedergli di sposar|di sposarl|sposarmi|l anello|la proposta a lei"]],
  ["luna_miele", ["luna di miele|viaggio di nozze|viaggi di nozze|sposi|sposin|honeymoon"]],
  ["anniversario", ["anniversar"]],
  ["compleanno_tondo", ["complean|(?:[3-9]0|18) anni & fest|regal|complean|sorpres|compie"]],
  ["laurea", ["laure|maturit|diplom & "]],
  ["azienda", ["aziendal|team building|incentive|convention|dipendent|collegh|meeting|congress & "]],
  ["coppia_divisa", ["lui= & lei= & mare|montagn|citta|relax|vuole|cultur|avventur"]],
  ["amici_litigi", ["amic & litig|sold|spes|divid|discut|cassa"]],
  ["confronto_mete", ["[a-z]{4,} o (?:\\w{1,3} )?[a-z]{4,} & safari|spiagg|nev|sci=|trekking|natura|cultura|ragazz|relax|settiman|giorni|agosto|estate|inverno", "[a-z]{4,} o (?:\\w{1,3} )?[a-z]{4,} & famigl|coppi|bambin|mare|meglio|a [a-z]+|scegl|consigli|conviene|pro=|differenz", "indecis|scegliere|scelta|differenza & tra= & e=|o="]],
  ["gusti_diversi", ["uno= & altr[oa]= & mettere d accordo|metterli d accordo|accordo|accontent|compromess", "gusti divers|mette d accordo|mettere d accordo|accontent & "]],
  ["gruppo_bloccato", ["grupp|amic & decid|indecis|blocc|accordo|convinc"]],
  ["anziano", ["nonn[ao]= & (?:7|8|9)\\d ! nipot", "anzian|pensionat|terza eta|(?:7|8|9)\\d anni|senior"]],
  ["nonni", ["nonn|tre generazioni|multigenerazional"]],
  ["adolescenti", ["quindicenn|sedicenn|tredicenn|quattordicenn|diciassettenn|annoiat & ", "adolescent|teenager|ragazzini|1[2-7] anni|1[2-7] e 1[2-7]"]],
  ["escursioni_bimbi", ["escursion|gita|gite|attivit & bambin|bimb|figli|piccol"]],
  ["richiesta", ["\\d+ adulti|due adulti|siamo in \\d|coppia|famiglia|\\d+ persone & \\d+ giorni|\\d+ notti|una settimana|due settimane|dieci giorni & a [a-z]+|in [a-z]+|budget|euro ! come=|cosa=|consigli|ritmo|zaino|trolley|camer|figli ado|spes", "\\d+ giorni|\\d+ notti|una settimana|due settimane|budget|\\d+ persone|coppia|famiglia & propost|viaggio|vacanz|organizz|vorre|vuole|vogliono|budget"]],
  ["bimbi", ["bambin|bimb|neonat|passeggin|figli piccoli|[1-9] ann[io]= & "]],
  ["da_solo", ["(?:donna|ragazza|signora|uomo|ragazzo|cliente) sol[ao]= & ", "da sol[ao]=|solo travel|viaggiatrice sola|viaggia sol[ao]= & "]],
  ["gia_stato", ["gia stat|gia vist|conosce gia|conosce bene|conoscono gia|conosce=|tornare a|torna a|seconda volta|terza volta & "]],
  ["ultimo_minuto", ["last minute|ultimo minuto|all ultimo|questo sabato|questo weekend|domani|dopodomani|tra \\d giorni|fra \\d giorni & part|muov|trov|consigli|last"]],
  // ——— sul posto ———
  ["paura_meta", ["terroris|attentat|colpo di stato & ", "paura|preoccup|attentat|guerra|pericolos|sicur & andare|in [a-z]+|a [a-z]+|paese|citta|viaggi ! sera|notte|zone|quartier|volo|volare|assicur|escursion|da sol"]],
  ["zone_sera", ["zone|quartier|sera|notte|girare & evit|pericolos|sicur"]],
  ["truffe", ["truff|fregat|frega|borseggiator|taxi abusiv"]],
  ["acqua", ["ghiaccio & ", "acqua|ghiaccio & bere|beve|potabil|rubinett|bottigli"]],
  ["animali", ["cammell|elefant|delfin|animali|cavall|cani da slitta & tratt|bene=|etic|sfrutt", "elefant|delfin|cammell|animali|zoo=|safari|tigri|balen & etic|rispett|giust|corrett|sfrutt|maltratt"]],
  ["senza_folla", ["alternativa|al posto di|invece di & tranquill|meno caotic|piu calm|autentic|meno affollat", "poco turistic|meno turistic|non turistic|poco conosciut|meno conosciut|fuori dalle rotte|senza folla|tranquill|autentic|alternativ & a [a-z]+|post|met[ae]|isol|dove|localit|paes"]],
  ["sostenibile", ["sostenibil|ecologic|impatto|green"]],
  ["crociera", ["crocier|cabina & "]],
  ["barca", ["barca|catamarano|gommone|veliero & giro|privat|condivis|noleg|capri|isol|sicur", "barca|catamarano|gommone|barca a vela|yacht|skipper & "]],
  ["tour_privato", ["tour|escursion|transfer & privat|condivis"]],
  ["tour_gruppo", ["(?:tour|viaggi|viaggio|vacanze) (?:di|in) gruppo & pro|contro|vantagg|convien|meglio|differenz", "tour|viaggio & di gruppo|in gruppo|organizzat|individual"]],
  ["guida_privata", ["guida|guide= & privat|turistic|vale|serve|conviene|local"]],
  ["food_tour", ["food tour|gastronomic|cooking class|corso di cucina|street food|degustazion & "]],
  ["prenota_prima", ["prenotare in anticipo|prenotare prima|prenotato prima|si prenota & ", "prenot & prima|anticipo|quando|necessari|bisogna|obblig & museo|musei|bigliett|cosa|attrazion|colosseo|ingress|vatican|louvre|alhambra|visit"]],
  ["avventura", ["immersion|diving|surf|snorkeling|arrampicat|rafting|parapendio & senza|brevetto|prima volta|sicur|principiant|esperien", "trekking|rafting|immersion|parapendio|quad|arrampicat|zip ?line|canyoning|surf & sicur|adatt|pericol|difficil|consigli|cosa|principiant"]],
  ["mercati", ["mercat & "]],
  ["pioggia", ["piov|pioggia|brutto tempo|maltempo & cosa|dove|altern|fare|piano|idee"]],
  ["giorno_libero", ["giorno libero|giornata libera|mezza giornata|pomeriggio libero|giorno in piu|un giorno in piu & "]],
  ["giornata_lenta", ["giornata|giorno & tranquill|lent|relax|ripos"]],
  ["sera", ["sera|serata|serale|locali|vita notturna|dopo cena|dopocena|divertir ! agenzia|cen[ae] "]],
  ["togli_tappe", ["programma|itinerario|tappe|giro & troppo|pien|fitto|allegger|togli|tagli|stanc|esagerat"]],
  ["aggiungi_tappa", ["infilare|inserire|aggiungere|mettere & tra= & e=", "aggiung|inserir|infilar|ci sta|ci stanno|allungare|deviazione & tapp|anche|citta|giro|itinerario|programma"]],
  ["ordine_tappe", ["in che ordine|quale ordine & visit|veder|tapp|citta|giro|far", "ordine|zig zag|percorso|tappe & logic|giust|miglior|organizz|met"]],
  ["prima_volta", ["prima volta|mai stat|assolutamente|da non perdere|imperdibil & "]],
  ["moda", ["di moda|trend|sopravvalutat|vale la pena|virale & "]],
  ["lusso_discreto", ["lusso|budget alto|esclusiv|vip= & client|discret|senza|proposte|cosa|dove"]],
  // ——— mete e stagioni ———
  ["folla", ["meno gente|poca gente|senza fila|senza coda|evitare la gente & quando|come|a che|orari", "folla|affollat|code=|coda=|fila=|ressa & evit|salt|quando|come|ora=|orari"]],
  ["stagione", ["periodo|quando|mese|mesi|stagion & miglior|meglio|andare|consigli|giust|visitar|partire|conviene|alta|bassa", "gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre & piov|caldo|freddo|tempo|clima|va bene|si puo|si sta ! dove|meta=|mete="]],
  ["weekend", ["weekend|week end|fine settimana|ponte|due notti|2 notti & "]],
  ["meta_economica", ["poco|economic|low cost|pochi soldi & dove|meta|mete|viaggio|vacanza|posto"]],
  ["dove_mando", ["dove|meta=|mete=|destinazion & caldo|mare|andare|mand|consigli|propon|vacanz|agosto|natale|capodanno|pasqua|ponte|coppia|famigl|adatt|inverno|estate|primavera|autunno"]],
  ["idee", ["idee|idea|spunt|suggeriment & viaggi|vacanz|client|itinerari|in [a-z]+"]],
];
const LOOSE_COMPILED = LOOSE.map(([id, list]) => ({ id, rules: compile(list) }));

/** Come tradeAsk ma più larga: da usare solo quando la frase non è un comando né una domanda sui dati dell'agenzia. */
export function tradeGuess(said: string): TradeId | null {
  if (said.split(" ").length < 4 || THE_SITE.test(said) || OURS.test(said) || LOOK_IT_UP.test(said) || LIVE.test(said)) return null;
  return LOOSE_COMPILED.find(({ rules }) => rules.some((r) => fits(r, said)))?.id ?? null;
}
