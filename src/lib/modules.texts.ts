import { defineTexts } from "@/lib/i18n/texts";

// Nomi e descrizioni delle funzioni del gestionale (lib/modules.ts) e delle scelte rapide.
// Le etichette italiane in lib/modules.ts restano come riferimento. Inglese: docs/i18n/GLOSSARIO-EN.md
export const MODULES_TEXTS = defineTexts({
  mod_operativo: { it: "Operativo e riconferme", en: "Operations and reconfirmations" },
  mod_operativo_d: {
    it: "Scheda giorno per giorno dei servizi a destinazione e riconferme ai fornitori, servizio per servizio.",
    en: "Day-by-day sheet of services at the destination and reconfirmations with suppliers, service by service.",
  },
  mod_partner: { it: "Rete Partner", en: "Partner Network" },
  mod_partner_d: {
    it: "Fornitori e agenzie verificati: ordini di servizio, fatture ricevute e posta con i partner.",
    en: "Verified suppliers and agencies: service orders, invoices received and mail with partners.",
  },
  mod_fornitori: { it: "Rubrica dei fornitori", en: "Supplier directory" },
  mod_fornitori_d: {
    it: "I tuoi fornitori con contatti, servizi e note, da collegare ai viaggi.",
    en: "Your suppliers with contacts, services and notes, to link to trips.",
  },
  mod_atlante: { it: "Atlante", en: "Atlas" },
  mod_atlante_d: { it: "Schede paese, guide e mappamondo dei viaggi.", en: "Country sheets, guides and the trips globe." },
  mod_libreria: { it: "Libreria", en: "Library" },
  mod_libreria_d: {
    it: "Attività, itinerari e stili salvati da riusare nei viaggi nuovi.",
    en: "Saved activities, itineraries and styles to reuse in new trips.",
  },
  mod_community: { it: "Bacheca della Community", en: "Community board" },
  mod_community_d: { it: "Domande, recensioni e gruppi tra agenzie.", en: "Questions, reviews and groups between agencies." },
  preset_agenzia: { it: "Agenzia di viaggi", en: "Travel agency" },
  preset_agenzia_d: {
    it: "Vendi pacchetti dei tour operator e viaggi su misura. Di solito non riconfermi i servizi uno per uno: niente scheda Operativo, e gli itinerari dei viaggi nuovi sono per giornata intera.",
    en: "You sell tour operator packages and tailor-made trips. You don't usually reconfirm services one by one: no Operations sheet, and new trips' itineraries are by whole day.",
  },
  preset_tour_operator: { it: "Tour operator", en: "Tour operator" },
  preset_tour_operator_d: {
    it: "Costruisci i viaggi servizio per servizio e li segui a destinazione: Operativo con le riconferme, ordini ai fornitori, itinerari per attività. Tutte le funzioni accese.",
    en: "You build trips service by service and follow them at the destination: Operations with reconfirmations, orders to suppliers, itineraries by activity. All features on.",
  },
  // Avviso «funzione spenta»
  thisFeature: { it: "Questa funzione", en: "This feature" },
  isOff: {
    it: " è spenta per la tua agenzia: non compare nel menu, ma i dati sono tutti qui.",
    en: " is turned off for your agency: it isn't in the menu, but all the data is still here.",
  },
  turnOnAgain: { it: "Riaccendila nelle Impostazioni", en: "Turn it back on in Settings" },
  // Sezioni riservate
  comingTitle: { it: "In arrivo per i collaboratori", en: "Coming soon for team members" },
  comingText: {
    it: "Questa sezione per ora la usa solo chi ha aperto l'account dell'agenzia.",
    en: "For now, only the person who opened the agency account uses this section.",
  },
  home: { it: "Home", en: "Home" },
  backHome: { it: "Torna alla Home", en: "Back to Home" },
  ownerOnlyTitle: { it: "Riservato al titolare", en: "Owner only" },
  ownerOnlyText: {
    it: "Questa sezione la vede solo il titolare dell'agenzia. Se ti serve, chiedi a lui di darti il ruolo di titolare.",
    en: "Only the agency owner can see this section. If you need it, ask them to give you the owner role.",
  },
  accountOpenerTitle: { it: "Riservato a chi ha aperto l'account", en: "Only for whoever opened the account" },
  accountOpenerInvites: {
    it: "Gli inviti con sconto sul piano li gestisce chi ha aperto l'account dell'agenzia.",
    en: "Invitations with a plan discount are managed by whoever opened the agency account.",
  },
  internalTitle: { it: "Interni e smistamento", en: "Internal staff and assignment" },
  internalOwner: {
    it: "Servono un account aziendale e almeno un collega. Si parte da Account → Team.",
    en: "You need a company account and at least one colleague. Start from Account → Team.",
  },
  internalMember: { it: "Questa pagina c'è quando l'agenzia lavora con un team.", en: "This page is available when the agency works as a team." },
  auditTitle: { it: "Registro delle modifiche", en: "Change log" },
  auditNeedsTeam: {
    it: "Il registro c'è con un account aziendale e almeno un collega. Si parte da Account → Team.",
    en: "The change log is available with a company account and at least one colleague. Start from Account → Team.",
  },
});

export type ComingSoonKind = "coming" | "ownerOnly" | "accountOpenerInvites" | "internalOwner" | "internalMember" | "auditNeedsTeam";
