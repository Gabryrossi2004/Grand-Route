import { defineTexts } from "@/lib/i18n/texts";

// Testi del briefing di Zefiro in Home (le frasi dei singoli avvisi sono in src/lib/agencyBriefing.ts)
export const BRIEFING_TEXTS = defineTexts({
  eyebrow: { it: "Briefing di {name}", en: "{name}'s briefing" },
  attention: { it: "Ecco cosa merita attenzione oggi.", en: "Here's what needs your attention today." },
  allGood: { it: "Oggi è tutto in ordine.", en: "Everything's in order today." },
  whichTrips: { it: "Che viaggi guardare", en: "Which trips to show" },
  mine: { it: "I miei viaggi", en: "My trips" },
  all: { it: "Tutti", en: "All" },
  trips: { it: "Viaggi", en: "Trips" },
  tripsEmpty: { it: "Nessuna partenza imminente o documento in sospeso.", en: "No imminent departures or outstanding documents." },
  accounts: { it: "Contabilità", en: "Accounts" },
  accountsEmpty: { it: "Nessun pagamento, fattura o variazione in sospeso.", en: "No outstanding payments, invoices or price changes." },
  urgent: { it: "{n} urgenti", en: "{n} urgent" },
  more: { it: "e altre {n} cose meno urgenti.", en: "and {n} less urgent items." },
});
