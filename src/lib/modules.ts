import { parseMode, type ItineraryMode } from "@/lib/itineraryMode";

// Funzioni del gestionale che l'agenzia (o il tour operator) può accendere e spegnere da
// Impostazioni → Funzioni del gestionale. Al primo accesso sono tutte accese.
// Spegnere una funzione la toglie dal menu, dalla Home e dal giro guidato: i dati restano e la
// pagina si apre ancora dai link (email, notifiche), con un avviso per riaccenderla.
// La scelta è dell'agenzia (la fa un titolare) e vale per tutto il team.
// Si salva nel profilo dell'agenzia, in ai_preferences: modules_off (elenco separato da virgole)
// e itinerary_default ("activities" | "days", per i viaggi nuovi).

export type ModuleId = "operativo" | "partner" | "fornitori" | "atlante" | "libreria" | "community";

export type ModuleInfo = {
  id: ModuleId;
  label: string;
  description: string;
  // Pagine della funzione: le voci del menu con questi indirizzi spariscono quando è spenta
  hrefs: string[];
};

export const MODULES: ModuleInfo[] = [
  {
    id: "operativo",
    label: "Operativo e riconferme",
    description: "Scheda giorno per giorno dei servizi a destinazione e riconferme ai fornitori, servizio per servizio.",
    hrefs: ["/dashboard/operativo"],
  },
  {
    id: "partner",
    label: "Rete Partner",
    description: "Fornitori e agenzie verificati: ordini di servizio, fatture ricevute e posta con i partner.",
    hrefs: ["/rete", "/dashboard/posta", "/dashboard/ordini"],
  },
  {
    id: "fornitori",
    label: "Rubrica dei fornitori",
    description: "I tuoi fornitori con contatti, servizi e note, da collegare ai viaggi.",
    hrefs: ["/dashboard/suppliers"],
  },
  {
    id: "atlante",
    label: "Atlante",
    description: "Schede paese, guide e mappamondo dei viaggi.",
    hrefs: ["/dashboard/mappamondo"],
  },
  {
    id: "libreria",
    label: "Libreria",
    description: "Attività, itinerari e stili salvati da riusare nei viaggi nuovi.",
    hrefs: ["/dashboard/library"],
  },
  {
    id: "community",
    label: "Bacheca della Community",
    description: "Domande, recensioni e gruppi tra agenzie.",
    hrefs: ["/dashboard/community"],
  },
];

const IDS = new Set<string>(MODULES.map((m) => m.id));

export type ModulePreset = {
  id: "agenzia" | "tour_operator";
  label: string;
  description: string;
  off: ModuleId[];
  itinerary: ItineraryMode;
};

// Scelte rapide: segnano le caselle, poi si può cambiare tutto a mano prima di salvare
export const PRESETS: ModulePreset[] = [
  {
    id: "agenzia",
    label: "Agenzia di viaggi",
    description:
      "Vendi pacchetti dei tour operator e viaggi su misura. Di solito non riconfermi i servizi uno per uno: niente scheda Operativo, e gli itinerari dei viaggi nuovi sono per giornata intera.",
    off: ["operativo"],
    itinerary: "days",
  },
  {
    id: "tour_operator",
    label: "Tour operator",
    description:
      "Costruisci i viaggi servizio per servizio e li segui a destinazione: Operativo con le riconferme, ordini ai fornitori, itinerari per attività. Tutte le funzioni accese.",
    off: [],
    itinerary: "activities",
  },
];

type Prefs = Record<string, unknown> | null | undefined;

const asPrefs = (prefs: unknown): Record<string, unknown> => (prefs && typeof prefs === "object" ? (prefs as Record<string, unknown>) : {});

/** Funzioni spente dall'agenzia (vuoto = tutte accese, come al primo accesso). */
export function modulesOff(prefs: Prefs | unknown): ModuleId[] {
  const raw = asPrefs(prefs).modules_off;
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is ModuleId => IDS.has(s));
}

export function isModuleOn(prefs: Prefs | unknown, id: ModuleId): boolean {
  return !modulesOff(prefs).includes(id);
}

/** Indirizzi delle pagine delle funzioni spente (per il menu e il giro guidato). */
export function hiddenModuleHrefs(prefs: Prefs | unknown): string[] {
  const off = new Set(modulesOff(prefs));
  return MODULES.filter((m) => off.has(m.id)).flatMap((m) => m.hrefs);
}

/** La funzione a cui appartiene una pagina (o null se la pagina è sempre presente). */
export function moduleOfPath(pathname: string): ModuleInfo | null {
  return MODULES.find((m) => m.hrefs.some((h) => pathname === h || pathname.startsWith(`${h}/`))) ?? null;
}

/** Come si organizzano di solito gli itinerari dei viaggi nuovi (si può sempre cambiare viaggio per viaggio). */
export function defaultItineraryMode(prefs: Prefs | unknown): ItineraryMode {
  return parseMode(asPrefs(prefs).itinerary_default);
}

/** Valori da salvare in ai_preferences (stringhe, come le altre preferenze). */
export function serializeModules(off: string[], itinerary: ItineraryMode): { modules_off: string; itinerary_default: ItineraryMode } {
  const clean = [...new Set(off.filter((s) => IDS.has(s)))];
  return { modules_off: clean.join(","), itinerary_default: itinerary };
}
