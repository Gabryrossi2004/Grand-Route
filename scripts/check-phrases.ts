// Frasi come le scrive un agente: npx tsx scripts/check-phrases.ts
import { parseCommand, type Intent } from "../src/lib/zefiroCommand";
import { isReminder } from "../src/lib/zefiroReminder";
// gruppo atteso → frasi
const G: Record<string, string[]> = {
"query:payments:overdue:incasso": ["chi deve ancora pagarmi","chi mi deve soldi","chi non ha pagato","chi non ha ancora pagato","clienti che non hanno pagato","clienti morosi","incassi in ritardo","incassi arretrati","soldi da incassare","chi deve saldare","saldi mancanti","chi è in ritardo con i pagamenti","chi è indietro con i pagamenti","crediti aperti","clienti che devono pagare","quanto devo incassare","who still owes me money","who hasn't paid","clients who haven't paid","outstanding balances"],
"query:payments:overdue": ["pagamenti in ritardo","pagamenti arretrati","pagamenti in sospeso","pagamenti non saldati","robe da saldare","fatture non pagate","fatture da saldare","cosa c'è da saldare","scadenze non pagate","pagamenti mancanti","late payments","outstanding payments","unpaid invoices"],
"query:payments:overdue:pagamento": ["chi devo pagare","cosa devo pagare","fornitori da pagare","fornitori non pagati","quali fornitori devo ancora pagare","fornitori da saldare","soldi che devo ai fornitori","debiti con i fornitori","who do I have to pay","suppliers to pay"],
"query:payments:week": ["pagamenti di questa settimana","scadenze di pagamento della settimana","cosa scade questa settimana di pagamenti","payments due this week"],
"query:payments:month": ["pagamenti di questo mese","payments this month"],
"query:payments:month:incasso": ["incassi del mese","quanto incasso questo mese","chi deve pagare questo mese"],
"query:payments:week:incasso": ["chi deve pagare questa settimana"],
"query:payments:today:incasso": ["chi mi deve pagare oggi"],
"query:departures:today": ["chi parte oggi","partenze di oggi","chi c'è in partenza oggi","who leaves today"],
"query:departures:tomorrow": ["chi parte domani","partenze di domani","viaggi che partono domani","who is leaving tomorrow"],
"query:departures:week": ["chi parte questa settimana","partenze della settimana","partenze settimanali","gruppi in partenza questa settimana","who departs this week"],
"query:departures:month": ["chi parte questo mese","partenze del mese","partenze mensili"],
"query:departures:nextMonth": ["chi parte il mese prossimo","partenze del prossimo mese"],
"query:departures:upcoming": ["prossime partenze","chi sta per partire","viaggi in partenza","partenze in arrivo","prossimi viaggi","viaggi imminenti","chi parte a breve","upcoming departures","upcoming trips","chi parte tra poco","i prossimi a partire"],
"query:tripsDraft": ["viaggi in bozza","bozze","viaggi non pubblicati","viaggi non ancora pubblicati","viaggi da pubblicare","itinerari da finire","viaggi da completare","viaggi non finiti","viaggi incompleti","itinerari in lavorazione","draft trips","unfinished trips"],
"query:tripsNoPrice": ["viaggi senza prezzo","viaggi a cui manca il prezzo","quali viaggi non hanno il prezzo","viaggi da prezzare","trips with no price"],
"query:tripsPending": ["viaggi in attesa di approvazione","viaggi da approvare","chi deve ancora approvare","chi non ha ancora approvato","itinerari in attesa del cliente","viaggi non approvati","trips waiting for approval"],
"query:tripsChanges": ["richieste di modifica","chi ha chiesto modifiche","modifiche da fare","clienti che vogliono modifiche","viaggi da modificare","change requests"],
"query:birthdays:today": ["chi compie gli anni oggi","compleanni di oggi","a chi devo fare gli auguri oggi","auguri di oggi"],
"query:birthdays:week": ["compleanni della settimana","chi compie gli anni questa settimana"],
"query:birthdays:month": ["compleanni","compleanni del mese","a chi devo fare gli auguri","auguri da fare","birthdays this month"],
"query:docExpiry:passport": ["passaporti in scadenza","passaporti scaduti","chi ha il passaporto scaduto","chi ha il passaporto in scadenza","passaporti da rinnovare","chi deve rinnovare il passaporto","expiring passports"],
"query:docExpiry": ["documenti in scadenza","documenti scaduti","chi ha i documenti scaduti","documenti da rinnovare","expiring documents"],
"query:unreadMessages": ["messaggi non letti","messaggi nuovi","messaggi da leggere","chi mi ha scritto","ho messaggi","ci sono messaggi","ci sono messaggi nuovi","messaggi a cui rispondere","a chi devo rispondere","clienti a cui devo rispondere","messaggi senza risposta","unread messages","who wrote to me","any new messages"],
"query:ops:today": ["servizi di oggi","cosa c'è oggi","cosa devo fare oggi","programma di oggi","cosa succede oggi","operativo di oggi","services today"],
"query:ops:tomorrow": ["servizi di domani","cosa c'è domani","programma di domani","operativo di domani","services tomorrow"],
"query:ops:week": ["servizi della settimana","servizi di questa settimana","operativo della settimana"],
"query:opsToConfirm": ["servizi da confermare","servizi non confermati","cosa devo confermare","cosa manca da confermare","fornitori da riconfermare","riconferme da fare","servizi da riconfermare","riconferme mancanti","chi non ha confermato","fornitori che non hanno confermato","services to confirm","unconfirmed services"],
"query:servicesToBook": ["servizi da prenotare","cosa devo prenotare","cosa manca da prenotare","prenotazioni da fare","prenotazioni mancanti","servizi non prenotati","hotel da prenotare","voli da prenotare","services to book","what do I need to book"],
"query:quotes:richiamare": ["preventivi da richiamare","clienti da richiamare","chi devo richiamare","chi devo sollecitare","chi devo sentire","preventivi fermi","solleciti da fare","preventivi da sollecitare","who should I call back","quotes to follow up"],
"query:quotes:da_inviare": ["preventivi da inviare","preventivi da mandare","preventivi non inviati","preventivi da finire","quotes to send"],
"query:quotes:inviato": ["preventivi inviati","preventivi mandati","preventivi senza risposta","preventivi in attesa","chi non ha risposto al preventivo","sent quotes"],
"query:quotes:vinto": ["preventivi confermati","preventivi accettati","chi ha confermato il preventivo","preventivi andati a buon fine","confirmed quotes"],
"query:quotes:perso": ["preventivi non confermati","preventivi rifiutati","preventivi persi","chi ha rifiutato il preventivo"],
"query:quotes:aperti": ["preventivi aperti","preventivi in corso","quanti preventivi ho","open quotes"],
"page:newTrip": ["nuovo viaggio","crea un viaggio","fammi un nuovo viaggio","voglio creare un viaggio","devo fare un viaggio nuovo","inizia un viaggio","apri un nuovo viaggio","aggiungi un viaggio","nuova pratica","apri una pratica nuova","crea pratica","nuovo itinerario","crea un itinerario","create a trip","start a new trip"],
"page:newClient": ["nuovo cliente","aggiungi un cliente","crea un cliente","inserisci un cliente","registra un cliente","devo aggiungere un cliente","add a client","nuova anagrafica"],
"page:clients": ["clienti","lista clienti","elenco clienti","fammi vedere i clienti","tutti i clienti","i miei clienti","portami ai clienti","apri i clienti","vai nei clienti","la rubrica","show clients","client list"],
"page:trips": ["viaggi","lista viaggi","elenco viaggi","tutti i viaggi","fammi vedere i viaggi","le mie pratiche","pratiche","elenco pratiche","i miei itinerari","itinerari","trip list"],
"page:suppliers": ["fornitori","lista fornitori","elenco fornitori","tutti i fornitori","i miei fornitori","supplier list"],
"page:quotes": ["preventivi","tutti i preventivi","lista preventivi","elenco preventivi","fammi vedere i preventivi"],
"page:quickQuotes": ["preventivo rapido","fammi un preventivo","nuovo preventivo","crea un preventivo","devo fare un preventivo","fai un preventivo veloce","make a quote","new quote"],
"page:calendar": ["calendario","apri il calendario","fammi vedere il calendario","agenda","la mia agenda"],
"page:stats": ["statistiche","come sta andando l'agenzia","andamento","andamento agenzia","quanto ho venduto","quanto ho fatturato","fatturato","numeri dell'agenzia","vendite del mese","how much have I sold"],
"page:settings": ["impostazioni","apri le impostazioni","opzioni","configurazione","dove cambio il logo","cambia logo"],
"page:look": ["cambia lingua","metti in inglese","passa all'inglese","metti in italiano","cambia colori","change language"],
"page:mail": ["posta","apri la posta","posta con i partner","messaggi dei fornitori","messaggi dei partner","scrivi a un partner"],
"page:messages": ["messaggi","chat clienti","chat con i clienti","apri i messaggi","conversazioni"],
"page:orders": ["ordini","ordini ai fornitori","fatture","fatture dei fornitori","fatture ricevute"],
"page:atlas": ["mappamondo","schede paese","schede dei paesi","informazioni sui paesi"],
"page:library": ["libreria","itinerari pronti","modelli di viaggio","le mie descrizioni","itinerari salvati"],
"page:team": ["team","i miei colleghi","aggiungi un collega","collaboratori","dipendenti"],
"page:guide": ["guida","aiuto","mi serve aiuto","manuale","istruzioni"],
"contact:phone": ["telefono di Kowalski","numero di Kowalski","dammi il numero di Kowalski","mi trovi il numero di Kowalski","che numero ha Kowalski","come chiamo Kowalski","chiama Kowalski","devo chiamare Kowalski","mi serve il cellulare di Kowalski","numero di telefono del signor Kowalski","Kowalski telefono","phone number of Kowalski","call Kowalski"],
"contact:email": ["email di Kowalski","mail di Kowalski","che mail ha Kowalski","mi dai la mail di Kowalski","indirizzo email di Kowalski","indirizzo mail di Kowalski","posta elettronica di Kowalski"],
"contact:birth": ["quando è nato Kowalski","data di nascita di Kowalski","quando compie gli anni Kowalski","compleanno di Kowalski","quanti anni ha Kowalski"],
"contact:passport": ["passaporto di Kowalski","numero di passaporto di Kowalski","mi serve il passaporto di Kowalski"],
"contact:address": ["indirizzo di Kowalski","dove abita Kowalski","dove vive Kowalski"],
"contact:fiscal": ["codice fiscale di Kowalski","cf di Kowalski"],
"contact:all": ["scheda di Kowalski","dati di Kowalski","anagrafica di Kowalski","tutti i dati di Kowalski","info su Kowalski","informazioni su Kowalski"],
"search:trip": ["viaggio di Kowalski","viaggio Kowalski","apri il viaggio di Kowalski","pratica di Kowalski","pratica Kowalski","apri la pratica Kowalski","itinerario di Kowalski","fammi vedere il viaggio di Kowalski","dov'è il viaggio di Kowalski","mostrami la pratica di Kowalski","la cartella di Kowalski","roba di Kowalski","trip of Kowalski","Kowalski's trip"],
"query:tripFact:start": ["quando parte Kowalski","data di partenza di Kowalski","quando partono i Kowalski","che giorno parte Kowalski","when does Kowalski leave"],
"query:tripFact:end": ["quando torna Kowalski","quando rientra Kowalski","data di rientro di Kowalski","quando finisce il viaggio di Kowalski"],
"query:tripFact:duration": ["quanto dura il viaggio di Kowalski","quanti giorni sta via Kowalski","durata del viaggio Kowalski"],
"query:tripFact:price": ["quanto costa il viaggio di Kowalski","prezzo del viaggio Kowalski","quanto paga Kowalski","quanto spende Kowalski","totale di Kowalski"],
"query:tripFact:assigned": ["chi segue il viaggio di Kowalski","chi segue Kowalski","di chi è la pratica Kowalski","chi si occupa di Kowalski"],
"query:tripActs:alloggio": ["dove dorme Kowalski","in che hotel sta Kowalski","hotel di Kowalski","albergo di Kowalski","dove alloggia Kowalski","which hotel is Kowalski staying at"],
"query:tripActs:volo": ["voli di Kowalski","volo di Kowalski","che volo ha Kowalski","a che ora è il volo di Kowalski","con che volo parte Kowalski","orario del volo di Kowalski"],
"excel:clienti": ["excel dei clienti","esporta i clienti","esporta clienti in excel","scarica la lista clienti","scarica i clienti"],
"excel:pagamenti": ["excel dei pagamenti","esporta i pagamenti","scarica i pagamenti"],
"excel:viaggi": ["excel dei viaggi","esporta i viaggi"],
"excel:preventivi": ["excel dei preventivi","esporta i preventivi"],
"word:trip": ["word del viaggio Kowalski","scarica in word il viaggio di Kowalski","fammi il word di Kowalski"],
"duplicate": ["duplica il viaggio Kowalski","copia il viaggio di Kowalski","fai una copia del viaggio Kowalski","rifai il viaggio di Kowalski uguale"],
"tripLink": ["link del viaggio Kowalski","dammi il link di Kowalski","mandami il link del viaggio di Kowalski","copia il link di Kowalski"],
"mail": ["invia una mail a a@b.it chiedendo i prezzi","manda una mail a Kowalski dicendo che arriviamo tardi","scrivi un'email a Kowalski chiedendo il listino","prepara una mail per a@b.it chiedendo se sono aperti","fai una mail a a@b.it per chiedere i prezzi","mandare email a a@b.it con scritto che siamo chiusi","invia un messaggio di posta a a@b.it chiedendo i prezzi"],
"reminder": ["ricordami di chiamare Kowalski domani alle 15","promemoria domani alle 9 chiamare Kowalski","ricordami domani di pagare l'hotel","avvisami tra un'ora","fammi ricordare di chiamare Kowalski domani","mettimi un promemoria per domani alle 10","remind me to call Kowalski tomorrow at 3 pm"],
};
// Seconda serie, scritta dopo le regole: gergo, frasi lunghe, frasi sgrammaticate
const MORE: Record<string, string[]> = {
"query:payments:overdue:incasso": ["chi mi deve ancora dei soldi","chi è che non ha pagato","mi dici chi non ha pagato","fammi la lista di chi non ha pagato","clienti in ritardo coi pagamenti","chi è scoperto","chi manca da pagare","saldi da ricevere","acconti da ricevere","chi non ha versato l'acconto","chi non ha saldato","chi deve ancora versare il saldo","soldi che devo ricevere","quali clienti devono ancora pagare","clienti insoluti","insoluti","incassi mancanti","dammi gli insoluti","chi nn ha pagato","clients who owe money","who is late with payments","who still has to pay","pending client payments"],
"query:payments:overdue": ["pagamenti aperti","tutti i pagamenti scaduti","ci sono pagamenti scaduti","ho pagamenti scaduti","scadenze passate","cosa è scaduto","rate scadute","pagamenti non fatti","overdue payments","missed payments","any overdue payments"],
"query:payments:overdue:pagamento": ["a chi devo pagare","quanto devo ai fornitori","a quali fornitori devo dei soldi","saldi da fare ai fornitori","pagamenti ai fornitori","pagamenti fornitori scaduti","bonifici da fare","bonifici ai fornitori","what do i owe suppliers"],
"query:payments:week": ["pagamenti in scadenza questa settimana","scadenze della settimana","che pagamenti ho questa settimana"],
"query:payments:month": ["scadenze del mese","pagamenti in scadenza questo mese","scadenze di questo mese"],
"query:payments:month:incasso": ["quanto entra questo mese","entrate del mese","quanto devo incassare questo mese"],
"query:departures:today": ["oggi chi parte","partenze oggi","c'è qualcuno che parte oggi","clienti in partenza oggi","departures today"],
"query:departures:tomorrow": ["domani chi parte","partenze domani","parte qualcuno domani","clienti che partono domani","departures tomorrow"],
"query:departures:week": ["partenze questa settimana","chi c'è in partenza questa settimana","viaggi in partenza questa settimana","viaggi di questa settimana","departures this week"],
"query:departures:month": ["partenze di questo mese","viaggi di questo mese","quanti partono questo mese","departures this month"],
"query:departures:nextMonth": ["partenze mese prossimo","chi parte il prossimo mese","departures next month"],
"query:departures:upcoming": ["partenze","partenze future","partenze imminenti","i prossimi viaggi","le prossime partenze","quali sono le prossime partenze","quando è la prossima partenza","prossima partenza","next departures","who is leaving soon"],
"query:tripsDraft": ["le mie bozze","bozze di viaggio","viaggi aperti da finire","cosa devo ancora pubblicare","itinerari da pubblicare","itinerari non finiti","viaggi in lavorazione","viaggi a metà","my drafts","drafts"],
"query:tripsNoPrice": ["viaggi senza importo","viaggi dove manca il prezzo","itinerari senza prezzo","itinerari da quotare","viaggi non prezzati"],
"query:tripsPending": ["viaggi in attesa","in attesa di approvazione","chi deve approvare","cosa aspetta l'ok del cliente","viaggi in attesa di risposta","chi non mi ha approvato il viaggio","approvazioni in sospeso","waiting for approval"],
"query:tripsChanges": ["modifiche richieste","chi vuole cambiare il viaggio","modifiche chieste dai clienti","cambi da fare","modifiche in sospeso","clients who asked for changes"],
"query:birthdays:today": ["oggi chi compie gli anni","compleanni oggi","c'è qualche compleanno oggi","birthdays today"],
"query:birthdays:week": ["auguri della settimana","compleanni questa settimana","birthdays this week"],
"query:birthdays:upcoming": ["prossimi compleanni","upcoming birthdays"],
"query:birthdays:month": ["chi compie gli anni questo mese","chi compie gli anni a breve"],
"query:docExpiry:passport": ["passaporti che scadono","passaporti che stanno per scadere","chi ha il passaporto che scade","scadenze passaporti","scadenza passaporti"],
"query:docExpiry": ["documenti che scadono","chi ha documenti in scadenza","scadenze documenti","documenti che stanno per scadere"],
"query:unreadMessages": ["mi ha scritto qualcuno","qualcuno mi ha scritto","nuovi messaggi","ho dei messaggi nuovi","messaggi arrivati oggi","chi aspetta una risposta","chi aspetta risposta","clienti che aspettano risposta","risposte da dare","did anyone write to me","new messages"],
"query:ops:today": ["cosa abbiamo oggi","cosa ho oggi","oggi cosa c'è","impegni di oggi","che servizi ci sono oggi","transfer di oggi","today's services","what's on today"],
"query:ops:tomorrow": ["cosa ho domani","domani cosa c'è","impegni di domani","che servizi ci sono domani","cosa devo fare domani","what's on tomorrow"],
"query:ops:week": ["cosa c'è questa settimana","impegni della settimana","programma della settimana","cosa ho questa settimana"],
"query:opsToConfirm": ["riconferme","cosa va confermato","servizi in attesa di conferma","chi mi deve confermare","fornitori da sentire","chi deve ancora confermare","prenotazioni da confermare","hotel da confermare","things to confirm"],
"query:servicesToBook": ["cosa c'è da prenotare","cosa resta da prenotare","da prenotare","alberghi da prenotare","prenotazioni in sospeso","mancano prenotazioni","cosa non ho ancora prenotato","still to book"],
"query:quotes:richiamare": ["chi devo chiamare per i preventivi","preventivi a cui dare seguito","chi va richiamato","richiami da fare","preventivi vecchi","preventivi fermi da troppo","clienti da risentire","a chi devo fare un sollecito","follow ups"],
"query:quotes:da_inviare": ["preventivi ancora da mandare","quali preventivi devo inviare","preventivi da spedire"],
"query:quotes:inviato": ["preventivi già inviati","chi non ha ancora risposto al preventivo","preventivi in attesa di risposta","quotes waiting for an answer"],
"query:quotes:vinto": ["preventivi andati bene","quali preventivi sono stati confermati","chi ha accettato il preventivo","preventivi chiusi","accepted quotes"],
"query:quotes:perso": ["preventivi andati male","chi ha detto no al preventivo","rejected quotes"],
"query:quotes:aperti": ["preventivi ancora aperti","quali preventivi ho aperti","preventivi attivi"],
"page:newTrip": ["fai un viaggio","aprimi un nuovo viaggio","viaggio nuovo","iniziamo un nuovo viaggio","devo creare una pratica","crea una nuova pratica","aggiungi pratica","new itinerary","make a new trip"],
"query:docExpiry:idcard": ["carte d'identità scadute"],
"newClient": ["cliente nuovo"],
"page:newClient": ["crea cliente","aggiungi cliente","nuova scheda cliente","crea una scheda cliente","ho un nuovo cliente","new client","create client"],
"page:clients": ["dove sono i clienti","rubrica clienti","anagrafica clienti","anagrafiche clienti","la lista dei clienti","fammi la lista dei clienti","i clienti","all clients","my clients"],
"page:trips": ["i viaggi","i miei viaggi","dove sono i viaggi","la lista dei viaggi","apri i viaggi","all trips","my trips"],
"page:suppliers": ["i fornitori","dove sono i fornitori","anagrafica fornitori","rubrica fornitori","la lista dei fornitori","my suppliers"],
"page:quotes": ["i preventivi","i miei preventivi","apri i preventivi","dove sono i preventivi","my quotes"],
"page:quickQuotes": ["fai un preventivo","preventivo veloce","preventivo al volo","apri il preventivo rapido","voglio fare un preventivo","mi serve un preventivo","aggiungi un preventivo","quick quote"],
"page:calendar": ["il calendario","calendario viaggi","calendario partenze","vai al calendario","calendar"],
"page:stats": ["le statistiche","quanto abbiamo venduto","quanto ho guadagnato","guadagni","fatturato dell'anno","fatturato di quest'anno","fatturato del mese","vendite","come vanno le vendite","come va l'agenzia","i miei numeri","statistics","how are sales going"],
"page:settings": ["le impostazioni","vai alle impostazioni","settings","caricare il logo","dove metto il logo","cambiare il logo"],
"page:look": ["cambiare lingua","mettilo in inglese","voglio il sito in inglese","colori del gestionale","cambia tema"],
"page:mail": ["la posta","posta interna","leggi la posta","messaggi con i fornitori","posta dei fornitori"],
"page:messages": ["i messaggi","messaggi dei clienti","messaggi clienti","chat","le chat","scrivi a un cliente"],
"page:orders": ["gli ordini","le fatture","fatture fornitori","ordini fornitori","invoices"],
"page:atlas": ["il mappamondo","mappamondo","globo","apri il mappamondo","guida dei paesi","guida paesi","globe"],
"page:library": ["la libreria","libreria itinerari","i miei modelli","modelli","itinerari già pronti","descrizioni salvate"],
"page:team": ["il team","il mio team","colleghi","i colleghi","invita un collega","aggiungi un collaboratore","my team"],
"page:guide": ["la guida","guida all'uso","help","mi aiuti"],
"help": ["non so come si fa","come si usa"],
"contact:phone": ["cell di Kowalski","cellulare Kowalski","mi dai il telefono di Kowalski","voglio chiamare Kowalski","numero Kowalski","tel Kowalski","recapito di Kowalski","a che numero trovo Kowalski","fammi chiamare Kowalski","what's Kowalski's number"],
"contact:email": ["mail Kowalski","email Kowalski","qual è la mail di Kowalski","mi serve la mail di Kowalski","l'email del signor Kowalski","Kowalski's email"],
"contact:birth": ["Kowalski quando è nato","età di Kowalski","quando fa gli anni Kowalski","quando è il compleanno di Kowalski","Kowalski's birthday"],
"contact:passport": ["passaporto Kowalski","dammi il passaporto di Kowalski","quando scade il passaporto di Kowalski","scadenza passaporto Kowalski","n passaporto Kowalski"],
"contact:address": ["indirizzo Kowalski","dove sta di casa Kowalski","residenza di Kowalski","via di Kowalski"],
"contact:fiscal": ["codice fiscale Kowalski","mi serve il codice fiscale di Kowalski","cf Kowalski"],
"contact:all": ["scheda Kowalski","apri la scheda di Kowalski","scheda cliente Kowalski","dammi i dati di Kowalski","contatti di Kowalski","chi è Kowalski"],
"search:trip": ["viaggi di Kowalski","tutti i viaggi di Kowalski","il viaggio dei Kowalski","apri Kowalski viaggio","cerca il viaggio di Kowalski","trova la pratica Kowalski","itinerario Kowalski","portami al viaggio di Kowalski","vai al viaggio di Kowalski","open Kowalski's trip"],
"query:tripFact:start": ["quando parte il viaggio di Kowalski","partenza di Kowalski","quando va via Kowalski","la data di partenza dei Kowalski","Kowalski quando parte","quando inizia il viaggio di Kowalski"],
"query:tripFact:end": ["Kowalski quando torna","rientro di Kowalski","ritorno di Kowalski","che giorno torna Kowalski","quando tornano i Kowalski"],
"query:tripFact:duration": ["quanto sta via Kowalski","per quanti giorni parte Kowalski","quante notti sta Kowalski","quanti giorni dura il viaggio di Kowalski"],
"query:tripFact:price": ["quanto viene il viaggio di Kowalski","quanto costa Kowalski","importo del viaggio di Kowalski","quota di Kowalski","prezzo Kowalski","costo del viaggio Kowalski"],
"query:tripFact:assigned": ["chi ha in mano la pratica Kowalski","chi gestisce Kowalski","chi gestisce il viaggio di Kowalski","chi sta seguendo Kowalski","assegnatario di Kowalski"],
"query:tripActs:alloggio": ["alloggi di Kowalski","alberghi di Kowalski","dove dormono i Kowalski","dove sta Kowalski","in quale hotel è Kowalski","in che albergo dormono i Kowalski"],
"query:tripActs:volo": ["voli Kowalski","volo Kowalski","aereo di Kowalski","quando vola Kowalski","numero del volo di Kowalski","Kowalski che volo ha","a che ora vola Kowalski","Kowalski's flights"],
"excel:clienti": ["clienti in excel","fammi un excel dei clienti","elenco clienti in excel","file excel con i clienti","esporta la lista clienti","scarica elenco clienti","export clients"],
"excel:pagamenti": ["pagamenti in excel","fammi un excel dei pagamenti","excel pagamenti","export payments"],
"excel:viaggi": ["viaggi in excel","excel viaggi","scarica i viaggi","elenco viaggi in excel"],
"excel:preventivi": ["preventivi in excel","excel preventivi","scarica i preventivi"],
"word:trip": ["word Kowalski","itinerario di Kowalski in word","viaggio di Kowalski in word","scarica il word di Kowalski","esporta in word il viaggio Kowalski"],
"duplicate": ["duplica Kowalski","fai una copia di Kowalski","copia viaggio Kowalski","duplicare il viaggio di Kowalski","un viaggio uguale a quello di Kowalski","duplicate Kowalski's trip"],
"tripLink": ["link Kowalski","link per Kowalski","mi serve il link di Kowalski","il link da mandare a Kowalski","link da dare a Kowalski"],
"mail": ["scrivi una mail a Kowalski per chiedere la conferma","manda un'email a a@b.it dicendo che confermiamo","scrivi una email a a@b.it","mail a a@b.it chiedendo i prezzi","mandami una mail a a@b.it per confermare la prenotazione","manda una mail al fornitore Kowalski chiedendo la disponibilità","write an email to a@b.it asking for prices","scrivimi una mail per a@b.it chiedendo i prezzi","rispondi a a@b.it dicendo che va bene"],
"reminder": ["ricordami tra 20 minuti di chiamare Kowalski","ricordami lunedì di mandare il preventivo","ricordami alle 18 di chiudere","metti un promemoria domani alle 9","crea un promemoria per lunedì","segnami un promemoria per domani","set a reminder for tomorrow at 9","ricordamelo domani","avvisami domani alle 9 di chiamare Kowalski"],
};
// Queste non devono diventare un comando: c'è un nome, un posto o una domanda vera e propria
const FREE: string[] = [
  "Kowalski","famiglia Kowalski","Giappone","Kowalski Giappone","tour del Portogallo","luna di miele Bali","viaggio di nozze alle Maldive","itinerario di 10 giorni in Perù con bambini",
  "come faccio a cambiare la valuta di un viaggio","come pubblico un viaggio","cosa fare a Bangkok con i bambini","qual è la capitale del Laos","serve il visto per il Vietnam","che tempo fa a Tokyo ad agosto",
  "i migliori ristoranti di Lisbona","5 migliori hotel 5 stelle a Sukumvit","hotel di lusso a Dubai","consigliami un'escursione a Creta","voli low cost per Londra","quanto costa dormire a New York",
  "dove andare a febbraio al caldo","cosa vedere in 3 giorni a Praga","chi era Marco Polo","quando fiorisce il ciliegio in Giappone","scrivi una descrizione del Colosseo","perché il cielo è blu",
];
const key = (text: string) => {
  if (isReminder(text)) return "reminder";
  const i = parseCommand(text) as Intent & Record<string, string>;
  if (i.kind === "page") return `page:${i.key}`;
  if (i.kind === "contact") return `contact:${i.field}`;
  if (i.kind === "excel") return `excel:${i.list}`;
  if (i.kind === "word") return `word:${i.what}`;
  if (i.kind === "ai" && i.search) return `search:${i.search.hint ?? "any"}`; // cerca prima di chiedere all'AI
  if (i.kind === "search") return `search:${i.hint ?? "any"}`;
  if (i.kind !== "query") return i.kind;
  if (i.q === "tripFact") return `query:tripFact:${i.field}`;
  if (i.q === "tripActs") return `query:tripActs:${i.act}`;
  if (i.q === "docExpiry") return `query:docExpiry${i.docs !== "all" ? ":" + i.docs : ""}`;
  return ["query", i.q, i.period, i.quotes, i.direction].filter(Boolean).join(":");
};
let bad = 0;
let n = 0;
for (const [want, list] of [...Object.entries(G), ...Object.entries(MORE)]) for (const text of list) {
  n++;
  const got = key(text);
  if (got === want) continue;
  bad++;
  console.log(`NON CAPITA  ${text}  → ${got} (atteso ${want})`);
}
for (const text of FREE) {
  n++;
  const got = key(text);
  if (got === "ai" || got === "web" || got === "help" || got === "newTripAi" || got === "trade" || got.startsWith("search:")) continue;
  bad++;
  console.log(`CAPITA MALE  ${text}  → ${got}`);
}
if (bad) {
  console.error(`Frasi degli agenti: ${bad} su ${n} da sistemare`);
  process.exit(1);
}
console.log(`Frasi degli agenti: tutte le ${n} capite.`);
