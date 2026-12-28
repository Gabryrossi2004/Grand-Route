import { defineTexts } from "@/lib/i18n/texts";

// Sezione Partner (/rete): menu e pagine
export const PARTNER_TEXTS = defineTexts({
  partner: { it: "Partner", en: "Partner" },
  brand: { it: "Grand Route · Partner", en: "Grand Route · Partner" },
  logout: { it: "Esci", en: "Log out" },
  menuAria: { it: "Menu Partner", en: "Partner menu" },
  nav_find: { it: "Trova", en: "Find" },
  nav_requests: { it: "Richieste", en: "Requests" },
  nav_services: { it: "Servizi", en: "Services" },
  nav_myProfile: { it: "Il mio profilo", en: "My profile" },
  nav_backoffice: { it: "Gestionale", en: "Back office" },
  nav_home: { it: "Home", en: "Home" },
  nav_agenda: { it: "Agenda", en: "Diary" },
  nav_mail: { it: "Posta", en: "Mail" },
  nav_stats: { it: "Statistiche", en: "Statistics" },
  nav_profile: { it: "Profilo", en: "Profile" },
  loading: { it: "Caricamento", en: "Loading" },

  // Titoli delle pagine
  t_home: { it: "Home", en: "Home" },
  t_agenda: { it: "Agenda", en: "Diary" },
  vatShort: { it: "P. IVA", en: "VAT no." },
  t_day: { it: "Foglio del giorno", en: "Day sheet" },
  t_documents: { it: "Documenti e scadenze", en: "Documents and expiry dates" },
  t_mail: { it: "Posta", en: "Mail" },
  t_newMessage: { it: "Nuovo messaggio", en: "New message" },
  t_conversation: { it: "Conversazione", en: "Conversation" },
  t_invoice: { it: "Fattura", en: "Invoice" },
  t_invoices: { it: "Fatture", en: "Invoices" },
  t_jobs: { it: "Servizi e ordini", en: "Services and orders" },
  t_stats: { it: "Statistiche", en: "Statistics" },
  t_billing: { it: "Impostazioni di fatturazione", en: "Billing settings" },
  t_profile: { it: "Il mio profilo", en: "My profile" },

  // Trova
  findTitle: { it: "Trova chi ti serve, in ogni paese", en: "Find who you need, in every country" },
  findIntro: {
    it: "Trasporti, barche, cibo e vino, natura e sport, cultura e artigianato, guide, strutture, agenzie locali e tour operator verificati. Le valutazioni sono anonime e i contatti restano riservati.",
    en: "Verified transport, boats, food and wine, nature and sport, culture and crafts, guides, accommodation, local agencies and tour operators. Ratings are anonymous and contact details stay private.",
  },
  searchingFor: { it: "Cerco:", en: "Searching for:" },
  withWords: { it: "con «{words}»", en: "with “{words}”" },
  needs0061: {
    it: "Per attivare la sezione Partner serve l'aggiornamento del database (migrazione 0061, in Supabase → SQL Editor).",
    en: "The Partner section needs a database update (migration 0061, in Supabase → SQL Editor).",
  },
  noneFound: { it: "Nessun professionista trovato", en: "No professionals found" },
  fewerWords: { it: "Prova con meno parole o togli un filtro.", en: "Try fewer words or remove a filter." },
  justStarted: {
    it: "La sezione Partner è appena partita: i profili compaiono dopo la verifica. Torna tra qualche giorno.",
    en: "The Partner section has only just started: profiles appear once they've been verified. Check back in a few days.",
  },
  pro1: { it: "1 professionista", en: "1 professional" },
  proN: { it: "{n} professionisti", en: "{n} professionals" },

  // Richieste
  requestsTitle: { it: "Richieste e collaborazioni", en: "Requests and collaborations" },
  requestsIntro: { it: "Chi ti scrive lascia i suoi recapiti: rispondi direttamente per email o telefono.", en: "Whoever writes to you leaves their contact details: reply directly by email or phone." },
  contactRequests: { it: "Richieste di contatto", en: "Contact requests" },
  needs0061short: { it: "Per attivare la sezione Partner serve l'aggiornamento del database (migrazione 0061).", en: "The Partner section needs a database update (migration 0061)." },
  noRequests: { it: "Nessuna richiesta per ora.", en: "No requests yet." },
  searchPro: { it: "Cerca un professionista", en: "Search for a professional" },
  writeFirst: { it: "per scrivere per primo.", en: "to get in touch first." },
  from: { it: "Da ", en: "From " },
  to: { it: "A ", en: "To " },

  // Servizi e ordini
  myServices: { it: "I miei servizi", en: "My services" },
  myOrders: { it: "I miei ordini ai fornitori", en: "My orders to suppliers" },
  servicesIntro: {
    it: "Gli ordini dei tuoi clienti in un posto solo: confermi, il giorno dopo il servizio risulta svolto e prepari la fattura già compilata.",
    en: "Your clients' orders in one place: you confirm, the day after the service it's marked as done, and you prepare the invoice already filled in.",
  },
  ordersIntro: {
    it: "Ordini ai tuoi fornitori partner: confermati, svolti e fatturati, con le variazioni di prezzo sotto controllo.",
    en: "Orders to your partner suppliers: confirmed, carried out and invoiced, with price changes kept under control.",
  },
  tabServices: { it: "Servizi che svolgo", en: "Services I provide" },
  tabOrders: { it: "Ordini che faccio", en: "Orders I place" },
  tabInvoices: { it: "Fatture", en: "Invoices" },

  // Fatture
  invoicesIntro: {
    it: "Le fatture dei servizi svolti tra partner, collegate agli ordini. Le prepari qui, le emetti caricando l'XML sul portale dell'Agenzia delle Entrate o nel tuo programma.",
    en: "Invoices for services between partners, linked to orders. You prepare them here and issue them by uploading the XML to the Italian Revenue Agency portal or your own software.",
  },
  issuedByMe: { it: "Emesse da me", en: "Issued by me" },
  received: { it: "Ricevute", en: "Received" },
  services: { it: "Servizi", en: "Services" },
  billingSettings: { it: "Impostazioni di fatturazione", en: "Billing settings" },
  needs0065: { it: "Serve l'aggiornamento del database (migrazione 0065).", en: "A database update is needed (migration 0065)." },
  invoicedAs: { it: "In fattura come <b>{name}</b>, P. IVA {vat} (dal ", en: "Invoiced as <b>{name}</b>, VAT no. {vat} (from your " },
  profileLink: { it: "profilo", en: "profile" },
  completeFirst: { it: "Prima completa ", en: "First complete " },
  yourProfile: { it: "il tuo profilo", en: "your profile" },
  needVat: { it: ": servono partita IVA e sede.", en: ": you need a VAT number and registered address." },
  outsideItaly: {
    it: "La tua sede è fuori dall'Italia: Grand Route ti prepara la fattura in PDF con i dati del cliente, da emettere secondo le regole del tuo paese. Il file XML italiano non serve.",
    en: "Your business is based outside Italy: Grand Route prepares the invoice as a PDF with the client's details, to be issued under your country's rules. The Italian XML file isn't needed.",
  },

  // Statistiche
  statsIntro: {
    it: "Come stai lavorando: servizi svolti, fatturato, incassi, le agenzie che ti scelgono di più e quanto viene vista la tua vetrina.",
    en: "How your work is going: services carried out, turnover, payments received, the agencies that choose you most and how often your showcase is viewed.",
  },
  needs0070: {
    it: "Per vedere le statistiche serve l'aggiornamento del database (migrazione 0070, in Supabase → SQL Editor).",
    en: "Statistics need a database update (migration 0070, in Supabase → SQL Editor).",
  },

  // Il mio profilo
  st_bozza: { it: "Bozza", en: "Draft" },
  st_bozza_t: { it: "Completa i dati e salva per mandare il profilo in verifica.", en: "Fill in your details and save to send your profile for verification." },
  st_in_verifica: { it: "In verifica", en: "Being verified" },
  st_in_verifica_t: { it: "Stiamo controllando i dati. Quando è verificato compari nell'elenco.", en: "We're checking your details. Once verified, you'll appear in the directory." },
  st_verificato: { it: "Verificato", en: "Verified" },
  st_verificato_t: { it: "Il tuo profilo è verificato e visibile nell'elenco (se la spunta è attiva).", en: "Your profile is verified and visible in the directory (if the box is ticked)." },
  st_rifiutato: { it: "Da correggere", en: "Needs changes" },
  st_rifiutato_t: { it: "Il profilo non è stato accettato. Correggi i dati e salva: lo ricontrolliamo.", en: "Your profile wasn't approved. Correct your details and save: we'll check it again." },
  st_sospeso: { it: "Sospeso", en: "Suspended" },
  st_sospeso_t: { it: "Il profilo è sospeso. Scrivici per capire come riattivarlo.", en: "Your profile is suspended. Write to us to find out how to reactivate it." },
  myProfileTitle: { it: "Il mio profilo", en: "My profile" },
  security2fa: { it: "Sicurezza e accesso: verifica in due passaggi", en: "Security and sign-in: two-step verification" },
  privateData: {
    it: "Partita IVA, indirizzo e recapiti non compaiono nell'elenco: li usiamo per verificarti e per la fattura.",
    en: "Your VAT number, address and contact details don't appear in the directory: we use them to verify you and for invoicing.",
  },
  teamNote: { it: "Nota del team: {note}", en: "Note from our team: {note}" },
  noProfileYet: {
    it: "Non hai ancora un profilo Partner: compilalo per comparire nell'elenco dopo la verifica.",
    en: "You don't have a Partner profile yet: fill it in to appear in the directory once verified.",
  },
  needs0064: {
    it: "Per personalizzare la vetrina (copertina, foto, listini) serve l'aggiornamento del database 0064.",
    en: "Customising your showcase (cover, photos, price lists) needs database update 0064.",
  },
  showcaseLocked: { it: "Copertina, logo, foto e listini", en: "Cover, logo, photos and price lists" },
  showcaseUnlock: {
    it: "Si sbloccano appena salvi i dati dell'attività qui sotto: compila il modulo, premi <b>Salva il profilo</b> e questa sezione compare sopra.",
    en: "These unlock as soon as you save your business details below: fill in the form, press <b>Save profile</b> and this section will appear above.",
  },
  businessData: { it: "Dati dell'attività", en: "Business details" },

  // Scheda pubblica
  backToList: { it: "Torna all'elenco", en: "Back to the directory" },
  verified: { it: "Verificato", en: "Verified" },
  countriesServed: { it: "Paesi in cui opera", en: "Countries covered" },
  ratings: { it: "Valutazioni", en: "Ratings" },
  photos: { it: "Foto", en: "Photos" },
  priceLists: { it: "Listini e documenti", en: "Price lists and documents" },
  partnersOnly: { it: "Visibile solo ai partner", en: "Visible to partners only" },
  partnersOnlyNote: {
    it: "Alcuni documenti sono riservati ai partner: per vederli proponi una collaborazione.",
    en: "Some documents are reserved for partners: propose a collaboration to see them.",
  },
  availability: { it: "Disponibilità", en: "Availability" },
  availabilityNote: {
    it: "{name} la condivide con i suoi partner. Per essere sicuro, conferma sempre con una richiesta di servizio.",
    en: "{name} shares it with their partners. To be sure, always confirm with a service request.",
  },
  yourOwnProfile: { it: "Questo è il tuo profilo.", en: "This is your profile." },
  yourRating: { it: "La tua valutazione", en: "Your rating" },
  fewRatings: { it: "Poche valutazioni", en: "Few ratings" },
  noRatings: { it: "Nessuna valutazione", en: "No ratings yet" },
  inBrief: { it: "In breve", en: "At a glance" },
});
