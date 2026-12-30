// Modi di dire: le frasi degli agenti riportate a quelle che Zefiro capisce (richiesta di Gabriele, 30/12/2026: «far imparare
// più frasi possibili a Zefiro»). Sono regole scritte da noi, valide per tutti; quelle di una persona stanno in zefiroLearn.ts.
// Si lavora sulla frase già normalizzata (minuscole, senza accenti né apostrofi: «c'è» → «c e»). La prima che va bene vince.
// Ogni frase nuova va aggiunta anche in scripts/check-phrases.ts, che le prova tutte.

// Parole di cortesia prima della richiesta vera
const POLITE =
  /^(?:(?:ciao|ehi|hey|zefiro|per favore|please|puoi|potresti|riesci a|sai|mi sai|vorrei|voglio|mi serve|mi servono|mi fai|fammi|mi dici|mi dite|mi puoi|mi potresti|can you|could you|i want to|i need to|show me|tell me|dimmi|dirmi|dire|dammi|darmi|dare|mostrami|mostrarmi|mostrare|vedere|sapere|trovami|trovarmi|cercami|elencami|fai vedere|controlla|controllami|guarda|see) )+/;
// Il periodo detto nella frase resta nella richiesta
const WHEN = /\b(oggi|domani|(?:di |del |della |nel |nella )?(?:questa settimana|questo mese|mese prossimo|prossimo mese)|(?:della |nella )settimana|(?:del |nel )mese|today|tomorrow|this week|this month|next month)\b/;

const TRIPS = "(?:viaggi|itinerari|pratiche|trips|itineraries)";
const TRIP = "(?:viaggio|itinerario|pratica|trip|itinerary)";
const A = "(?:un |una |uno |a |an |il |la |lo |l |the )?";
const NEW = "(?:nuov[oa] |altr[oa] |new )?";
const MAKE = "(?:crea|creami|creare|aggiungi|aggiungere|inserisci|inserire|registra|registrare|inizia|iniziare|prepara|preparami|preparare|fai|fare|facciamo|devo fare|devo creare|devo preparare|devo aggiungere|devo inserire|create|add|start|make|register)";
const MUST = "(?:deve|devono|dovrebbe|dovrebbero)";
const PEOPLE = "(?:chi|quali clienti|clienti che|i clienti che|elenco clienti che|lista clienti che)";
const LATE = "(?:in ritardo|indietro|in arretrato)";

