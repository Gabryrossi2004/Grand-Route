import type { TradeAnswer } from "./tradeAnswers";

// Preventivi, vendita, messaggi al cliente, pratiche, marketing, testi. Regole: docs/ZEFIRO-MESTIERE.md
export const TRADE_2 = {
  // ——— preventivi e soldi ———
  due_versioni: {
    s: "Tieni uguali date, voli e tappe e cambia solo tre cose: hotel, trasferimenti ed esperienze. Così il cliente vede cosa compra con la differenza, non due viaggi diversi.",
    m: `Essenziale: hotel ben posizionato e semplice, mezzi pubblici o transfer condivisi, un'esperienza inclusa.
Comfort: hotel superiore, transfer privati, due o tre esperienze con guida, più assistenza.
Metti una riga che dice per chi è: «per chi sta fuori tutto il giorno», «per chi vuole trovare tutto pronto».
Tutte e due devono essere viaggi che faresti fare a un amico: la versione base non è una punizione.
Su Grand Route crea il primo viaggio, poi scrivi «duplica il viaggio di …»: nei Preventivi le due versioni contano come una sola pratica.
I prezzi vanno presi dai fornitori, non stimati.`,
    copy: `Ho preparato due versioni dello stesso viaggio: stesse date e stesse tappe.

ESSENZIALE: [hotel], spostamenti con [mezzi], [1 esperienza]. Per chi sta fuori tutto il giorno. Totale: [importo].
COMFORT: [hotel], transfer privati, [2-3 esperienze]. Per chi vuole trovare tutto pronto. Totale: [importo].

La differenza è di [importo] ed è tutta in hotel, spostamenti ed esperienze. Quale ti somiglia di più?`,
    go: ["nuovo"],
  },
  preventivo_inglese: {
    s: "Ecco una traccia in inglese semplice, con le parti che un cliente straniero cerca: cosa è compreso, cosa no, come si paga, come si annulla.",
    m: `Se il viaggio è già su Grand Route lo puoi tradurre dalla sua scheda, con Zefiro: programma, titoli e descrizioni.
Scrivi le date con il mese in lettere (12 May 2027): 05/12 per un americano è il 12 maggio.
Indica la valuta e se le tasse sono comprese.
Frasi corte, niente modi di dire italiani.
Le condizioni devono dire la stessa cosa della versione italiana: se hai dubbi falle rileggere.`,
    copy: `Dear [name],

Thank you for your request. Here is our proposal for your trip to {pen}.

Dates: [12 May 2027] to [19 May 2027], [7] nights
Travellers: [2] adults

INCLUDED: [flights, hotels with breakfast, transfers, activities]
NOT INCLUDED: [meals not mentioned, city taxes, tips, personal expenses, travel insurance]

Total price: [amount] euros for [2] people.
Payment: [deposit] at booking, balance by [date].
Cancellation: [conditions, in plain words].

Prices and availability are confirmed only at the time of booking. This proposal is valid until [date].

Please let me know if you would like to change anything. I will be happy to help.

Kind regards,
[your name]`,
  },
  preventivo_scaduto: {
    s: "Dillo subito e con semplicità: la proposta aveva una scadenza, la tariffa di allora non c'è più, ecco il nuovo totale e una strada per restare vicino al vecchio.",
    m: `Spiega solo cause vere e dimostrabili: volo, camera, cambio di stagione. Se non lo sai, scrivi «la tariffa non è più disponibile».
Porta sempre una scelta: stessa cosa al nuovo prezzo, oppure una data o un hotel diverso.
Metti la nuova scadenza, quella vera del fornitore.
Attenzione alla differenza: aggiornare un preventivo scaduto è normale. Cambiare il prezzo di un contratto già firmato no: la legge mette condizioni e limiti precisi.
In Preventivi puoi segnare quando richiamarlo.`,
    copy: `Ciao [nome], ho ricontrollato il viaggio: la tariffa di [data] non è più disponibile e oggi il totale è [importo].
La differenza viene da [volo / hotel].
Se vuoi restare vicino alla cifra di prima ho trovato questa alternativa: [alternativa].
La nuova proposta è valida fino al [data]. Preferisci la prima o la seconda?`,
    go: ["preventivi"],
  },
  cliente_sparito: {
    s: "Un messaggio breve, con una domanda facile e una via d'uscita. Non chiedere «hai visto il preventivo?»: chiedi cosa cambierebbe.",
    m: `Se non risponde ancora, aspetta qualche giorno e prova un altro canale: una telefonata breve vale più del terzo messaggio.
Porta qualcosa di nuovo: una data diversa, un altro hotel, la scadenza vera della tariffa.
Dopo il terzo tentativo chiudi con gentilezza: «lo metto da parte, quando vuoi riprendiamo».
In Preventivi trovi quelli da richiamare e, con «Scrivi al cliente», un messaggio già pronto. Puoi anche scegliere il giorno in cui ricordartelo.`,
    copy: `Ciao [nome], ti scrivo per la proposta di viaggio per {p}: ci siamo o c'è qualcosa che cambieresti?
Se il dubbio sono le date o il budget dimmelo pure, la sistemo volentieri.
E se avete cambiato idea nessun problema, basta un «no grazie».`,
    go: ["preventivi"],
  },
  messaggio_preventivo: {
    s: "Ecco un testo breve: cosa hai preparato, perché è adatto a loro, cosa devono fare adesso.",
    m: `Aggiungi una riga che dimostra che hai ascoltato: «niente sveglie all'alba, come mi avevi chiesto».
Una sola domanda alla fine, facile.
Scrivi la scadenza solo se esiste davvero.
Se il viaggio è pubblicato su Grand Route manda il link: si apre dal telefono ed è già con la tua grafica.`,
    copy: `Ciao [nome], ecco la proposta per {p}: [link].
L'ho pensata così: [una cosa che vi avevo sentito dire].
Dentro trovi il programma giorno per giorno e cosa è compreso.
Guardala con calma, poi dimmi una cosa sola: cosa cambieresti?
[La tariffa del volo è valida fino al …]`,
    go: ["preventivi"],
  },
  costruire_preventivo: {
    s: "Parti dalle voci, non dalla cifra: voli, hotel, spostamenti, esperienze, assicurazione, assistenza dell'agenzia. Metti il prezzo solo dove hai la risposta di un fornitore e scrivi «da confermare» sul resto.",
    m: `Prima chiarisci il budget: a persona o totale? Con o senza voli? Al giorno o per tutto il viaggio?
Ordine di lavoro: voli (decidono le date), hotel, trasferimenti, esperienze, margine per gli imprevisti.
Scrivi cosa NON è compreso: pasti, tasse di soggiorno, mance, ingressi. È lì che nascono le discussioni.
Se il budget non basta dillo subito e proponi cosa cambiare: periodo, durata o tipo di hotel.
Indica validità dell'offerta e condizioni di annullamento.
Per i conti usa Preventivo rapido: netto, lordo e commissione si calcolano da soli, e poi diventa un viaggio.`,
    cm: ["clima", "prenotare"],
    go: ["rapidi", "nuovo"],
  },
  dati_minimi: {
    s: "Per un preventivo bastano: un nome e un recapito, periodo, numero di viaggiatori con età dei bambini, partenza, budget e gusti. Documenti e dati di salute solo dopo, se servono davvero.",
    m: `Passaporto e codice fiscale: alla prenotazione, non prima.
Salute, disabilità e religione sono dati delicati: chiedi l'esigenza pratica («serve una camera senza gradini?»), non la diagnosi.
Spiega perché lo chiedi e per quanto lo tieni: rassicura, ed è un obbligo di legge.
Canale: meglio l'area clienti o la scheda su Grand Route che foto di documenti su WhatsApp.
Se il viaggio non parte, cancella quello che non serve più.
Informativa e tempi di conservazione falli verificare a chi segue la tua privacy.`,
    copy: `Per prepararti una proposta mi bastano queste cose:
- periodo e quanti giorni (anche «più o meno»)
- quante persone, ed età dei bambini
- da dove preferite partire
- un budget indicativo, a persona o totale
- due cose che vi piacciono e una che non volete
Per ora non servono documenti: te li chiederò solo se confermiamo.`,
    go: ["nuovo"],
  },
  online_meno: {
    s: "Non attaccare il sito: confronta le due offerte voce per voce. Chiedi il link e guardate insieme bagagli, orari, camera, cancellazione e tasse. Spesso non è lo stesso viaggio.",
    m: `Voli: stessi orari, stesso aeroporto, valigia compresa? Biglietto unico o due compagnie separate?
Hotel: stessa camera, colazione, tasse locali, cancellazione gratuita o non rimborsabile?
Trasferimenti ed escursioni: compresi o da aggiungere?
Assistenza: chi risponde alle 11 di sera se il volo salta?
Se a parità di tutto online costa davvero meno, dillo. Poi spiega cosa fai tu in più, o adegua la proposta. L'onestà lo fa tornare.`,
    copy: `Hai fatto bene a guardare. Mi mandi il link? Così li confrontiamo alla pari.
Di solito la differenza è in una di queste voci: valigia, orari dei voli, tipo di camera, possibilità di annullare, tasse da pagare sul posto.
Se è davvero lo stesso viaggio te lo dico. In più con me hai una persona che risponde se qualcosa va storto mentre siete via.`,
  },
  sconto_sempre: {
    s: "Metti una regola uguale per tutti e dilla con calma: il prezzo è già quello giusto, e se il budget cambia si cambia qualcosa nel viaggio. Mai uno sconto senza togliere niente: insegna a chiederlo sempre.",
    m: `Rispondi sempre nello stesso modo, senza giustificarti a lungo.
Offri uno scambio: «se togliamo il transfer privato scendiamo di …».
Tieni una piccola cortesia da dare tu quando vuoi, non quando te la chiede.
Se è un cliente affezionato premialo prima lui che chieda: sente di essere scelto, non accontentato.
Se il margine sparisce ogni volta, è un lavoro in perdita: conta anche le ore.`,
    copy: `Capisco, e apprezzo la fiducia. Il prezzo che ti do è già quello che considero giusto: non lo gonfio per poi abbassarlo.
Se vuoi spendere meno lo facciamo volentieri, cambiando qualcosa nel viaggio: posso togliere [voce] e scendiamo di [importo].
Preferisci così o lo teniamo com'è?`,
  },
  sconto: {
    s: "Non togliere dal prezzo: aggiungi valore o togli una voce. Per esempio: «sul prezzo non riesco, ma posso chiedere all'hotel una camera migliore», oppure «se cambiamo la data possiamo scendere davvero».",
    m: `Cose che costano poco e valgono molto: richiesta di upgrade, late check-out, una cena segnalata, assistenza su WhatsApp, un'attività piccola.
Sono richieste ai fornitori: prometti di chiederle, non che ci saranno.
Se serve scendere per forza, proponi tre tagli e lascia scegliere: date, hotel, un'esperienza.
Chiedi perché: a volte vuole solo sentire di aver fatto un buon affare.
Se dai uno sconto, metti una condizione: conferma entro venerdì, oppure un anticipo più alto.`,
    copy: `Sul totale non riesco a scendere senza togliere qualcosa che vi serve. Posso però fare due cose:
1. chiedere all'hotel una camera migliore o l'uscita più tardi, senza costi (te lo confermo appena rispondono);
2. provare a spostare di qualche giorno e vedere se il prezzo scende.
Quale preferisci che provi per prima?`,
  },
  tagliare_costi: {
    s: "Taglia dove non se ne accorgono: giorno di partenza, categoria dell'hotel nella tappa di passaggio, un transfer privato che diventa condiviso. Non toccare l'esperienza per cui hanno scelto il viaggio.",
    m: `Prima le date: spostare di 2-3 giorni a volte basta da solo.
Poi gli hotel: scendi di categoria dove dormono e basta, tieni quello bello per la fine.
Poi i trasferimenti: treno al posto dell'auto privata, un volo interno in meno.
Pasti: colazione sì, mezza pensione no se escono la sera.
Una tappa in meno fa spesso risparmiare più di dieci piccoli tagli, e il viaggio migliora.
Da non tagliare: assicurazione, bagaglio, volo comodo con bambini.
Mostra al cliente cosa togli e quanto risparmia: così sceglie lui.`,
  },
  costi_extra: {
    s: "Avvisa sempre di queste: tassa di soggiorno, mance, pasti e bevande non compresi, ingressi, bagaglio extra, trasferimenti locali, depositi su carta, visto o autorizzazioni. Meglio una riga in più prima che una sorpresa là.",
    m: `Tasse d'ingresso o in uscita: alcuni paesi le fanno pagare in aeroporto o in hotel, a volte solo in contanti.
Mance: in certi paesi sono parte del guadagno di chi lavora. Dai un'indicazione.
Escursioni comprate sul posto: chiedi se comprendono ingressi, pranzo e attrezzatura.
Auto: franchigia, carburante, pedaggi, parcheggi, seggiolino, secondo guidatore.
Telefono: fuori dall'Unione Europea il roaming può costare molto. Spesso conviene una eSIM.
Nel preventivo tieni due elenchi, «compreso» e «non compreso», con gli importi solo se li hai verificati.`,
    c: ["mance"],
    cm: ["moneta"],
  },
  margine: {
    s: "Non esiste una percentuale giusta per tutti: dipende da quante ore ti prende la pratica, da quanto è complessa e da cosa guadagni già dai fornitori. Decidi prima il minimo sotto cui non lavori, poi controlla che il totale regga il confronto.",
    m: `Conta le ore vere: preventivo, modifiche, assistenza durante il viaggio. Moltiplicale per quanto vale la tua ora.
Tre modi: ricarico sul netto, commissione del fornitore, quota di servizio dichiarata. Si possono anche unire.
La quota di servizio è chiara e ti paga il lavoro anche se il viaggio non parte.
Su un viaggio complicato e su misura un ricarico più alto si giustifica, su volo e hotel semplici meno.
Confronta il totale con due offerte simili: se sei fuori mercato cambia il viaggio, non solo il ricarico.
Nel Preventivo rapido metti netto e percentuale e vedi subito la commissione. Le regole fiscali verificale con il commercialista.`,
    go: ["rapidi"],
  },
  acconto_saldo: {
    s: "Dillo come un calendario, non come una richiesta: «per bloccare voli e camere serve un acconto, il saldo entro questa data». L'importo parte da quello che i fornitori chiedono a te.",
    m: `L'acconto deve coprire quello che paghi subito: biglietti aerei e hotel non rimborsabili.
Se i fornitori vogliono tutto prima, spiegalo: «il volo si paga all'emissione».
Scrivi date precise, non «30 giorni prima».
Per importi alti proponi tre rate: conferma, metà strada, saldo.
Il contratto con le condizioni di annullamento viene prima dell'acconto, non dopo.
Su Grand Route le scadenze si segnano nella scheda del viaggio, in Servizi e fornitori: le ritrovi nella Home.`,
    copy: `Per confermare funziona così:
- alla conferma: [importo], serve a bloccare voli e camere al prezzo di oggi
- entro il [data]: il saldo di [importo]
Prima di pagare ricevi il contratto con tutte le condizioni, anche quelle di annullamento. Se preferisci dividere in tre volte, dimmelo e vediamo come fare.`,
  },
  al_giorno: {
    s: "Dai un intervallo, non una cifra sola, e di' da cosa dipende: dove mangiano, quanto usano i taxi, quante attività aggiungono. Per i prezzi di oggi guarda due menu veri e il costo di una corsa: bastano cinque minuti.",
    m: `Metodo: colazione + pranzo veloce + cena + trasporti + un ingresso + 20% di imprevisti. Moltiplica per le persone.
Fai tre livelli: semplice (mercati e mezzi pubblici), medio (un ristorante al giorno), comodo (ristorante la sera e taxi).
Togli quello che è già compreso nel viaggio: colazioni, cene, trasferimenti.
Isole, zone turistiche e alta stagione costano più della media del paese.
Mance e tasse di soggiorno a parte.
Al cliente: «è un'indicazione per organizzarvi, non un prezzo». Se vuoi scrivimi «cerca su internet quanto costa mangiare a …».`,
    cm: ["moneta", "mance"],
  },
  valuta: {
    s: "Di solito conviene la carta per le spese grandi e un po' di contanti ritirati al bancomat di una banca, sul posto. Il cambio in aeroporto e in hotel spesso è il peggiore.",
    m: `Al bancomat e al pos scegli sempre di pagare nella valuta locale: se accetti l'addebito in euro il cambio lo decide chi incassa.
Due carte di circuiti diversi, tenute separate. Una di credito vera per hotel e noleggio auto.
Chiedi alla banca commissioni all'estero e limite di prelievo.
Porta qualche decina di euro in contanti per l'arrivo.
In alcuni paesi le carte non funzionano o la valuta non si può comprare fuori: controlla la scheda del paese.
Tassi e commissioni cambiano: per i numeri di oggi guarda la banca.`,
    c: ["moneta"],
  },
  caro: {
    s: "Prima capisci quale «caro» è: non ha quei soldi, o non vede perché costa così? Chiedi «rispetto a cosa?» oppure «che cifra avevi in mente?». La risposta decide tutto il resto.",
    m: `Se il budget non c'è: togli una tappa, cambia periodo, scendi di categoria dove non pesa.
Se non vede il valore: racconta tre cose concrete che sono dentro il prezzo, non dieci.
Dividi la cifra per giorno e per persona: fa un altro effetto, ma dillo una volta sola.
Non scusarti del prezzo e non abbassarlo nella stessa frase.
Se non ha un termine di paragone daglielo tu: una versione più semplice, con cosa si perde.`,
    copy: `Capisco, è una cifra importante. Mi aiuti a capire: è più di quanto volevate spendere, o ti sembra tanto per quello che c'è dentro?
Se è il primo caso ti preparo una versione più leggera, senza rovinare il viaggio.
Se è il secondo, ti faccio vedere voce per voce cosa è compreso.`,
  },

  // ——— vendita e fiducia ———
  ci_penso: {
    s: "Rispondi sì, e chiedi cosa resta da decidere: «certo, pensaci con calma. C'è un punto che ti lascia in dubbio?». Poi fissa tu il prossimo contatto, con giorno e ora.",
    m: `I dubbi veri sono quasi sempre quattro: prezzo, date, compagno di viaggio, paura di sbagliare. Chiedi quale.
Se c'è una scadenza vera del fornitore dilla. Se non c'è, non inventarla: si vede.
Manda una cosa sola su cui riflettere, non altre tre proposte.
Offri un'opzione se il fornitore la concede: blocca il posto per qualche giorno, senza impegno.
In Preventivi scegli quando richiamare: te lo ricordo io.`,
    copy: `Certo, è giusto pensarci. Ti chiedo solo una cosa: qual è il punto che ti convince meno? Così se serve lo sistemo.
Ti chiamo [giorno] alle [ora], va bene?
[La tariffa resta bloccata fino al …]`,
    go: ["preventivi"],
  },
  perche_agenzia: {
    s: "Con esempi, non con aggettivi: «se il volo salta alle 23 mi scrivi e cerco io una soluzione», «questo hotel non te lo propongo perché…», «ti ho tolto due ore di strada al giorno».",
    m: `Selezione: hai già scartato quello che non va bene per loro. Di' cosa hai scartato e perché.
Tempo: quante ore di ricerca hai risparmiato a loro.
Imprevisti: racconta un caso vero, senza nomi, e come è finito.
Tutele: chi compra un pacchetto ha garanzie di legge che chi prenota pezzo per pezzo di solito non ha.
Un solo riferimento: volo, hotel e transfer si parlano perché li segui tu.
Se per un volo e una notte non servi, dillo. È l'argomento più convincente che hai.`,
    copy: `Domanda giusta. In pratica faccio tre cose:
1. scelgo insieme a te e ti dico anche cosa NON ti conviene;
2. metto insieme voli, hotel e spostamenti in modo che i tempi tornino;
3. se succede qualcosa mentre sei via, rispondo io.
Se ti serve solo un volo puoi fare benissimo da solo. Per un viaggio come questo ti faccio risparmiare tempo ed errori.`,
  },
  fiducia: {
    s: "Mostra, non rassicurare: nome e partita IVA dell'agenzia, contratto prima del pagamento, bonifico su un conto intestato all'agenzia, conferme con numeri di prenotazione che il cliente può controllare da solo.",
    m: `Consegna per iscritto: autorizzazione, assicurazione di responsabilità civile e garanzia contro il fallimento.
Fai verificare la prenotazione: codice del volo sul sito della compagnia, telefonata all'hotel.
Mai chiedere pagamenti su carte ricaricabili o conti di altre persone.
Invita in agenzia o fai una videochiamata: una faccia vale più di dieci recensioni.
Dai un consiglio che vale ovunque: diffidare di prezzi troppo bassi e di chi mette fretta.
Non dire «si fidi»: di' «controlli pure».`,
    copy: `Fai benissimo a stare attento. Ecco come lavoriamo:
- prima del pagamento ricevi il contratto con i nostri dati e le condizioni
- si paga solo sul conto intestato all'agenzia
- dopo la conferma hai i codici di volo e hotel, e puoi verificarli tu
Se vuoi, passa a trovarci o ci sentiamo in video: ti faccio vedere tutto.`,
  },
  non_adatto: {
    s: "Dillo presto e spiega il motivo con le sue parole: «mi hai detto che non ami il caldo, e in quel mese è forte». Poi proponi subito un'alternativa che dia la stessa cosa.",
    m: `Parti da quello che cerca (mare, silenzio, novità), non dal paese che bocci.
Un motivo solo, il più importante, senza elenco di difetti.
Lascia la porta aperta: «in un altro periodo sarebbe perfetto».
Se insiste, va bene: scrivi i limiti nel preventivo e organizza il viaggio al meglio.
Un «no» sincero oggi vale tre viaggi domani.`,
    cm: ["clima", "errori"],
    copy: `Ti dico la verità, perché preferisco vederti tornare contento: per come mi hai descritto il viaggio, questa meta non è la scelta migliore. Il motivo è [motivo].
Se quello che cerchi è [cosa cerca], guarderei [alternativa]: ha lo stesso spirito senza quel problema.
Se invece ci tieni proprio, si può fare: il periodo giusto è [periodo]. Che ne pensi?`,
  },
  gia_stato: {
    s: "Chi torna non vuole le stesse cose viste meglio: vuole entrare più a fondo. Tre strade: una zona sola con calma, una stagione diversa, un tema (cucina, sentieri, artigiani, treni).",
    m: `Chiedi tre cose: cosa rifaresti domani, cosa ti ha stancato, cosa ti è rimasto da fare.
Zona: cerca la regione confinante che i giri classici saltano.
Stagione: lo stesso posto d'inverno o in autunno è un altro viaggio.
Persone: una giornata con chi ci vive, non con chi accompagna turisti.
Oppure il paese vicino, con la stessa atmosfera.
Di' chiaramente cosa hai evitato: «ho tolto tutto quello che hai già visto».`,
    cm: ["vedere", "clima"],
  },
  ultimo_minuto: {
    s: "Di' la verità: «si può provare, ma scegliamo tra quello che c'è oggi, non tra tutto». Prima regola: documenti in ordine. Poi voli, e solo dopo hotel. I prezzi si danno dopo averli verificati, non a memoria.",
    m: `Chiedi subito: date flessibili? Aeroporto flessibile? Budget massimo? Documenti pronti per quella meta?
Visti e autorizzazioni: controlla i tempi prima di proporre.
Fatti dire entro quando possono decidere: le tariffe cambiano durante la telefonata.
Porta due proposte complete, non cinque ipotesi.
Pagamento: di solito è tutto subito. Dillo prima.
Se una cosa non è disponibile, di' «non c'è più» e passa oltre.`,
    c: ["documenti"],
    copy: `Partenza vicina, quindi andiamo dritti. Mi servono in un messaggio:
- chi parte, con le età, e che documento avete
- date: fisse o possiamo spostare di un giorno?
- budget massimo in totale
Entro [ora] ti mando due proposte con posti e prezzi verificati. A quel punto conviene decidere in giornata, perché le tariffe cambiano.`,
  },
  coppia_divisa: {
    s: "Non farli discutere sulla meta, falli parlare di cosa vogliono: chiedi a ognuno due cose irrinunciabili e una che non sopporta. Spesso i due elenchi si toccano.",
    m: `Tre strade da mettere sul tavolo: metà e metà nello stesso viaggio, una meta diversa che contiene entrambe le cose, quest'anno uno e l'anno prossimo l'altro.
Parla a tutti e due, anche se paga uno solo.
Togli la paura con una prova: meno giorni, tariffa modificabile.
Fai vedere due proposte confrontabili: stesse date, stesso budget, stile diverso.
Non prendere le parti di nessuno. Se si accende la discussione: «vi mando due idee, ne parlate stasera con calma».`,
    copy: `Facciamo un gioco veloce: ognuno mi scrive, senza guardare l'altro, due cose che questo viaggio deve avere e una che non deve esserci.
Con quelle vi preparo due proposte con lo stesso budget e le stesse date. Poi scegliete insieme.`,
  },
  gruppo_bloccato: {
    s: "Dai una scelta piccola e una data: due opzioni, non dieci, e «entro venerdì alle 18 confermo per chi c'è». Parla in privato con chi blocca: di solito c'è un motivo che davanti agli altri non dice.",
    m: `I motivi più comuni: soldi, ferie non sicure, qualcuno del gruppo con cui non va d'accordo.
Chiedi in privato: «cosa ti farebbe dire di sì?». Se è il budget proponi una camera o un pezzo di viaggio diverso.
Di' la conseguenza vera: «dopo venerdì la tariffa di gruppo non c'è più», solo se è così.
Prevedi un modo per aggiungersi dopo, al prezzo di quel giorno.
Un solo portavoce per il gruppo: con otto persone in chat non si decide niente.`,
    copy: `Ciao a tutti! Per bloccare posti e prezzo mi serve una conferma entro [giorno] alle [ora].
Le opzioni sono due: A) [opzione] B) [opzione]. Basta rispondere A o B.
Chi ha dei dubbi mi scriva in privato: vediamo insieme, senza pressione. Chi si aggiunge dopo può farlo, al prezzo di quel momento.`,
  },

  // ——— messaggi al cliente ———
  trad_transfer_es: {
    s: "Ecco il messaggio per il cambio di orario, in spagnolo e in inglese. Completa le parti tra parentesi e chiedi sempre conferma scritta.",
    m: `Metti sempre: numero di prenotazione, nome del passeggero, orario vecchio e nuovo, luogo, numero del volo.
Scrivi l'orario in 24 ore e di' che è l'ora locale.
Se mancano meno di 24 ore, telefona dopo aver scritto.
Chiedi se c'è un supplemento.`,
    copy: `ESPAÑOL
Buenos días:
Les escribo por la reserva [número] a nombre de [nombre].
Necesitamos cambiar la hora del traslado del [fecha]: de las [hora antigua] a las [hora nueva], hora local. El punto de recogida es el mismo: [lugar]. Vuelo: [número].
¿Pueden confirmarnos el cambio por escrito y decirnos si hay algún suplemento?
Muchas gracias y un saludo,
[nome]

ENGLISH
Good morning,
I am writing about booking [number], under the name [name].
We need to change the transfer on [date] from [old time] to [new time], local time. The pick-up point is the same: [place]. Flight: [number].
Could you please confirm the change in writing and let us know if there is any extra charge?
Many thanks and kind regards,
[nome]`,
  },
  recensione_inglese: {
    s: "Ecco una risposta breve in inglese. Cambia la parte tra parentesi con qualcosa che il cliente ha scritto davvero: è quello che la fa sembrare vera.",
    m: `Tre righe bastano: grazie, un dettaglio, a presto.
Non citare date, compagni di viaggio o prezzi: la risposta è pubblica.
Se nella recensione c'è anche una critica, rispondi con una frase, non fare finta di niente.`,
    copy: `Dear [name],
Thank you so much for your kind words. We are delighted that you enjoyed your trip, and especially [the detail you mentioned].
It was a pleasure to plan it with you, and we would love to welcome you back for your next adventure.
Warm regards,
[agency name]`,
  },
  recensione_rispondi: {
    s: "Rispondi entro un paio di giorni, con calma e in poche righe: ringrazia, riconosci il problema senza discutere in pubblico, invita a parlarne in privato. La leggeranno i prossimi clienti, non solo chi l'ha scritta.",
    m: `Mai dati personali: niente date, importi, nomi, motivi della pratica.
Non scrivere «non è vero»: scrivi «ci dispiace che l'esperienza sia stata questa».
Se avete sbagliato, ditelo e raccontate cosa avete cambiato.
Se la recensione è falsa o offensiva, segnalala alla piattaforma e rispondi comunque con una riga educata.
Falla rileggere a qualcuno prima di pubblicarla, meglio il giorno dopo.`,
    copy: `Buongiorno, grazie di averci scritto. Ci dispiace che il viaggio non sia stato come se lo aspettava.
Quello che racconta per noi è importante e vogliamo capirlo bene. Le chiediamo di contattarci a [recapito], così possiamo guardare insieme cosa è successo e darle una risposta precisa.
[Nome], [agenzia]`,
  },
  recensione_chiedi: {
    s: "Il momento giusto è qualche giorno dopo il rientro, quando il viaggio è ancora fresco. Una frase, un link, nessun «ti prego».",
    m: `Prima chiedi com'è andata, poi la recensione: se c'è stato un problema lo scopri in tempo.
Di' a cosa serve: «aiuta chi deve scegliere».
Suggerisci un argomento: «anche solo due righe sull'hotel o sulla guida».
Mai offrire sconti o regali in cambio: è scorretto e le piattaforme lo vietano.
Chiedi una volta. Se non arriva, va bene così.
In Impostazioni puoi accendere il saluto automatico del giorno dopo il rientro.`,
    copy: `Bentornati! Com'è andata? Qual è il momento che vi è rimasto più impresso?
Se vi va, due righe qui aiutano chi sta scegliendo il prossimo viaggio: [link].
Bastano davvero due frasi. E se qualcosa non è andato, ditelo prima a me: mi serve per fare meglio.`,
  },
  testimonianza: {
    s: "Usa solo le sue parole, tagliate ma mai cambiate, e chiedi il permesso prima di pubblicare: per il testo, per il nome e per le foto, separatamente.",
    m: `Struttura: una frase forte tra virgolette, una riga tua di contesto, un invito.
I tagli si segnano con […]. Mai aggiungere aggettivi o emozioni che non ha scritto.
Nome: chiedi se va bene il nome, l'iniziale o niente.
Foto con persone: serve il consenso di chi si vede, e per i minori quello dei genitori.
Conserva il messaggio con cui ti ha detto sì.`,
    copy: `RICHIESTA AL CLIENTE
Ciao [nome], quello che hai scritto del viaggio è bellissimo. Mi dai il permesso di usare queste parole sui nostri social, così come sono? «[frase esatta]»
Posso mettere il tuo nome o preferisci restare anonimo? Se non ti va, nessun problema.

POST
«[frase esatta del cliente]»
[Nome o iniziale], di ritorno dal viaggio.
Tutto è partito da una richiesta semplice: [richiesta vera].
E il vostro viaggio, da cosa parte? Scriveteci.`,
  },
  non_disponibile: {
    s: "Dai la notizia e la soluzione nella stessa frase. Mai un messaggio che dice solo «non c'è posto».",
    m: `Di' cosa resta uguale (date, zona, prezzo) e cosa cambia.
Una alternativa scelta da te, al massimo due, con il motivo.
Se costa di più dillo subito. Se costa meno, anche.
Se era già confermato, controlla di chi è la responsabilità e cosa prevede il contratto prima di scrivere.
Chiedi una risposta entro un momento preciso, se l'alternativa può sparire.`,
    copy: `Ciao [nome], ti aggiorno: [hotel] per le vostre date non è più disponibile.
Ho già trovato un'alternativa che mi convince: [nuovo hotel]. Stessa zona, [un motivo vero]. Il prezzo [resta uguale / cambia di …].
La trovi qui: [link]. Se ti piace la blocco oggi, altrimenti dimmi cosa conta di più per te e ne cerco un'altra.`,
  },
  chiedi_documenti: {
    s: "Chiedi solo quello che serve per quella pratica, di' perché e indica un canale sicuro. Se il cliente usa l'area clienti di Grand Route, meglio lì che su WhatsApp.",
    m: `Di solito: nome come sul documento, numero e scadenza, data di nascita, codice fiscale per la fattura.
Foto del documento solo se la chiede il fornitore, e la cancelli quando non serve più.
Per i minori scrivi ai genitori.
Dai una data entro cui ti servono e il motivo: «per emettere i biglietti».
Quando hai la foto, dalla scheda del cliente Zefiro compila i campi: la legge sul tuo computer e non la salva.`,
    copy: `Ciao [nome], per procedere con le prenotazioni mi servono i dati di chi parte:
- nome e cognome come scritti sul documento
- numero e scadenza del documento
- data di nascita
Puoi inserirli dall'area clienti: [link]. È il modo più sicuro.
Mi servono entro [data], per emettere i biglietti con i nomi giusti. Li uso solo per questo viaggio.`,
    go: ["clienti"],
  },
  pre_partenza: {
    s: "Ecco un messaggio con quello che conta davvero: documenti, orari, valigia, arrivo, un numero da chiamare. Mandalo 3-5 giorni prima.",
    m: `Tieni le cose da fare separate da quelle da sapere.
Orari: scrivi «controlla il volo la sera prima», perché possono cambiare.
Un solo numero per le emergenze, il tuo o quello del corrispondente.
Niente elenco di pericoli: una riga di buon senso basta.
Dalla scheda del viaggio puoi mandare la lista per la partenza già pronta per quel paese.`,
    cm: ["valigia", "errori"],
    copy: `Ciao [nome], ci siamo quasi! Ecco le cose importanti, in un minuto:

DOCUMENTI: [documento] nel bagaglio a mano, più una foto sul telefono.
VOLO: [numero], ritrovo in aeroporto alle [ora]. Ricontrolla l'orario la sera prima.
VALIGIA: [kg] in stiva, [misure] a mano. Medicine e caricatori con te.
ARRIVO: vi aspetta [autista / corrispondente] con un cartello con il vostro nome.
SOLDI: [moneta e carte].
SE SERVE AIUTO: chiamami al [numero].

Tutto il programma è qui: [link]. Buon viaggio!`,
  },
  arrabbiato: {
    s: "Prima ascolta e riconosci, poi i fatti, poi un orario preciso. Niente promesse sul risultato: prometti solo quello che dipende da te, cioè quando lo richiami.",
    m: `Se è furioso, telefona: per iscritto ogni parola sembra fredda.
Non dire «si calmi» e non dare la colpa al fornitore nella prima frase.
Ripeti quello che ti ha detto: «quindi siete fermi da tre ore e nessuno vi ha detto niente».
Poi: cosa sai, cosa stai facendo adesso, quando vi risentite. Rispetta l'orario anche se non hai novità.
Alla fine scrivi due righe con quello che vi siete detti.
Rimborsi e responsabilità: solo dopo aver letto contratto e condizioni.`,
    copy: `Capisco che tu sia arrabbiato: [quello che è successo] non è quello che volevamo per il tuo viaggio, e mi dispiace.
Ti dico cosa so adesso: [fatto verificato]. Io intanto sto [azione concreta].
Non voglio prometterti cose che non dipendono da me, ma questo sì: ti richiamo alle [ora], anche se non avrò ancora novità.
Nel frattempo tieni le ricevute di quello che spendi.`,
  },
  spiega_pacchetti: {
    s: "Togli i nomi dei pacchetti e racconta la giornata: «con il primo ti svegli e decidi tu, con il secondo trovi l'autista sotto l'hotel». Poi una tabella di tre righe, non di venti.",
    m: `Confronta solo quello che cambia. Le cose uguali dille una volta: «voli e date sono gli stessi».
Tre righe: dove dormi, come ti muovi, cosa trovi già prenotato.
Niente sigle: «colazione e cena», non «mezza pensione» o «HB».
Chiudi con il tuo consiglio e il motivo: «per voi prenderei il secondo, perché avete i bambini».`,
    copy: `Te la faccio semplice. Voli e date sono uguali in tutti e due.

PRIMO: hotel [tipo], ti muovi da solo, hai tempo libero. Costa [importo].
SECONDO: hotel [tipo], ti viene a prendere un autista, due visite già prenotate. Costa [importo].

Per come mi avete raccontato il viaggio sceglierei il [primo / secondo], perché [motivo].`,
  },
  auguri_partenza: {
    s: "Eccone tre, brevi e da WhatsApp. Aggiungi un dettaglio loro e sembrano scritti apposta, perché lo sono.",
    m: `Meglio la sera prima o la mattina della partenza, non una settimana prima.
Un solo emoji, se lo usi di solito.
Ricorda che ci sei, senza sembrare un avviso di servizio.`,
    copy: `1) Ci siamo! Domani si parte. Godetevi ogni momento, al resto penso io. Buon viaggio!

2) Buon viaggio [nome]! Quando arrivi mandami una foto [della vista dalla camera], che la aspetto.

3) Valigie chiuse? Allora manca solo la parte bella. Per qualsiasi cosa sono qui. Buon viaggio!`,
  },

  // ——— modifiche e pratiche ———
  condizioni: {
    s: "Traduci le condizioni in tre righe: fino a quando non si paga niente, quanto si perde dopo, cosa può rimborsare l'assicurazione. Non cambiare i numeri e allega sempre il testo originale: fa fede quello.",
    m: `Usa date vere, non «30 giorni prima»: «fino al 12 aprile».
Metti la cifra accanto alla percentuale: «il 30%, cioè 600 euro».
Volo, hotel ed escursioni hanno spesso regole diverse: una riga per ognuno.
Chiarisci cosa cambia tra annullare, spostare e non presentarsi.
Se una frase è ambigua chiedi al fornitore, non interpretarla tu.
Scrivi: «questo è un riassunto, valgono le condizioni del contratto».`,
    copy: `In parole semplici, se dovessi annullare:
- fino al [data] non perdi niente [tranne …]
- dal [data] al [data] perdi il [..]%, cioè [importo]
- dopo il [data] perdi tutto
L'assicurazione annullamento può rimborsare la spesa se il motivo è tra quelli previsti dalla polizza.
Questo è un riassunto per capirci: valgono le condizioni del contratto, che ti allego.`,
  },
  cambio_date: {
    s: "Prima di dire «sì» controlla cinque cose: condizioni di ogni fornitore, penali con la data di oggi, disponibilità nelle nuove date, differenza di prezzo, validità dell'assicurazione. Al cliente intanto: «verifico e ti dico entro domani».",
    m: `Ordine giusto: volo per primo, perché di solito decide costi e possibilità. Poi hotel, poi il resto.
Non annullare niente finché non hai le nuove conferme.
Guarda anche la stagione: qualche settimana può cambiare clima, prezzi, festività e aperture.
Chiedi se si sposta tutto il gruppo o solo qualcuno.
Visti e assicurazione: le nuove date li cambiano?
Dai al cliente il conto finito: penali + differenza di prezzo, e fino a quando vale. Conferma sempre scritta.`,
    cm: ["clima"],
    copy: `Ricevuto, controllo se si può fare. Mi servono: le nuove date (anche due possibilità) e se si sposta tutto il gruppo.
Prima di confermarti qualcosa verifico volo, hotel e condizioni. Entro [giorno e ora] ti scrivo quanto costerebbe e fino a quando possiamo decidere.
Per ora resta tutto prenotato com'è.`,
  },
  annullano: {
    s: "Prima due parole umane, poi i fatti. Chiedi se vogliono annullare o rimandare: a volte spostare costa meno. Poi controlla penali di oggi, assicurazione e cosa si recupera.",
    m: `Se la decisione è presa, annulla per iscritto e subito: la penale di solito sale avvicinandosi alla partenza.
Assicurazione: motivo coperto? Documenti richiesti? Entro quanti giorni va fatta la denuncia?
Chiedi ai fornitori se danno un credito o un cambio date: spesso è una cortesia, quindi non prometterlo.
In un pacchetto un'altra persona può prendere il loro posto, avvisando almeno 7 giorni prima della partenza.
Prepara un riepilogo: pagato, perso, rimborsato, in arrivo e quando.
Tra qualche mese un messaggio senza vendere niente: si ricorderanno di quello.`,
    copy: `Mi dispiace molto, spero che le cose vadano per il meglio. Al viaggio penso io.
Ti chiedo solo una cosa: preferite annullare o tenere aperta la possibilità di spostarlo?
Intanto controllo le condizioni e l'assicurazione. Entro [ora] ti scrivo in modo chiaro cosa si recupera. Non devi fare altro adesso.`,
  },
  reclamo_fornitore: {
    s: "Fatti, conseguenza, richiesta, scadenza. Niente aggettivi: un reclamo fermo è corto e ha gli allegati.",
    m: `Allega: conferma o voucher, foto, orari, messaggi, ricevute delle spese in più.
Chiedi una cosa precisa: rimborso di un importo, storno della fattura, un servizio sostitutivo.
Dai una scadenza ragionevole, per esempio 7 giorni lavorativi.
Tieni separati due piani: cosa ti deve il fornitore e cosa hai già fatto tu per il cliente.
Se il cliente è ancora in viaggio telefona prima, poi scrivi: serve la soluzione, non la ragione.
Conserva tutto nella pratica: serve anche per decidere se lavorarci ancora.`,
    copy: `Oggetto: Reclamo prenotazione [numero], [nome cliente], [date]

Buongiorno,
per la prenotazione in oggetto avevamo la vostra conferma per [servizio confermato] (in allegato).
Il [data] il servizio fornito è stato invece [cosa è successo]. Di conseguenza i clienti hanno [conseguenza], con una spesa di [importo], documentata.
Vi chiediamo [rimborso / storno] di [importo] e una spiegazione dell'accaduto entro il [data].
Restiamo disponibili a parlarne al [telefono]. Contiamo su una soluzione corretta, come nei nostri rapporti finora.
Cordiali saluti,
[nome], [agenzia]`,
  },
  voucher: {
    s: "Devono coincidere: nomi, date di arrivo e partenza, numero di notti, tipo di camera e letti, trattamento, indirizzo della struttura, numero di conferma. Basta un errore per rovinare l'arrivo.",
    m: `Confrontalo con la conferma del fornitore, non con la tua richiesta.
Date: attenzione agli arrivi dopo mezzanotte. La notte da prenotare è quella prima.
Trattamento: scritto per esteso, con bevande incluse o no.
Camera: comunicanti, culla, vista. «Su richiesta» o «garantito»?
Da pagare sul posto: tassa di soggiorno, altri supplementi, deposito.
Condizioni di annullamento e orari di check-in e check-out.
Un telefono che risponde: fornitore locale e tuo.`,
  },
  checklist_pratica: {
    s: "In ordine: contratto firmato, acconto, prenotazioni con conferma scritta, nomi controllati sui documenti, assicurazione, scadenze segnate, saldo, voucher, messaggio prima della partenza, chiamata al rientro.",
    m: `Alla conferma: contratto, privacy, acconto, documenti e nomi esatti, polizza.
Entro una settimana: tutte le conferme dei fornitori in pratica, con i numeri. Visti e vaccini segnalati al cliente per iscritto.
Due mesi prima: scadenze dei fornitori, cambi di orario dei voli.
Un mese prima: saldo, richieste speciali riconfermate.
Una settimana prima: voucher, programma finale, contatti, riconferme.
Il giorno prima: volo ricontrollato e messaggio di buon viaggio.
Al rientro: com'è andata, recensione, note per la prossima volta.
Nella scheda del viaggio c'è già la Checklist: guarda documenti, prenotazioni e pagamenti veri di quella pratica.`,
    cm: ["documenti", "prenotare"],
    go: ["viaggi"],
  },
  scadenze_metodo: {
    s: "Una regola: ogni scadenza si scrive una volta sola, nel momento in cui nasce, con qualche giorno di anticipo su quella vera. Poi si guarda un elenco solo, ogni mattina.",
    m: `Per ogni pratica segna quattro date: acconto cliente, saldo cliente, pagamento fornitore, ultimo giorno senza penali.
Il saldo del cliente deve cadere almeno una settimana prima di quello che devi tu.
Guarda solo due gruppi: scade entro 3 giorni, scade entro 10.
Avvisa il cliente una settimana prima, non il giorno dopo.
Su Grand Route le segni in Servizi e fornitori, dentro il viaggio. Poi le trovi nella Home e puoi chiedermi «pagamenti in scadenza».`,
    go: ["home"],
  },
  documenti_spesa: {
    s: "Dipende da come hai venduto: pacchetto, intermediazione o singolo servizio. In genere si preparano la fattura o ricevuta dell'agenzia, il contratto, le prove di pagamento e, se serve, un riepilogo di quanto pagato.",
    m: `Chiedi a cosa gli serve: rimborso dell'azienda, assicurazione, bando, dichiarazione dei redditi. Cambia il documento.
Se l'intestazione è di un'azienda servono i dati fiscali prima di emettere.
Hotel e compagnie possono emettere documenti propri per quello che è stato pagato direttamente.
Per i pacchetti ci sono regole IVA particolari: come fatturare lo decide il commercialista.
Non modificare date o descrizioni su richiesta del cliente.`,
    copy: `Certo, te li preparo. Mi dici a cosa ti servono (rimborso, assicurazione, commercialista) e a chi vanno intestati?
Posso darti: fattura o ricevuta, copia del contratto, riepilogo dei pagamenti con le date.
Ti mando tutto entro [data].`,
  },
  archiviare: {
    s: "Un nome sempre uguale: anno e mese di partenza, cognome, destinazione. Per esempio «2027-05 Rossi New York». Fra un anno la trovi cercando uno qualsiasi dei tre.",
    m: `Dentro: contratto, conferme, pagamenti, voucher, programma finale.
Aggiungi cinque righe al rientro: cosa è piaciuto, cosa no, fornitori da richiamare, idea per il prossimo viaggio, ricorrenze.
Su Grand Route la pratica resta collegata al cliente: basta scrivermi il cognome o la città.
Se il programma è riuscito bene salvalo in Libreria: diventa la base per il prossimo.
Documenti d'identità: tienili solo finché servono. I tempi per i documenti fiscali chiedili al commercialista.`,
    go: ["viaggi"],
  },
  priorita: {
    s: "Ordine che funziona: 1) chi è in viaggio e ha un problema; 2) scadenze di oggi che costano soldi; 3) clienti pronti a confermare; 4) preventivi nuovi; 5) amministrazione. Le urgenze una alla volta.",
    m: `Dieci minuti adesso: scrivi le urgenze e per ognuna la prossima azione, non il problema intero.
Rispondi subito a tutti con un orario: «ci sono, ti scrivo entro le 16». Toglie molte telefonate.
Raggruppa: tutte le chiamate ai fornitori insieme, tutti i preventivi insieme.
Una cosa da due minuti si fa subito. Una da un'ora si mette in agenda.
A metà giornata ricontrolla solo la lista, non la posta.
Nella Home trovi già divisi viaggi e contabilità, con le cose urgenti in rosso. Puoi anche chiedermi «partenze di questa settimana» o «servizi da confermare».`,
    go: ["home"],
  },

  // ——— marketing dell'agenzia ———
  post: {
    s: "Parti da una cosa che sai solo tu: un errore da evitare, un orario furbo, una domanda che ti fanno sempre. Ecco una traccia da riempire con un fatto vero.",
    m: `Prima riga: una sola idea, senza «scopri» e «magico».
Una foto tua o di un cliente (con permesso) batte quella da catalogo.
Un'informazione utile anche a chi non compra.
Chiusura con una domanda facile, non con «contattaci per un preventivo».
Per altre agenzie cambia l'angolo: cosa hai imparato, cosa ha funzionato con quel cliente.
Mai dati o prezzi che non hai verificato.`,
    cm: ["errori", "vedere"],
    copy: `La domanda che mi fanno più spesso su {p}: [domanda vera].
La risposta breve: [una frase].
Quella utile: [un dettaglio che si sa solo per esperienza, per esempio l'orario giusto o cosa saltare].
Io a chi parte dico sempre di [consiglio].
Voi cosa scegliereste: [A] o [B]?`,
  },
  reel: {
    s: "Trenta secondi, cinque inquadrature: aggancio, tre immagini con un'informazione ciascuna, chiusura. Telefono in verticale, luce del mattino o del tramonto, una frase per schermata.",
    m: `Secondi 0-3, aggancio: un dettaglio in movimento e una scritta con una promessa precisa.
Secondi 3-10: il posto in largo. Scritta: dove siamo e quando andarci.
Secondi 10-17: le mani o i piedi che fanno qualcosa (camminano, assaggiano, aprono). Scritta: il consiglio pratico.
Secondi 17-25: la cosa da non fare o l'errore comune.
Secondi 25-30: tu che parli in camera, o il panorama, con una domanda.
Gira ogni scena due volte, fermo, 5 secondi. Audio: rumori veri sotto una musica della libreria dell'app.
Sottotitoli sempre: molti guardano senza audio.`,
    cm: ["vedere"],
  },
  newsletter: {
    s: "Una sola idea, 120-150 parole, un solo invito. Oggetto corto e concreto. Ecco una traccia.",
    m: `Oggetto: meglio sotto i 45 caratteri, con il mese o un numero. Niente maiuscole gridate.
Metti prima il consiglio utile, poi la proposta: chi non parte ti legge lo stesso.
Una foto, non sei.
Manda solo a chi ha dato il consenso, con il modo per cancellarsi.
Prova due giorni e due orari diversi, poi guarda i tuoi numeri.`,
    c: ["clima"],
    copy: `OGGETTO: [Mese]: perché guardare {p}

Ciao [nome],
in [mese] molti guardano le solite mete. Io in questo periodo penso a {p}, per un motivo semplice: [motivo vero su clima, folla o prezzi].
Un consiglio che vale anche se vai per conto tuo: [consiglio pratico].
Se invece vuoi una mano, sto preparando un viaggio di [n] giorni con [2 cose particolari].
Ti va di vedere il programma? Rispondi a questa email, leggo tutto io.
[nome]`,
  },
  storie: {
    s: "Quattro storie: 1) foto e domanda a due scelte; 2) il risultato con un tuo commento; 3) un consiglio pratico; 4) casella delle domande. La domanda deve essere facile e divertente, non «ti piacerebbe andarci?».",
    m: `Domande che fanno rispondere: «sveglia presto o tramonto?», «quanti giorni ci staresti: 4 o 10?».
Il giorno dopo pubblica il risultato: chi ha votato torna a guardare.
Scrivi in privato solo a chi ti ha fatto una domanda, con una cosa utile, non un listino.
Testo grande, in alto o al centro: in basso lo coprono i pulsanti.
Segna le risposte: tra un mese sono le tue idee per i post.`,
    cm: ["vedere"],
    copy: `STORIA 1 (foto): «Hai 5 giorni. Cosa scegli?» [A] / [B]
STORIA 2 (il giorno dopo): «Ha vinto [A] con il [..]%. Io avrei detto [B], e vi spiego perché: …»
STORIA 3: «Un errore che fanno in tanti: [errore vero]»
STORIA 4 (casella domande): «Chiedetemi una cosa, rispondo a tutti entro stasera»`,
  },
  calendario_contenuti: {
    s: "In una persona sola bastano due contenuti a settimana e qualche storia. Prepara tutto in due mattine al mese e riusa ogni idea tre volte: post, storia, email.",
    m: `Settimana 1: la domanda più frequente sulla meta (post) e un consiglio pratico (reel).
Settimana 2: dietro le quinte, come nasce un viaggio (post) e un errore da evitare (reel).
Settimana 3: una storia vera di un cliente, con permesso (post) e tre cose in 30 secondi (reel).
Settimana 4: quando andare e per chi non è adatta (post) e risposte alle domande del mese (reel).
Storie: due o tre giorni a settimana, con quello che stai facendo davvero.
Se una settimana salta, non recuperare: riparti dalla successiva.
Guarda un solo numero al mese: quante persone ti hanno scritto.`,
    cm: ["vedere"],
  },
  pagina_sito: {
    s: "Cinque blocchi: per chi è (e per chi no), quando andare, tre esperienze che proponi, cosa fai tu, come iniziare. Frasi corte e fatti verificabili.",
    m: `La riga «per chi non è adatta» è quella che crea più fiducia.
Metti una foto vera e una frase di un cliente, con il suo permesso.
Niente «paradiso», «da sogno», «pacchetti imperdibili».
Prezzi solo se li tieni aggiornati. Altrimenti spiega da cosa dipendono.
In fondo una sola azione: scrivici, con tre domande semplici.
Il nome della meta nel titolo e nella prima frase, senza ripeterlo ogni riga.`,
    c: ["clima"],
    cm: ["vedere"],
    copy: `[Meta] su misura

Per chi è: [tipo di viaggiatore]. Per chi non è: [tipo di viaggiatore], e in quel caso consigliamo [alternativa].

Quando andare: [mesi e perché, in una riga].

Tre cose che proponiamo spesso:
- [esperienza], perché [motivo]
- [esperienza], perché [motivo]
- [esperienza], perché [motivo]

Cosa facciamo noi: ascoltiamo la richiesta, prepariamo il programma giorno per giorno, prenotiamo e restiamo raggiungibili mentre siete via.

Come si inizia: scrivici quando vorresti partire, in quanti siete e una cosa che non vuoi fare.`,
  },
  evento: {
    s: "Piccolo è meglio: 12-15 persone invitate una per una, un'ora e mezza, un ospite che racconta e qualcosa da assaggiare. L'obiettivo non è vendere quella sera, è fissare gli appuntamenti.",
    m: `Tre settimane prima: scegli tema e data, invita di persona clienti che hanno già chiesto qualcosa di simile, più «porta un amico».
Scaletta: 15 minuti di accoglienza, 30 di racconto con foto vere, 15 di domande, 20 di assaggi e chiacchiere.
Non proiettare preventivi. Lascia un foglio con tre idee di viaggio e un modo per dire «mi interessa».
Prima che escano: proponi un appuntamento, con l'agenda aperta.
Il giorno dopo: un messaggio con una foto della serata.
Misura: presenti, appuntamenti fissati, pratiche nate entro 60 giorni.
Per foto e contatti chiedi il consenso.`,
    cm: ["cucina"],
    copy: `Ciao [nome], [giorno] sera alle [ora] in agenzia raccontiamo {p} a poche persone: foto vere, qualche assaggio e [ospite].
Ho pensato a te perché [motivo vero]. Siamo in 15, mi dici se ti tengo un posto? Se vuoi porta un amico.`,
  },
  differenziarsi: {
    s: "Restringi: non «tutta la destinazione», ma «per chi, in che modo, con quale prova». Per esempio: «con bambini piccoli, senza auto, provato da noi», se è vero. Una frase così non la può copiare nessuno.",
    m: `Tre domande: chi sono i clienti con cui lavori meglio? Cosa sai di quel posto che gli altri non dicono? Che problema risolvi?
Scegli un angolo e tienilo sei mesi: stagione insolita, treno, cucina, accessibilità, viaggiatori over 65.
Porta prove: foto tue, contatti sul posto, errori fatti e corretti.
Di' anche cosa non fai: aiuta le persone giuste a riconoscersi.
Il servizio è una differenza se è misurabile: «rispondiamo entro 4 ore», non «ti seguiamo passo passo».`,
    cm: ["vedere"],
  },

  // ——— lingue e testi ———
  traduci_mail: {
    s: "Ecco la richiesta di una camera tranquilla in inglese cortese. Completa le parti tra parentesi.",
    m: `Frasi corte e una richiesta per riga: chi legge spesso non è madrelingua.
«Could you please…» è cortese senza essere rigido.
Se la richiesta è importante chiedi «guaranteed», non «if possible».
Metti sempre date, nome e numero di prenotazione nella prima riga.
Se vuoi che la mail parta da qui scrivimi «invia una mail a indirizzo@… chiedendo …».`,
    copy: `Subject: Booking [number], [guest name], [dates]

Dear team,
we have a booking under the name [guest name] from [date] to [date].
Our guests would really appreciate a quiet room, away from the street and the lift, on a higher floor if possible.
Could you please let us know if you can arrange this, and whether it can be guaranteed?
Thank you very much for your help.
Kind regards,
[nome], [agenzia]`,
  },
  frasi_locali: {
    s: "Bastano poche parole dette con un sorriso: buongiorno, per favore, grazie, scusi, quanto costa, aiuto.",
    m: `Salva le frasi sul telefono scritte nella lingua locale: se la pronuncia non si capisce, si mostra lo schermo.
Scarica prima di partire la lingua nell'app di traduzione, per usarla senza internet.
Per le emergenze conta di più il numero giusto che la frase perfetta.
Allergie e medicine: frase scritta e controllata da una persona madrelingua.`,
    c: ["frasi"],
    cm: ["emergenze"],
  },
  menu: {
    s: "Ecco cosa consigliare per iniziare. Per il menu che ha davanti c'è una domanda che funziona sempre: «cosa ordinano le persone del posto?».",
    m: `Allergeni: il nome del piatto non basta, si chiede sempre in cucina.
Parole da imparare: piccante, senza carne, senza glutine, fritto, crudo.
Se è indeciso: un piatto locale da dividere e uno conosciuto.
Le app di traduzione leggono il menu con la fotocamera: utili, ma sbagliano i nomi dei piatti tipici.
Prezzi non scritti: si chiedono prima.`,
    c: ["cucina"],
  },
  pronuncia: {
    s: "Il metodo più sicuro: cerca il nome su Google Traduttore e premi l'altoparlante, due volte. Poi scrivitelo come lo diresti in italiano, accanto al programma.",
    m: `Basta preparare i cinque nomi del viaggio: aeroporto, città, hotel, escursione principale e un piatto.
Chiedi al corrispondente un messaggio vocale con i nomi: è la pronuncia vera.
Se hai un dubbio dillo con leggerezza: «si scrive così, sul posto lo dicono più o meno così».
Non ti scrivo io le pronunce a memoria: se ne sbaglio una, la figuraccia la fai tu.`,
    cm: ["frasi"],
  },
  riscrivi: {
    s: "Per farlo riscrivere tutto apri il viaggio e usa Zefiro nella sua scheda: scrive le descrizioni e segue lo stile che hai salvato. Se lo fai a mano, una regola: per ogni giorno un'immagine, un'azione, un'informazione utile.",
    m: `Prima: «Visita della città e tempo libero». Dopo: «Mattina a piedi nel centro, con la guida. Alle 13 siete liberi: per pranzo c'è il mercato, a due passi».
Togli: suggestivo, incantevole, perla, tuffo nel passato.
Tieni: orari, durata, quanto si cammina, cosa è compreso.
Verbi al presente e «voi»: il cliente si vede già lì.
Un solo momento forte al giorno, messo alla fine della descrizione.
In Libreria, scheda Stili, puoi salvare il tuo modo di scrivere: Zefiro lo riusa.`,
    cm: ["vedere"],
    go: ["viaggi"],
  },
} satisfies Record<string, TradeAnswer>;
