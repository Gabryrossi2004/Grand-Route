import { defineTexts } from "@/lib/i18n/texts";

// Testi della sezione Clienti del gestionale: elenco, scheda, nuove richieste, punti fedeltà.
// Inglese: docs/i18n/GLOSSARIO-EN.md
export const CLIENTS_TEXTS = defineTexts({
  // Elenco
  clients: { it: "Clienti", en: "Clients" },
  newClientBtn: { it: "+ Nuovo cliente", en: "+ New client" },
  searchPh: { it: "Cerca per nome, email o telefono…", en: "Search by name, email or phone…" },
  noClients: { it: "Non hai ancora nessun cliente in rubrica.", en: "You don't have any clients in your address book yet." },
  addFirst: { it: "Aggiungi il primo cliente", en: "Add your first client" },
  importFirst: { it: "oppure importali da Excel o CSV", en: "or import them from Excel or CSV" },
  showingFirst: { it: "Mostro i primi {n} su {total}: usa la ricerca per trovare gli altri.", en: "Showing the first {n} of {total}: use the search to find the others." },
  noMatch: { it: "Nessun cliente corrisponde alla ricerca.", en: "No clients match your search." },

  // Nuovo cliente e scheda
  newClient: { it: "Nuovo cliente", en: "New client" },
  fullNameReq: { it: "Nome e cognome *", en: "Full name *" },
  fullName: { it: "Nome e cognome", en: "Full name" },
  email: { it: "Email", en: "Email" },
  phone: { it: "Telefono", en: "Phone" },
  notes: { it: "Note", en: "Notes" },
  creating: { it: "Creazione…", en: "Creating…" },
  createClient: { it: "Crea cliente", en: "Create client" },
  viewAsClient: { it: "Vedi come questo cliente", en: "View as this client" },
  hasAccount: { it: "Questo cliente ha già un account nell'area clienti.", en: "This client already has an account in the client area." },
  noAccount: {
    it: "Questo cliente non si è ancora registrato nell'area clienti. Quando lo farà con questa email, vedrà subito i suoi viaggi.",
    en: "This client hasn't signed up to the client area yet. When they do with this email, they'll see their trips straight away.",
  },
  saving: { it: "Salvataggio…", en: "Saving…" },
  saveChanges: { it: "Salva modifiche", en: "Save changes" },
  clientTrips: { it: "Viaggi di questo cliente", en: "This client's trips" },
  noTrips: { it: "Nessun viaggio collegato ancora.", en: "No linked trips yet." },
  removing: { it: "Rimozione…", en: "Removing…" },
  unlink: { it: "Rimuovi associazione", en: "Unlink" },
  linkExisting: { it: "Associa un viaggio esistente…", en: "Link an existing trip…" },
  linking: { it: "Associazione…", en: "Linking…" },
  link: { it: "Associa", en: "Link" },
  deleting: { it: "Eliminazione…", en: "Deleting…" },
  deleteClient: { it: "Elimina cliente", en: "Delete client" },

  // Anteprima come cliente
  backToClient: { it: "Torna alla scheda cliente", en: "Back to the client record" },
  previewA: {
    it: "Stai vedendo in anteprima, in sola lettura, esattamente cosa vede ",
    en: "You're seeing a read-only preview of exactly what ",
  },
  previewB: { it: " nella sua area clienti.", en: " sees in their client area." },
  myTrips: { it: "I miei viaggi", en: "My trips" },
  noTripsForClient: { it: "Nessun viaggio collegato a questo cliente ancora.", en: "No trips linked to this client yet." },
  readOnlyPreview: { it: "Anteprima in sola lettura", en: "Read-only preview" },

  // Nuove richieste
  newRequests: { it: "Nuove richieste ({n})", en: "New requests ({n})" },
  requestsHint: {
    it: "Amici presentati dai tuoi clienti, clienti che chiedono un preventivo e viaggiatori dalla vetrina di Grand Route (se mandano un loro itinerario, lo trovi già tra i tuoi viaggi). Una richiesta «in esclusiva» è stata mandata solo a voi: per 7 giorni il viaggiatore non può scrivere ad altre agenzie per quella destinazione; se non potete seguirlo, archiviatela e sarà libero di farlo. «Diventa cliente» crea la scheda, dà il bonus a chi ha presentato l'amico e collega il viaggio.",
    en: "Friends referred by your clients, clients asking for a quote and travellers from the Grand Route showcase (if they send their own itinerary, you'll already find it among your trips). An “exclusive” request was sent to you only: for 7 days the traveller can't contact other agencies for that destination; if you can't take it on, archive it and they'll be free to do so. “Make a client” creates the client record, gives the bonus to whoever referred the friend and links the trip.",
  },
  contacted: { it: "contattata", en: "contacted" },
  fromClientQuote: { it: "Richiesta di preventivo di un tuo cliente · ", en: "Quote request from one of your clients · " },
  fromTraveler: { it: "Viaggiatore dall'area viaggiatori · ", en: "Traveller from the travellers' area · " },
  referredBy: { it: "Presentato da {name} · ", en: "Referred by {name} · " },
  exclusiveUntil: { it: "In esclusiva per voi fino al {date}", en: "Exclusive to you until {date}" },
  onlyYouNoExcl: { it: "Per ora solo a voi (senza esclusiva)", en: "Only you for now (not exclusive)" },
  alsoOne: { it: "Mandata anche a un'altra agenzia", en: "Also sent to one other agency" },
  alsoMany: { it: "Mandata anche ad altre {n} agenzie", en: "Also sent to {n} other agencies" },
  openClient: { it: "Apri il cliente", en: "Open the client" },
  openItinerary: { it: "Apri l'itinerario", en: "Open the itinerary" },
  becomeClient: { it: "Diventa cliente", en: "Make a client" },
  markContacted: { it: "Contattata", en: "Contacted" },
  archive: { it: "Archivia", en: "Archive" },

  // Punti fedeltà
  loyaltyOffA: {
    it: "Premia i clienti fedeli con punti e offerte riservate:",
    en: "Reward loyal clients with points and exclusive offers:",
  },
  loyaltyOffLink: { it: "attiva i vantaggi per i clienti", en: "turn on client perks" },
  loyaltyPoints: { it: "Punti fedeltà", en: "Loyalty points" },
  points: { it: "punti", en: "points" },
  level: { it: " · livello «{name}»", en: " · “{name}” level" },
  toNext: { it: " · mancano {n} punti per «{name}»", en: " · {n} points to “{name}”" },
  pointsBreakdown: {
    it: "{fromPaid} dai pagamenti incassati ({paid}) e {bonus} da bonus e premi.",
    en: "{fromPaid} from payments received ({paid}) and {bonus} from bonuses and rewards.",
  },
  kind: { it: "Tipo", en: "Type" },
  addBonus: { it: "Aggiungi bonus", en: "Add bonus" },
  usePoints: { it: "Usa punti (premio)", en: "Use points (reward)" },
  pointsPh: { it: "Punti", en: "Points" },
  reasonPh: { it: "Motivo (es. ha presentato un amico)", en: "Reason (e.g. referred a friend)" },
  record: { it: "Registra", en: "Record" },
  undoConfirm: { it: "Annullare questo movimento di punti?", en: "Cancel this points entry?" },
  undo: { it: "Annulla", en: "Cancel" },
});