/** Regola: come lo si dice → come lo capisce Zefiro. «$1» è il nome; con «+» si aggiunge il periodo, se c'è. */
const RULES: [RegExp, string][] = [
  // ——— soldi ———
  [/^(?:a quali fornitori (?:devo|dobbiamo) .*|bonific[oi] (?:da fare|ai fornitori|in sospeso)|what do (?:i|we) owe (?:to )?(?:the |my |our )?suppliers|who do (?:i|we) owe)$/, "fornitori da pagare+"],
  [/^(?:chi (?:e scoperto|manca da pagare|manca all appello|e in arretrato)|soldi (?:che devo |da )(?:ricevere|incassare|avere)|(?:gli |i )?(?:insoluti|crediti|morosi)|who (?:is late with (?:their )?payments|still has to pay|has to pay)|(?:pending|late|missing) client payments)$/, "incassi+"],
  [/^(?:quanto entra|quanto deve entrare|entrate|quanto (?:devo|dobbiamo) incassare)\b/, "incassi+"],
  [/^(?:scadenze passate|cosa e scaduto|rate scadute|scaduti)$/, "pagamenti scaduti"],
  [/^scadenze(?= (?:di|del|della|questa|questo|oggi|domani))(?! (?:dei |del |di )?(?:document|passaport))/, "pagamenti+"],
  [/^(?:fornitori .*(?:non (?:ancora )?pagati|da saldare)|.*\b(?:devo|dobbiamo|debiti)\b.*\bfornitori\b(?!.*\b(?:conferm|prenot|scriv)).*|(?:quali )?fornitori (?:devo|dobbiamo) (?:ancora )?(?:pagare|saldare)|chi (?:devo|dobbiamo) (?:ancora )?(?:pagare|saldare)|who do (?:i|we) (?:have|need) to pay|suppliers (?:to pay|i (?:have|need) to pay)|unpaid suppliers)$/, "fornitori da pagare+"],
  [new RegExp(`^${PEOPLE} (?:mi |ci )?(?:non (?:mi |ci )?(?:ha|hanno)(?: ancora)? (?:pagato|saldato|versato)|${MUST}(?: ancora)? (?:pagar\\w*|saldar\\w*|versar\\w*|darmi|darci|(?:dei |ancora |i )?soldi|un saldo|il saldo|l acconto)|(?:e|sono) (?:ancora )?${LATE})(?! (?:di|a) )`), "incassi+"],
  [/^(?:clienti )?(?:morosi|insoluti)$|^(?:crediti|saldi|acconti|incassi)(?: ancora)? (?:aperti|mancanti|sospesi|in sospeso|da ricevere|da incassare)|^clienti (?:in ritardo|indietro|da sollecitare per i pagamenti)|^soldi (?:che (?:mi|ci) devono|da ricevere|da avere)/, "incassi+"],
  [/^(?:who|clients who|customers who|which clients) (?:still )?(?:owes?|hasn t paid|haven t paid|has not paid|have not paid|didn t pay)|^outstanding balances?$|^money (?:owed|i m owed)/, "receivable payments+"],
  [/^(?:robe?|cose|cosa (?:c e|resta|manca|ho|abbiamo)|quote|fatture|scadenze|conti|rate|bollette)\b.*(?:da (?:saldare|pagare)|non (?:ancora )?(?:pagat|saldat)\w|in sospeso|scopert\w)|^(?:unpaid|overdue|outstanding) (?:invoices|bills)/, "pagamenti+"],
  // ——— partenze ———
  [/^(?:i )?(?:viaggi|gruppi) (?:di |del |della )?(?:oggi|domani|questa settimana|questo mese|settimana|mese|mese prossimo|prossimo mese)$/, "partenze+"],
  [/^calendario (?:viaggi|partenze|dei viaggi|delle partenze)$/, "calendario"],
  [/^partenze mensili$/, "partenze questo mese"],
  [/^(?:chi|quali clienti|clienti che) (?:sta|stanno) per partire$|^(?:i |gli )?prossimi (?:viaggi|gruppi|clienti)?(?: ?(?:a partire|in partenza|che partono))?$|^(?:viaggi|gruppi|clienti) (?:imminenti|prossimi|futuri|in arrivo|a breve|che stanno per partire|che partono a breve)$|^(?:upcoming|next) trips$/, "prossime partenze"],
  // ——— stato dei viaggi ———
  [new RegExp(`^${TRIPS} (?:aperti |ancora )?da (?:finire|pubblicare)$|^cosa (?:devo|dobbiamo|manca da|resta da)(?: ancora)? (?:pubblicare|finire)$`), "viaggi in bozza"],
  [new RegExp(`^${TRIPS} non prezzati$`), "viaggi senza prezzo"],
  [/^(?:cosa |chi )?aspett\w+ l ok (?:del cliente|dei clienti)$|^approvazioni(?: in sospeso| mancanti| da avere)?$|^chi non (?:mi |ci )?(?:ha|hanno)(?: ancora)? approvato\b.*$/, "viaggi da approvare"],
  [/^chi (?:vuole|vogliono) (?:cambiare|modificare) .*$|^(?:modifiche|cambi|cambiamenti|variazioni)(?: (?:da fare|chieste|richieste|in sospeso))?(?: (?:dai|dei) clienti)?$|^(?:clients who|who) asked for changes$/, "richieste di modifica"],
  [new RegExp(`^(?:quali )?${TRIPS} (?:ancora )?(?:da (?:pubblicare|finire|completare|terminare|sistemare|chiudere)|(?:che )?non (?:ho |sono )?(?:ancora )?(?:finit|pubblicat|completat|terminat)\\w|incomplet\\w|in lavorazione|a meta)$|^(?:unfinished|incomplete|unpublished) (?:trips|itineraries)$`), "viaggi in bozza"],
  [new RegExp(`^(?:quali |a quali )?${TRIPS} (?:a cui |dove )?(?:manca(?: ancora)? il prezzo|non (?:hanno|c e)(?: ancora)? (?:il |un )?prezzo|da prezzare|da quotare|senza (?:quotazione|importo|totale))$`), "viaggi senza prezzo"],
  [new RegExp(`^${PEOPLE} (?:${MUST}(?: ancora)? approvare|non (?:ha|hanno)(?: ancora)? approvato)(?: (?:il viaggio|l itinerario|il programma))?$|^${TRIPS} non (?:ancora )?approvat\\w$`), "viaggi da approvare"],
  [new RegExp(`^modifiche (?:da fare|chieste|in sospeso|dei clienti)$|^${PEOPLE} (?:vuole|vogliono|ha chiesto|hanno chiesto|chiede|chiedono) (?:delle |una |dei )?(?:modific\\w+|cambiament\\w)$|^${TRIPS} da (?:modificare|correggere|cambiare)$`), "richieste di modifica"],
  // ——— persone ———
  [/^(?:qualche |un )?compleann[oi] (?:di )?(oggi|domani)$/, "compleanni $1"],
  [/^(passaporti|documenti|carte d identita) (?:che )?(?:stanno per scadere|in arrivo a scadenza|quasi scaduti)$/, "$1 in scadenza"],
  [/^(?:quando scade|scadenza)(?: (?:il|del))? passaporto(?: (?:di|del|della))? (?!in |questo |questa )(.+)$/, "passaporto di $1"],
  [/^(?:eta|anni) (?:di|del|della) (.+)$/, "compleanno di $1"],
  [/^(?:via|residenza|domicilio) (?:di|del|della) (.+)$/, "indirizzo di $1"],
  [/^(?:a chi (?:devo |dobbiamo |posso )?(?:fare|faccio|facciamo|mandare|mando) (?:gli )?auguri|auguri(?: da fare| da mandare)?)\b/, "compleanni+"],
  [/^(?:quando (?:compie|fa) gli anni|quanti anni ha|quanti anni compie|how old is|when is the birthday of) (.+)$/, "compleanno di $1"],
  [/^(?:chi deve (?:rinnovare|rifare) (?:il |i |la )?|)(passaport[oi]|document[oi]|carta d identita|carte d identita)(?: da (?:rinnovare|rifare)| in scadenza)?(?<=rinnovare|rifare|deve rinnovare il passaporto|deve rinnovare i documenti|deve rifare il passaporto|deve rifare i documenti|deve rinnovare la carta d identita)$/, "$1 in scadenza"],
  [/^(?:come (?:chiamo|contatto|posso chiamare|posso contattare)|a che numero (?:chiamo|trovo)) (.+)$/, "telefono di $1"],
  [/^(?:casella |indirizzo di )?posta elettronica (?:di|del|della) (.+)$/, "email di $1"],
  [/^dove (?:abita|vive|risiede|sta di casa) (.+)$/, "indirizzo di $1"],
  // ——— messaggi ———
  [/^(?:(?:mi|ci) ha scritto qualcuno|qualcuno (?:mi|ci) ha scritto|(?:chi|clienti che) aspetta(?:no)?(?: ancora)?(?: una)? risposta|risposte da dare|(?:did|has) anyone (?:write|written)(?: to)? (?:me|us))$/, "messaggi non letti"],
  [/^(?:leggi |apri |vedi )?(?:la )?posta(?: interna| in arrivo)?$/, "posta"],
  [/^(?:apri )?(?:le |la )?chat$|^scriv\w+ a (?:un |una |il |ai )?(?:mio )?client[ei]$/, "messaggi clienti"],
  [/^(?:chi (?:mi|ci) ha scritto|(?:ho|abbiamo|ci sono|c e|hai) (?:dei |qualche )?(?:nuovi )?messaggi?o?|(?:a chi|clienti a cui|messaggi a cui) (?:devo |dobbiamo |c e da )?(?:ancora )?risponder\w*|messaggi (?:senza risposta|a cui rispondere|in sospeso|arrivati)|who (?:wrote|has written) to (?:me|us)|(?:do i have|any) (?:new )?messages)\b/, "messaggi non letti"],
  [/^(?:messaggi|chat|posta|mail) (?:dei|dai|con i|di|dalla|con) (?:miei )?(?:fornitori|partner|rete)$|^scriv\w+ a (?:un |il |ai )?(?:partner|fornitor[ei])$|^messages (?:from|with) (?:partners|suppliers)$/, "posta"],
  [/^(?:chat|conversazioni)(?: (?:con|dei|con i|con gli|clienti))*(?: clienti)?$/, "messaggi clienti"],
  // ——— operativo ———
  [/^(?:transfer|escursioni|voli|servizi|impegni|programma|attivita|cosa (?:ho|abbiamo|c e|devo fare))(?: (?:di|per|della|del))? (?:oggi|domani|questa settimana|settimana)$|^what s on (?:today|tomorrow|this week)$/, "servizi+"],
  [/^(?:ri)?conferme$|^cosa va (?:ri)?confermato$|^(?:servizi|prenotazioni) in attesa di (?:ri)?conferma$|^chi (?:mi |ci )?deve(?: ancora)? (?:ri)?confermare$|^fornitori da (?:sentire|contattare|chiamare)$|^(?:hotel|alberghi|voli|transfer|guide|escursioni) da (?:ri)?confermare$|^things to confirm$/, "servizi da confermare"],
  [/^(?:cosa (?:c e|resta) )?da prenotare$|^manca(?:no)? (?:delle )?prenotazioni$|^cosa non (?:ho|abbiamo)(?: ancora)? prenotato$|^still to book$/, "servizi da prenotare"],
  [/^(?:cosa (?:c e|succede|abbiamo)(?: in programma)?|programma|che (?:c e|succede)|impegni|servizi in programma) (?:di |per )?(?=oggi$|domani$|questa settimana$)/, "servizi+"],
  [/^(?:cosa (?:devo|dobbiamo|manca|resta|c e)(?: ancora)?(?: da)? (?:ri)?confermare|(?:ri)?conferme (?:da fare|mancanti|in sospeso|da chiedere)|(?:servizi|fornitori|prenotazioni) (?:ancora )?da (?:riconfermare|confermare|sentire per la riconferma)|(?:chi|fornitori che|quali fornitori) non (?:ha|hanno)(?: ancora)? (?:ri)?confermato|what do i need to confirm)$/, "servizi da confermare"],
  [/^(?:cosa (?:devo|dobbiamo|manca|resta|c e)(?: ancora)?(?: da)? prenotare|prenotazioni (?:da fare|mancanti|in sospeso)|(?:hotel|alberghi|alloggi|voli|treni|transfer|guide|escursioni|attivita|ristoranti|traghetti) (?:ancora )?da prenotare|what do i (?:still )?(?:need|have) to book|things to book)$/, "servizi da prenotare"],
  // ——— preventivi ———
  [/^chi (?:devo |va |c e da )?(?:chiamare|chiamato|richiamato|sentire) (?:per i|sui) preventivi$|^preventivi (?:a cui dare seguito|vecchi|fermi(?: da troppo)?|da risentire)$|^(?:richiami|solleciti) da fare$|^a chi (?:devo |dobbiamo )?(?:fare|mandare) (?:un )?sollecit[oi]$|^follow ups?$/, "preventivi da richiamare"],
  [/^preventivi (?:ancora )?da (?:mandare|spedire|inviare)$|^(?:quali )?preventivi (?:devo|dobbiamo) (?:ancora )?(?:inviare|mandare)$/, "preventivi da inviare"],
  [/^preventivi (?:gia )?(?:inviati|mandati|spediti)$|^quotes waiting for an? (?:answer|reply)$/, "preventivi inviati"],
  [/^(?:quali )?preventivi (?:sono stati |hanno )?(?:confermat[oi]|accettat[oi])$|^accepted quotes$/, "preventivi confermati"],
  [/^chi (?:ha|hanno) detto (?:di )?no(?: (?:al|ai|sul) preventiv[oi])?$|^rejected quotes$/, "preventivi rifiutati"],
  [/^(?:quali )?preventivi (?:ho |abbiamo )?(?:ancora )?(?:aperti|attivi|in ballo)$/, "preventivi aperti"],
  [/^(?:chi (?:devo|dobbiamo|c e da) (?:richiamare|sollecitare|sentire|ricontattare|risentire)|chi va (?:richiamato|sollecitato|risentito)|clienti da (?:richiamare|sollecitare|ricontattare|risentire)|solleciti(?: da fare)?|chi e fermo|who should i (?:call back|follow up(?: with)?|chase)|clients to (?:call back|chase))$/, "preventivi da richiamare"],
  [/^preventivi (?:ancora )?da (?:finire|completare|preparare|terminare)$/, "preventivi da inviare"],
  [/^(?:chi|clienti che) non (?:ha|hanno)(?: ancora)? risposto (?:al|ai|sul) preventiv[oi]$/, "preventivi inviati"],
  [/^(?:chi|clienti che) (?:ha|hanno) (?:confermato|accettato)(?: (?:il|i|un|dei))? preventiv[oi]$|^preventivi (?:andati a buon fine|chiusi|andati bene|venduti)$/, "preventivi confermati"],
  [/^(?:chi|clienti che) (?:ha|hanno) rifiutato(?: (?:il|i|un|dei))? preventiv[oi]$|^preventivi (?:andati male|saltati)$/, "preventivi rifiutati"],
  // ——— file, prima delle pagine ———
  [new RegExp(`^(?:fai |fammi |crea |duplica )(?:una )?copia (?:di |del |della )(?:${TRIP} (?:di |del |della )?)?(.+)$`), "duplica viaggio $1"],
  [/^(?:esporta|esportami|esportare|scarica|scaricami|scaricare|export|download) (?:in excel )?(?:la |l |the |my )?(?:lista |elenco |list of )?(?:dei |degli |delle |i |gli |le )?(clienti|pagamenti|incassi|viaggi|pratiche|preventivi|clients|payments|trips|quotes)(?: in excel| excel| su excel| to excel| in xls)?$/, "excel $1"],
  [new RegExp(`^(?:rifai|rifammi|rifare|ripeti) (?:il |la |lo stesso )?${TRIP} (?:di |del |della )?(.+?)(?: uguale| identico)?$`), "duplica viaggio $1"],
  [new RegExp(`^(?:fai |fammi |crea )?(?:un )?(?:altro )?${TRIP} (?:uguale|identico) a (?:quello |quella )?(?:di |del |della )?(.+)$`), "duplica viaggio $1"],
  // ——— creare ———
  [/^(?:aprimi |iniziamo |cominciamo )?(?:un )?(?:nuovo viaggio|viaggio nuovo)$/, "nuovo viaggio"],
  [/^(?:crea |creami |fai |apri |nuova |una |ho )*(?:un )?(?:nuova scheda cliente|scheda cliente nuova|scheda cliente$(?<=crea una scheda cliente|crea scheda cliente|nuova scheda cliente)|nuovo cliente)$/, "nuovo cliente"],
  [/^preventivo (?:al volo|veloce|lampo)$/, "preventivo rapido"],
  [new RegExp(`^(?:${MAKE} ${A}${NEW}${TRIP}(?: nuov[oa]| da zero)?|(?:apri |aprire |devo aprire )?${A}(?:nuov[oa]|new) ${TRIP}|apri\\w* ${A}${TRIP} nuov[oa])$`), "nuovo viaggio"],
  [new RegExp(`^(?:${MAKE} ${A}${NEW}(?:cliente|anagrafica|client|customer)(?: nuov[oa])?|(?:apri |aprire )?${A}(?:nuov[oa]|new) (?:cliente|anagrafica|client|customer))$`), "nuovo cliente"],
  [new RegExp(`^(?:${MAKE} ${A}${NEW}(?:preventivo|quote)(?: nuovo| rapido| veloce| al volo)?|un preventivo|${A}(?:nuovo|new) (?:preventivo|quote))$`), "preventivo rapido"],
  // ——— pagine ———
  [/^(?:le |la )?anagrafic(?:a|he) (clienti|fornitori)$/, "$1"],
  [/^(?:i |il )?guadagn[oi]$|^come vanno (?:le vendite|gli affari|le cose)$|^how (?:are|is) (?:sales|business|the agency) (?:going|doing)$/, "statistiche"],
  [/^(?:mettilo|mettimelo|(?:voglio )?(?:il )?(?:sito|gestionale)(?: tutto)?) in (?:inglese|italiano|english|italian)$|^colori (?:del )?(?:gestionale|sito)$/, "lingua"],
  [/^ordini fornitori$/, "ordini"],
  [/^guid[ae](?: ai| dei| per i)? paes[ei]$/, "mappamondo"],
  [/^libreria (?:di |degli )?itinerari$|^(?:i )?(?:miei )?modelli$|^itinerari (?:gia )?pronti$/, "libreria"],
  [/^invita (?:un |una )?(?:collega|collaboratore)$/, "team"],
  [/^guida all uso$|^mi aiuti$/, "guida"],
  [/^(?:(?:apri|vai a|vai alla|portami alla|portami all) )?(?:la |l |the |my )?(?:lista|elenco|tutt[ie]|list of|all)(?: (?:dei|degli|delle|di|i|gli|le|the|my|tutti|miei|mie))* (clienti|fornitori|preventivi|ordini|clients|suppliers|quotes|orders)$/, "$1"],
  [new RegExp(`^(?:(?:apri|vai a|vai alla|portami alla|portami all) )?(?:la |l |the |my )?(?:lista|elenco|tutt[ie]|list of|all)(?: (?:dei|degli|delle|di|i|gli|le|the|my|tutti|miei|mie))* ${TRIPS}$|^(?:apri )?(?:le |gli |i )?(?:mie |miei )?(?:pratiche|itinerari|cartelle)$|^trips? list$`), "viaggi"],
  [/^(client|customer|supplier)s? list$/, "$1s"],
  [/^(?:come sta andando|come (?:va|andiamo|stiamo andando))(?: l agenzia| il lavoro)?$|^andamento(?: (?:dell |di )?(?:agenzia|vendite|quest anno))?$|^quanto (?:ho|abbiamo) (?:venduto|fatturato|guadagnato)\b|^(?:il )?(?:fatturato|guadagno|vendite)(?: (?:del|dell|di|di quest|quest|totale|questo)(?: (?:mese|anno|agenzia))?)?$|^(?:i )?numeri dell agenzia$|^how much have (?:i|we) (?:sold|earned|made)\b|^(?:revenue|turnover|sales figures)$/, "statistiche"],
  [/^(?:opzioni|configurazione|configura|options|(?:dove )?(?:cambi\w*|caric\w*|metto|mettere)(?: il| un)? logo|(?:change|upload)(?: the| my)? logo)$/, "impostazioni"],
  [/^(?:cambi\w*|change|switch)(?: la| il| i| the)? (?:lingua|language|colori|colours|colors|tema|theme)$|^(?:metti|passa|passare|parla|cambia|switch|put it|traduci tutto)(?: tutto| il sito| la lingua)? (?:in|all|a|to|into) ?(?:inglese|italiano|english|italian)$/, "lingua"],
  [/^ordini (?:ai|dei|con i|a) fornitori$|^(?:le )?fatture(?: (?:ricevute|dei fornitori|dai fornitori|fornitori))?$|^(?:supplier )?invoices$/, "ordini"],
  [/^(?:schede?|informazioni|info|notizie|guide?) (?:paese|paesi|(?:sui|dei|sugli|degli) (?:paesi|stati))$|^country (?:sheets?|guides?|info)$/, "mappamondo"],
  [/^itinerari (?:pronti|salvati|modello|gia fatti)$|^modelli(?: di (?:viaggio|itinerario))?$|^(?:le |the |my )?(?:mie )?descrizioni(?: salvate)?$|^archivio(?: descrizioni)?$/, "libreria"],
  [/^(?:i )?(?:miei )?(?:collaborator[ei]|dipendenti|staff)$|^(?:aggiungi|aggiungere|inserisci|add) (?:un |una |a )?(?:collega|collaboratore|colleague|dipendente)$/, "team"],
  [/^(?:aiutami|mi serve aiuto|aiuto|ho bisogno di aiuto|istruzioni|help me|instructions)$/, "guida"],
  // ——— un fatto di un viaggio ———
  [new RegExp(`^(?:la )?(?:data (?:di |della )?)?partenza (?:di|del|dei|della) (?:${TRIP} (?:di |del |dei |della )?)?(?!gruppo|viaggio|oggi|domani|questa|questo)(.+)$`), "quando parte $1"],
  [new RegExp(`^quando (?:va|vanno) via (.+)$|^quando inizia (?:${A}${TRIP} (?:di |del |dei |della )?)(.+)$`), "quando parte $1"],
  [new RegExp(`^(?:il )?(?:rientro|ritorno) (?:di|del|dei|della) (?:${TRIP} (?:di |del )?)?(.+)$|^quando (?:tornano|rientrano) (?:i |gli |le )?(.+)$`), "quando torna $1"],
  [/^quanto (?:sta|stanno) via (.+)$|^per quanti giorni (?:parte|partono|va|sta) (.+)$|^quante notti (?:sta|stanno|fa|fanno) (.+)$/, "quanto dura il viaggio di $1"],
  [/^(?:quota|costo|importo|prezzo) (?:di |del |della )?(?!medio|totale)([a-z]{4,}(?: [a-z]+)?)$/, "quanto costa $1"],
  [new RegExp(`^chi (?:ha in mano|sta seguendo|cura) (?:${A}${TRIP} (?:di |del |della )?)?(.+)$|^assegnatario (?:di|del) (.+)$`), "chi segue $1"],
  [/^dove (?:sta|stanno) (?!di casa)(?:i |il )?([a-z]{4,}(?: [a-z]+)?)$/, "dove dorme $1"],
  [/^quando (?:vola|volano) (?:i )?(.+)$/, "voli di $1"],
  [/^chi e ([a-z]{3,})$/, "scheda di $1"],
  [new RegExp(`^(?:data (?:di |della )partenza|(?:che|in che|quale) giorno parte|quand e la partenza|quando e la partenza|departure date)(?: (?:di|del|della|dei|of))?(?: ${TRIP})?(?: (?:di|del|della))? (.+)$`), "quando parte $1"],
  [new RegExp(`^(?:data (?:di |del )(?:rientro|ritorno)|(?:che|in che|quale) giorno (?:torna|rientra)|quando e il (?:rientro|ritorno)|return date)(?: (?:di|del|della|dei|of))?(?: ${TRIP})?(?: (?:di|del|della))? (.+)$`), "quando torna $1"],
  [new RegExp(`^(?:quanto (?:paga|pagano|spende|spendono|ha speso|viene a costare|viene)|(?:totale|importo|costo|prezzo) (?:di|del|della))(?: ${A}${TRIP})?(?: (?:di|del|della))? (.+)$`), "quanto costa $1"],
  [new RegExp(`^di chi e ${A}${TRIP}(?: (?:di|del|della))? (.+)$`), "chi segue $1"],
  [/^(?:in (?:che|quale) (?:hotel|albergo|struttura) (?:sta|stanno|e|sono|dorme|dormono|alloggia|alloggiano)|(?:hotel|albergo|alberghi|alloggio|alloggi) (?:di|del|della|dei)|dove (?:alloggia|alloggiano|pernotta|pernottano)) (.+)$/, "dove dorme $1"],
  [/^(?:con|su) (?:che|quale) volo (?:parte|partono|viaggia|viaggiano|torna|tornano|vola) (.+)$|^a che ora (?:vola|decolla|ha il volo) (.+)$/, "voli di $1"],
];

