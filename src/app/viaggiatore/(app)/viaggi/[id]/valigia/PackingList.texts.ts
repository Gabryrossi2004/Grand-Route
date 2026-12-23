import { defineTexts } from "@/lib/i18n/texts";

export const PACKING_TEXTS = defineTexts({
  notReady: {
    it: "Per usare la valigia serve l'aggiornamento del database (migrazione 0059, Supabase → SQL Editor).",
    en: "The packing list needs the database update (migration 0059, Supabase → SQL Editor).",
  },
  goodToKnow: { it: "Da sapere per {country}", en: "Good to know for {country}" },
  plugs: { it: "Prese:", en: "Plugs:" },
  documents: { it: "Documenti:", en: "Documents:" },
  currency: { it: "Moneta:", en: "Currency:" },
  timezone: { it: "Fuso:", en: "Time zone:" },
  // le schede dei paesi parlano a chi parte dall'Italia: in inglese va detto, le regole cambiano con il passaporto
  factsNote: {
    it: "Informazioni generali della libreria Grand Route: controlla sempre le regole aggiornate su viaggiaresicuri.it.",
    en: "General information from the Grand Route library, written for travellers leaving from Italy with an Italian passport: always check the current rules for your own passport with your country’s official travel advice.",
  },
  ideasTitle: { it: "Idee per la valigia", en: "Packing ideas" },
  ideasText: {
    it: "Che viaggio è? Scegli e aggiungo le cose utili (puoi toglierle dopo). Le quantità seguono i {days} giorni del viaggio.",
    en: "What kind of trip is it? Choose and I’ll add the useful things (you can remove them later). Quantities are based on your trip length, in days: {days}.",
  },
  preparing: { it: "Preparo la lista…", en: "Preparing your list…" },
  createList: { it: "Crea la lista", en: "Create the list" },
  addIdeas: { it: "Aggiungi le idee alla lista", en: "Add the ideas to the list" },
  packed: { it: "Preparato: <b>{done}</b> su {total}", en: "Packed: <b>{done}</b> of {total}" },
  uncheck: { it: "Togli tutte le spunte", en: "Untick everything" },
  remove: { it: "Elimina {item}", en: "Remove {item}" },
  addPh: { it: "Aggiungi una cosa (es. Binocolo)", en: "Add something (e.g. Binoculars)" },
  category: { it: "Categoria", en: "Category" },
  add: { it: "Aggiungi", en: "Add" },
});
