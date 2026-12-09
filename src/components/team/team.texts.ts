import { defineTexts } from "@/lib/i18n/texts";

// Team, Interni e smistamento, Registro delle modifiche
export const TEAM_TEXTS = defineTexts({
  // Team
  settings: { it: "Impostazioni", en: "Settings" },
  companyAccount: { it: "Account aziendale", en: "Company account" },
  team: { it: "Team", en: "Team" },
  teamIntro: {
    it: "Tutti i colleghi vedono e modificano i viaggi, i clienti, i fornitori e i pagamenti dell'agenzia. I titolari gestiscono anche il team, le impostazioni e il piano.",
    en: "Every colleague can see and edit the agency's trips, clients, suppliers and payments. Owners also manage the team, the settings and the plan.",
  },
  needs0075: {
    it: "Per il team serve l'aggiornamento del database (migrazione 0075, in Supabase → SQL Editor).",
    en: "The team needs a database update (migration 0075, in Supabase → SQL Editor).",
  },
  whoIsIn: { it: "Chi fa parte del team", en: "Who's in the team" },
  founder: { it: "Fondatore", en: "Founder" },
  colleague: { it: "Collega", en: "Colleague" },
  you: { it: "(tu)", en: "(you)" },
  ownerOpened: { it: "Titolare · ha aperto l'account", en: "Owner · opened the account" },
  inTeamSince: { it: "nel team dal {date}", en: "in the team since {date}" },
  noColleagues: { it: "Ancora nessun collega: invitalo qui sotto.", en: "No colleagues yet: invite one below." },
  interniTitle: { it: "Interni e smistamento", en: "Extensions and routing" },
  interniLink: {
    it: "Reparti, numero interno, ferie con sostituto e chi riceve riconferme, ordini e fatture.",
    en: "Departments, extension numbers, holidays with cover, and who receives reconfirmations, orders and invoices.",
  },
  auditTitle: { it: "Registro delle modifiche", en: "Change log" },
  auditLink: { it: "Chi ha cambiato cosa e quando: viaggi, servizi, pagamenti, clienti e altro.", en: "Who changed what and when: trips, services, payments, clients and more." },
  inviteColleague: { it: "Invita un collega", en: "Invite a colleague" },
  pendingInvites: { it: "Inviti in attesa", en: "Pending invitations" },
  expiresOn: { it: "scade il {date}", en: "expires on {date}" },

  // Invito
  colleagueEmail: { it: "Email del collega", en: "Colleague's email" },
  emailPh: { it: "nome@agenzia.it", en: "name@agency.co.uk" },
  role: { it: "Ruolo", en: "Role" },
  sending: { it: "Invio…", en: "Sending…" },
  invite: { it: "Invita", en: "Invite" },
  inviteReady: { it: "Invito pronto per {email}.", en: "Invitation ready for {email}." },
  emailSent: { it: "Gli abbiamo mandato un'email.", en: "We've sent them an email." },
  emailNotSent: { it: "L'email non è partita: mandagli tu il link qui sotto.", en: "The email didn't go out: send them the link below yourself." },
  copyLink: { it: "Copia il link", en: "Copy the link" },
  copyLinkPrompt: { it: "Copia il link:", en: "Copy the link:" },
  copied: { it: "Copiato!", en: "Copied!" },
  cancelInvite: { it: "Annulla invito", en: "Cancel invitation" },

  // Colleghi
  confirmLeave: { it: "Vuoi uscire dal team? Non vedrai più i dati dell'agenzia.", en: "Leave the team? You'll no longer see the agency's data." },
  confirmRemove: {
    it: "Rimuovere {name} dal team? Perde subito l'accesso; i viaggi e i dati restano all'agenzia.",
    en: "Remove {name} from the team? They lose access straight away; trips and data stay with the agency.",
  },
  roleOf: { it: "Ruolo di {name}", en: "{name}'s role" },
  leave: { it: "Esci", en: "Leave" },
  remove: { it: "Rimuovi", en: "Remove" },

  // Interni
  home: { it: "Home", en: "Home" },
  interniIntro: {
    it: "Ogni persona ha il suo interno: ruolo, reparto e numero breve. Chi è «contattabile» può essere scelto dai partner quando scrivono all'agenzia, invece di scrivere a tutti.",
    en: "Everyone has their own extension: role, department and short number. Anyone marked “contactable” can be chosen by partners when they write to the agency, instead of writing to everyone.",
  },
  interniOwners: {
    it: " Qui sotto i titolari decidono anche dove vanno riconferme, ordini, fatture e messaggi generali.",
    en: " Below, owners also decide where reconfirmations, orders, invoices and general messages go.",
  },
  needs0078: {
    it: "Per gli interni serve l'aggiornamento del database (migrazione 0078, in Supabase → SQL Editor).",
    en: "Extensions need a database update (migration 0078, in Supabase → SQL Editor).",
  },
  dept_direzione: { it: "Direzione", en: "Management" },
  dept_booking: { it: "Booking", en: "Booking" },
  dept_operativo: { it: "Operativo", en: "Operations" },
  dept_contabilita: { it: "Contabilità", en: "Accounts" },
  saved: { it: "Salvato.", en: "Saved." },
  holidayCleared: { it: "Ferie tolte.", en: "Holiday removed." },
  holidaySaved: { it: "Ferie salvate: in quei giorni i messaggi vanno al sostituto.", en: "Holiday saved: on those days messages go to the cover." },
  jobTitle: { it: "Ruolo in agenzia", en: "Job title" },
  jobTitlePh: { it: "es. Responsabile booking", en: "e.g. Head of booking" },
  department: { it: "Reparto", en: "Department" },
  fromRole: { it: "{dept} (dal ruolo)", en: "{dept} (from role)" },
  extension: { it: "Interno", en: "Extension" },
  extensionPh: { it: "es. 21", en: "e.g. 21" },
  contactable: { it: "Contattabile dai partner.", en: "Contactable by partners." },
  contactableHint: { it: "Il partner può scegliere questa persona scrivendo all'agenzia.", en: "Partners can choose this person when writing to the agency." },
  save: { it: "Salva", en: "Save" },
  holidayTitle: { it: "Ferie e sostituto", en: "Holiday and cover" },
  holidayHint: {
    it: "Nei giorni indicati le conversazioni nuove e gli avvisi vanno al sostituto, che vede anche quelle già aperte di chi sostituisce.",
    en: "On the days set, new conversations and alerts go to the cover, who also sees the open conversations of the person they're covering.",
  },
  from: { it: "Dal", en: "From" },
  until: { it: "Al", en: "To" },
  substitute: { it: "Sostituto", en: "Cover" },
  choose: { it: "Scegli…", en: "Choose…" },
  saveHoliday: { it: "Salva le ferie", en: "Save holiday" },
  clearHoliday: { it: "Togli le ferie", en: "Remove holiday" },

  // Smistamento
  routing: { it: "Smistamento", en: "Routing" },
  routingIntro: {
    it: "Chi riceve cosa quando qualcuno scrive all'agenzia. Se la persona scelta è in ferie, arriva al suo sostituto; se non c'è nessuno, ai titolari.",
    en: "Who receives what when someone writes to the agency. If the chosen person is on holiday, it goes to their cover; if there's no one, to the owners.",
  },
  generalInbox: { it: "Posta generale (la vedono i titolari)", en: "General inbox (seen by owners)" },
  aDepartment: { it: "Un reparto", en: "A department" },
  departmentX: { it: "Reparto {dept}", en: "{dept} department" },
  aPerson: { it: "Una persona", en: "A person" },
  routingSaved: { it: "Smistamento salvato.", en: "Routing saved." },
  reconfirmTitle: { it: "Riconferme dei fornitori — chi le riceve", en: "Supplier reconfirmations — who receives them" },
  modeOwn: { it: "Ognuno riceve quelle delle proprie pratiche (chi segue il viaggio)", en: "Everyone receives those for their own bookings (whoever handles the trip)" },
  modePerson: { it: "Una persona riceve tutte le riconferme (l'addetto)", en: "One person receives all reconfirmations (the designated person)" },
  whoIsDesignated: { it: "Chi è l'addetto", en: "Designated person" },
  fallbackDesignated: { it: "Addetto di ripiego, per le pratiche senza responsabile", en: "Fallback person, for bookings with no one in charge" },
  noneToOwners: { it: "Nessuno: vanno ai titolari", en: "No one: they go to the owners" },
  copyHandler: { it: "…e in copia a chi segue la pratica", en: "…and copy whoever handles the booking" },
  copyDesignated: { it: "…e in copia all'addetto", en: "…and copy the designated person" },
  chooseFirst: { it: "Scegli prima l'addetto.", en: "Choose the designated person first." },
  reconfirmHint: {
    it: "Vale per le email della sera prima e per le bozze che il fornitore invia a mano (in quel caso la stessa email va a tutte le persone interessate).",
    en: "This applies to the evening-before emails and to drafts the supplier sends by hand (in that case the same email goes to everyone involved).",
  },
  newOrders: { it: "Nuove richieste di servizio", en: "New service requests" },
  newOrdersHint: {
    it: "Di base le riceve chi segue il viaggio; questa scelta vale per quelle senza un responsabile.",
    en: "Normally whoever handles the trip receives them; this choice applies to those with no one in charge.",
  },
  invoices: { it: "Fatture e pagamenti", en: "Invoices and payments" },
  invoicesHint: {
    it: "Gli avvisi di una fattura nuova arrivano a chi scegli qui (di base, il reparto Contabilità).",
    en: "Alerts about a new invoice go to whoever you choose here (by default, the Accounts department).",
  },
  general: { it: "Messaggi generali", en: "General messages" },
  generalHint: {
    it: "Quando un partner scrive all'agenzia senza scegliere una persona o un reparto.",
    en: "When a partner writes to the agency without choosing a person or department.",
  },
  saveRouting: { it: "Salva lo Smistamento", en: "Save routing" },

  // Registro
  auditIntro: {
    it: "Chi ha cambiato cosa e quando, su viaggi, attività, servizi, pagamenti, documenti, clienti, fornitori e operativo. Dei dati personali dei clienti e dei contatti dei fornitori si registra solo quale campo è cambiato, non il valore. Le modifiche si conservano 12 mesi.",
    en: "Who changed what and when, across trips, activities, services, payments, documents, clients, suppliers and operations. For clients' personal data and suppliers' contacts only the field that changed is logged, not the value. Changes are kept for 12 months.",
  },
  needs0079: {
    it: "Per il registro serve l'aggiornamento del database (migrazione 0079, in Supabase → SQL Editor).",
    en: "The change log needs a database update (migration 0079, in Supabase → SQL Editor).",
  },
  filters: { it: "Filtri", en: "Filters" },
  everyone: { it: "Tutti", en: "Everyone" },
  everything: { it: "Tutto", en: "Everything" },
  p7: { it: "7 giorni", en: "7 days" },
  p30: { it: "30 giorni", en: "30 days" },
  p90: { it: "3 mesi", en: "3 months" },
  p365: { it: "12 mesi", en: "12 months" },
  noChanges: {
    it: "Nessuna modifica in questo periodo. Il registro parte da quando l'agenzia lavora con un team: le modifiche fatte prima non ci sono.",
    en: "No changes in this period. The log starts from when the agency began working as a team: earlier changes aren't included.",
  },
  newer: { it: "← Più recenti", en: "← Newer" },
  older: { it: "Meno recenti →", en: "Older →" },
});
