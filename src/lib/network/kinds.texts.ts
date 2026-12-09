import { defineTexts, makeT } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";
import { isBusinessKind } from "@/lib/network/kinds";

// Nomi e descrizioni dei tipi di attività della Rete Partner (lib/network/kinds.ts).
// Inglese: docs/i18n/GLOSSARIO-EN.md
export const KINDS_TEXTS = defineTexts({
  kind_agenzia: { it: "Agenzia di viaggi", en: "Travel agency" },
  kind_tour_operator: { it: "Tour operator", en: "Tour operator" },
  kind_dmc: { it: "Agenzia locale (DMC)", en: "Local agency (DMC)" },
  kind_autista: { it: "Trasporti", en: "Transport" },
  kind_barche: { it: "Barche e mare", en: "Boats and sea" },
  kind_cibo_vino: { it: "Cibo e vino", en: "Food and wine" },
  kind_natura_sport: { it: "Natura e sport", en: "Nature and sport" },
  kind_cultura: { it: "Cultura e artigianato", en: "Culture and crafts" },
  kind_guida: { it: "Guide e accompagnatori", en: "Guides and tour leaders" },
  kind_struttura: { it: "Dove stare e mangiare", en: "Where to stay and eat" },
  kind_servizi: { it: "Foto e assistenza ai viaggiatori", en: "Photography and traveller assistance" },
  kind_esperienze: { it: "Esperienze (altre)", en: "Experiences (other)" },
  kind_altro: { it: "Altro fornitore", en: "Other supplier" },
  short_agenzia: { it: "Vendi viaggi ai clienti finali", en: "You sell trips to end clients" },
  short_tour_operator: { it: "Costruisci pacchetti e li vendi alle agenzie", en: "You build packages and sell them to agencies" },
  short_dmc: {
    it: "Organizzi i servizi sul posto per conto di agenzie e tour operator",
    en: "You organise services on the ground for agencies and tour operators",
  },
  short_autista: {
    it: "Transfer, noleggio con conducente, bus, noleggio di auto, moto e bici",
    en: "Transfers, chauffeur service, coaches, car, motorbike and bike hire",
  },
  short_barche: {
    it: "Noleggio con o senza skipper, charter, gite in barca, taxi boat",
    en: "Hire with or without a skipper, charters, boat trips, water taxis",
  },
  short_cibo_vino: {
    it: "Cantine, tartufo, cooking class, chef privati, caseifici, food tour",
    en: "Wineries, truffles, cooking classes, private chefs, dairies, food tours",
  },
  short_natura_sport: {
    it: "Escursioni a piedi, bici, cavallo, canyoning, kayak, safari",
    en: "Hiking, cycling, horse riding, canyoning, kayaking, safaris",
  },
  short_cultura: {
    it: "Botteghe artigiane, laboratori con lezione, musei e siti per gruppi",
    en: "Craft workshops, hands-on classes, museums and sites for groups",
  },
  short_guida: { it: "Guide turistiche, tour leader, interpreti", en: "Tour guides, tour leaders, interpreters" },
  short_struttura: {
    it: "Hotel, agriturismi, glamping, rifugi, ristoranti per gruppi, enoteche",
    en: "Hotels, farm stays, glamping, mountain huts, restaurants for groups, wine bars",
  },
  short_servizi: { it: "Fotografi, videomaker, assistenza in aeroporto", en: "Photographers, videographers, airport assistance" },
  short_esperienze: { it: "Altre esperienze e attività", en: "Other experiences and activities" },
  short_altro: { it: "Un altro servizio per i viaggiatori", en: "Another service for travellers" },
  group_sell: { it: "Vendo viaggi", en: "I sell trips" },
  group_services: { it: "Offro servizi ai viaggiatori", en: "I offer services to travellers" },
  professional: { it: "Professionista", en: "Professional" },
});

/** Nome del tipo di attività nella lingua scelta (come kindLabel, ma tradotto). */
export function kindLabelIn(k: string | null | undefined, lang: Lang): string {
  const t = makeT(KINDS_TEXTS, lang);
  return k && isBusinessKind(k) ? t(`kind_${k}` as const) : t("professional");
}
