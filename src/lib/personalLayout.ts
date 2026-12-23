// Scelte personali del gestionale (Impostazioni → Il tuo gestionale): le fa ogni persona per sé,
// come la dimensione del carattere. Si salvano nel proprio profilo, in ai_preferences:
//   ui_density   "normale" | "compatta"     (vista compatta: meno spazio vuoto, più righe per schermata)
//   ui_menu      "viaggi,home,clienti…"      (ordine delle voci del menu in alto; Account resta sempre in fondo)
//   ui_start     "/dashboard/trips"          (la pagina che si apre dopo l'accesso)
//   ui_lang      "it" | "en"                 (lingua del gestionale; vale anche il cookie gr_lang, rimesso a ogni accesso)
// Per chi ha creato l'agenzia il proprio profilo è anche quello dell'agenzia: le chiavi sono diverse da quelle
// dell'agenzia (modules_off, ui_palette…) e i colleghi leggono queste dal loro profilo, quindi non si mescolano.

export type Density = "normale" | "compatta";

/** Le voci del menu in alto che si possono spostare (la chiave è l'id della voce in DashboardNav; i nomi sono nei testi). */
export const MENU_ENTRIES = [
  { key: "home", label: "Home" },
  { key: "viaggi", label: "Viaggi" },
  { key: "operativo", label: "Operativo" },
  { key: "messaggi", label: "Messaggi" },
  { key: "anagrafiche", label: "Anagrafiche" },
  { key: "risorse", label: "Risorse" },
  { key: "community", label: "Community" },
] as const;
export type MenuKey = (typeof MENU_ENTRIES)[number]["key"];
export const DEFAULT_MENU: MenuKey[] = MENU_ENTRIES.map((e) => e.key);

/** Le pagine da cui si può partire dopo l'accesso. */
export const START_PAGES = [
  { href: "/dashboard", label: "Home (panoramica)" },
  { href: "/dashboard/trips", label: "Viaggi" },
  { href: "/dashboard/preventivi", label: "Preventivi" },
  { href: "/dashboard/operativo", label: "Operativo" },
  { href: "/dashboard/messages", label: "Messaggi dei clienti" },
  { href: "/dashboard/clients", label: "Clienti" },
  { href: "/dashboard/posta", label: "Posta con i partner" },
] as const;

export type PersonalLayout = { density: Density; menu: MenuKey[]; start: string; lang: "it" | "en" | null };

function prefsOf(prefs: unknown): Record<string, unknown> {
  return prefs && typeof prefs === "object" ? (prefs as Record<string, unknown>) : {};
}

/** Ordine valido e completo: tiene l'ordine salvato e aggiunge in fondo le voci nuove o mancanti. */
export function normalizeMenu(raw: unknown): MenuKey[] {
  const wanted = (typeof raw === "string" ? raw.split(",") : Array.isArray(raw) ? raw : []).map((v) => String(v).trim());
  const valid = wanted.filter((k, i): k is MenuKey => DEFAULT_MENU.includes(k as MenuKey) && wanted.indexOf(k) === i);
  return [...valid, ...DEFAULT_MENU.filter((k) => !valid.includes(k))];
}

export function parsePersonalLayout(prefs: unknown): PersonalLayout {
  const p = prefsOf(prefs);
  const start = START_PAGES.some((s) => s.href === p.ui_start) ? (p.ui_start as string) : "/dashboard";
  const lang = p.ui_lang === "it" || p.ui_lang === "en" ? p.ui_lang : null;
  return { density: p.ui_density === "compatta" ? "compatta" : "normale", menu: normalizeMenu(p.ui_menu), start, lang };
}

export function serializePersonalLayout(layout: { density: string; menu: unknown; start: string }) {
  const menu = normalizeMenu(layout.menu);
  return {
    ui_density: layout.density === "compatta" ? "compatta" : "normale",
    // l'ordine di sempre non si salva: così, se un giorno aggiungiamo voci, arrivano al loro posto
    ui_menu: menu.join(",") === DEFAULT_MENU.join(",") ? "" : menu.join(","),
    ui_start: START_PAGES.some((s) => s.href === layout.start) ? layout.start : "/dashboard",
  };
}