/** Giri di parole che non cambiano la richiesta. */
const plain = (said: string) =>
  said
    .replace(/\bnn\b/g, "non")
    .replace(/\bcoi\b/g, "con i")
    .replace(POLITE, "")
    .replace(/^(?:chi e|chi sono) (?:che|quelli che) /, "chi ")
    .replace(/^(?:la |una |l |un )?(?:lista|elenco) (?:di |con )(?:tutti )?(?:quelli che|chi) /, "chi ")
    .replace(/^(?:dove sono|dove trovo|dove vedo|dov e|where are|where is) (?=(?:i|gli|le|la|il|my|the) (?:miei |mie )?(?:clienti|viaggi|fornitori|preventivi|pratiche|ordini|fatture|messaggi|calendario|libreria|statistiche|clients|trips|suppliers|quotes)$)/, "")
    .replace(/^(?:ho|abbiamo|ci sono|c e) (?:dei |degli |delle |qualche )?(?=compleann|pagament|scadenz|insolut|passaport|document)/, "")
    .trim();

/** La frase come la capisce Zefiro, o null se è già chiara così o non la conosce. */
export function rephrase(said: string): string | null {
  const text = plain(said) || said;
  for (const [how, means] of RULES) {
    const m = how.exec(text);
    if (!m) continue;
    const name = m.slice(1).find(Boolean) ?? "";
    const period = means.endsWith("+") ? (WHEN.exec(text)?.[0] ?? "") : "";
    const say = `${means.replace(/\+$/, "").replace("$1", name)} ${period}`.trim();
    return say === said ? null : say;
  }
  // tolti i giri di parole può essere già una frase nota; se resta un nome, meglio lasciarla com'era
  return text !== said && /^(?:chi|compleann|pagament|scadenz|passaport|document|i |gli |le |la |il )/.test(text) ? text : null;
}
