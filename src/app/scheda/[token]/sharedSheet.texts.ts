import { defineTexts } from "@/lib/i18n/texts";

export const SHARED_SHEET_TEXTS = defineTexts({
  meta: { it: "Scheda paese", en: "Country guide" },
  agency: { it: "Agenzia", en: "Agency" },
  agencyFallback: { it: "La tua agenzia di viaggi", en: "Your travel agency" },
  print: { it: "Stampa / PDF", en: "Print / PDF" },
  note: {
    it: "Informazioni di carattere generale: prima della partenza verifica sempre documenti, requisiti di ingresso e indicazioni di sicurezza su viaggiaresicuri.it.",
    en: "General information, written for travellers leaving from Italy with an Italian passport: before you leave, always check documents, entry requirements and safety advice on your government’s official travel website.",
  },
});
