import { defineTexts } from "@/lib/i18n/texts";

// Budget del cliente e totale della pratica (scheda del viaggio e Nuovo viaggio). Inglese: docs/i18n/GLOSSARIO-EN.md
export const MONEY_TEXTS = defineTexts({
  title: { it: "Budget e totale", en: "Budget and total" },
  // etichette sulla scheda chiusa
  chipTotal: { it: "Totale {amount}", en: "Total {amount}" },
  chipBudget: { it: "Budget {amount}", en: "Budget {amount}" },
  chipOver: { it: "oltre il budget di {amount}", en: "over budget by {amount}" },
  // budget
  budget: { it: "Budget del cliente (€)", en: "Client’s budget (€)" },
  budgetFor: { it: "Il budget è", en: "The budget is" },
  inTotal: { it: "in tutto", en: "in total" },
  perPerson: { it: "a persona", en: "per person" },
  people: { it: "Persone", en: "People" },
  budgetAll: { it: "{amount} in tutto", en: "{amount} in total" },
  // conto
  figures: { it: "Totale della pratica", en: "Booking total" },
  net: { it: "Netto (€)", en: "Net (€)" },
  netHint: { it: "quanto costa a te", en: "what it costs you" },
  pct: { it: "Commissione (%)", en: "Commission (%)" },
  pctHint: { it: "sul lordo", en: "on the gross" },
  gross: { it: "Lordo (€)", en: "Gross (€)" },
  grossHint: { it: "il totale per il cliente", en: "the client’s total" },
  help: { it: "Scrivi due di questi numeri: il terzo si calcola da solo (in corsivo).", en: "Enter two of these numbers and the third is worked out for you (in italics)." },
  commission: { it: "La tua commissione: {amount}", en: "Your commission: {amount}" },
  left: { it: "Restano {amount} rispetto al budget.", en: "{amount} left within the budget." },
  exact: { it: "Il totale è uguale al budget.", en: "The total matches the budget." },
  over: { it: "Il totale supera il budget di {amount}.", en: "The total is over budget by {amount}." },
  // servizi
  services: { it: "Dai servizi e fornitori di questo viaggio: {figures}.", en: "From this trip’s services and suppliers: {figures}." },
  servicesNet: { it: "netto {amount}", en: "net {amount}" },
  servicesGross: { it: "vendita {amount}", en: "selling price {amount}" },
  useServices: { it: "Usa queste cifre", en: "Use these figures" },
  // cliente
  client: { it: "Cosa vede il cliente", en: "What the client sees" },
  mode_nessuno: { it: "Nessun prezzo", en: "No price" },
  mode_lordo: { it: "Solo il totale", en: "Only the total" },
  mode_commissioni: { it: "Costo e commissione separati", en: "Cost and commission listed separately" },
  private: { it: "Budget e netto restano interni: il cliente non li vede.", en: "The budget and the net stay internal: the client doesn’t see them." },
  privateSplit: { it: "Il budget resta interno. Il cliente vede costo {net}, commissione {commission} e totale {gross}.", en: "The budget stays internal. The client sees cost {net}, commission {commission} and total {gross}." },
  privateAll: { it: "Tutte queste cifre restano interne: il cliente non le vede.", en: "All these figures stay internal: the client doesn’t see them." },
  missing: { it: "Mancano le cifre: per ora il cliente non vede nessun prezzo.", en: "Some figures are missing: for now the client doesn’t see any price." },
  notReady: { it: "Budget e cifre interne non sono ancora attivi: serve l’aggiornamento del database (SQL 0114).", en: "The budget and internal figures aren’t active yet: the database needs updating (SQL 0114)." },
  save: { it: "Salva", en: "Save" },
  saving: { it: "Salvataggio…", en: "Saving…" },
  saved: { it: "Salvato", en: "Saved" },
  offline: { it: "Non sono riuscito a salvare. Controlla la connessione e riprova.", en: "I couldn’t save. Check your connection and try again." },
});
