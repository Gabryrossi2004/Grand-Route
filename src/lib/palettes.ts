// Colori dell'agenzia (Impostazioni → Colori dell'agenzia), scelti dal titolare per tutto il team.
// Le classi dell'interfaccia usano colori con un nome (text-gr-primary, bg-gr-cream, border-gr-line…,
// definiti in globals.css con i valori di sempre). Un tema sostituisce quelle variabili dentro il gestionale;
// il suo colore principale si salva anche come brand_color del profilo, ed è quello che vedono i clienti
// (pagina del viaggio, area clienti, PDF). Lo sfondo vale solo per il gestionale.
// Ogni tema parte da due colori (principale e accento) e da uno sfondo; le sfumature si ricavano da lì
// e il colore principale viene scurito, se serve, finché i testi restano ben leggibili.
// Si salva nel profilo dell'agenzia, in ai_preferences: ui_palette e ui_background.

export type PaletteId =
  | "grand-route"
  | "notte"
  | "oceano"
  | "indaco"
  | "ardesia"
  | "petrolio"
  | "smeraldo"
  | "salvia"
  | "oliva"
  | "terracotta"
  | "bordeaux"
  | "prugna";
export type BackgroundId = "sabbia" | "bianco";

export type PaletteInfo = { id: PaletteId; label: string; primary: string; accent: string };

export const PALETTES: PaletteInfo[] = [
  { id: "grand-route", label: "Grand Route", primary: "#233c5e", accent: "#cda876" },
  { id: "notte", label: "Notte", primary: "#1f2633", accent: "#d9b26f" },
  { id: "oceano", label: "Oceano", primary: "#1f4e79", accent: "#5aa0d8" },
  { id: "indaco", label: "Indaco", primary: "#3b4a8c", accent: "#d4ac6a" },
  { id: "ardesia", label: "Ardesia", primary: "#3d4a5c", accent: "#c9a26b" },
  { id: "petrolio", label: "Petrolio", primary: "#2f5d62", accent: "#d9a05b" },
  { id: "smeraldo", label: "Smeraldo", primary: "#1f6b5a", accent: "#d6b36a" },
  { id: "salvia", label: "Salvia", primary: "#3f6b52", accent: "#cda876" },
  { id: "oliva", label: "Oliva", primary: "#56622e", accent: "#d2a85e" },
  { id: "terracotta", label: "Terracotta", primary: "#9a4a2e", accent: "#d8b26e" },
  { id: "bordeaux", label: "Bordeaux", primary: "#7a2e3a", accent: "#d4a96a" },
  { id: "prugna", label: "Prugna", primary: "#5b3a6b", accent: "#d4a96a" },
];

export const BACKGROUNDS: { id: BackgroundId; label: string; hint: string }[] = [
  { id: "sabbia", label: "Sabbia", hint: "Caldo, come le pagine di Grand Route" },
  { id: "bianco", label: "Bianco", hint: "Chiaro e neutro, più essenziale" },
];

// I valori di sempre (devono restare uguali a globals.css)
const DEFAULT_TOKENS: Record<string, string> = {
  primary: "#233c5e",
  "primary-dark": "#17283f",
  "primary-ink": "#1d2b40",
  "primary-strong": "#1b3050",
  "primary-soft": "#34527c",
  "primary-mid": "#333d4a",
  "primary-light": "#243f66",
  "primary-hover": "#1b2f4a",
  accent: "#cda876",
  "accent-strong": "#c58f2d",
  "accent-text": "#a87a1e",
  "accent-deep": "#8a5a12",
  "accent-soft": "#ddc8a0",
  "accent-pale": "#e4cc98",
  line: "#e6d7bb",
  cream: "#faf3e6",
  sand: "#f2e2c4",
  "sand-2": "#f1e6cf",
  paper: "#faf7ee",
  "paper-2": "#fffaf0",
  "bg-mid": "#f7efdd",
  "bg-end": "#edddb8",
  muted: "#756548",
  "muted-2": "#6b5f4a",
  "muted-3": "#a08a5e",
};

const WHITE_BACKGROUND: Record<string, string> = {
  line: "#dfe3e9",
  cream: "#f6f7f9",
  sand: "#e9edf2",
  "sand-2": "#eef1f5",
  paper: "#fafbfc",
  "paper-2": "#ffffff",
  "bg-mid": "#f2f4f7",
  "bg-end": "#e6eaf0",
  muted: "#55606e",
  "muted-2": "#5b6472",
  "muted-3": "#8a94a3",
};

// ---------- conti sui colori ----------
type Rgb = [number, number, number];
const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v: unknown): v is string => typeof v === "string" && HEX.test(v);
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
const mix = (hex: string, other: string, amount: number) => {
  const a = toRgb(hex);
  const b = toRgb(other);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as Rgb);
};
const darken = (hex: string, amount: number) => mix(hex, "#000000", amount);
const lighten = (hex: string, amount: number) => mix(hex, "#ffffff", amount);
function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Rapporto di contrasto WCAG tra due colori (1–21). */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** Scurisce il colore a piccoli passi finché il contrasto con tutti gli sfondi raggiunge la soglia. */
function readable(hex: string, against: string[], min: number) {
  let out = hex;
  for (let step = 0; step < 20 && against.some((bg) => contrast(out, bg) < min); step++) out = darken(out, 0.08);
  return out;
}

export type PaletteChoice = { palette: PaletteId; background: BackgroundId };

export function parsePaletteChoice(prefs: unknown): PaletteChoice {
  const p = prefs && typeof prefs === "object" ? (prefs as Record<string, unknown>) : {};
  const palette = PALETTES.some((x) => x.id === p.ui_palette) ? (p.ui_palette as PaletteId) : "grand-route";
  const background: BackgroundId = p.ui_background === "bianco" ? "bianco" : "sabbia";
  return { palette, background };
}

/**
 * Le variabili CSS da applicare al gestionale, oppure null se il tema è quello di sempre.
 * `adjusted` = il colore principale è stato scurito per restare leggibile.
 */
export function paletteVars(choice: PaletteChoice): { vars: Record<string, string> | null; adjusted: boolean; primary: string } {
  if (choice.palette === "grand-route" && choice.background === "sabbia") return { vars: null, adjusted: false, primary: DEFAULT_TOKENS.primary };
  const info = PALETTES.find((p) => p.id === choice.palette);
  const bg = choice.background === "bianco" ? { ...DEFAULT_TOKENS, ...WHITE_BACKGROUND } : DEFAULT_TOKENS;

  const tokens: Record<string, string> = { ...bg };
  if (choice.palette !== "grand-route" && info) {
    const wanted = info?.primary ?? DEFAULT_TOKENS.primary;
    const accent = info?.accent ?? DEFAULT_TOKENS.accent;
    // testo bianco sui pulsanti e testo colorato sugli sfondi chiari: almeno 4,5:1
    const primary = readable(wanted, ["#ffffff", bg.cream, bg.sand], 4.5);
    Object.assign(tokens, {
      primary,
      "primary-dark": darken(primary, 0.34),
      "primary-ink": darken(primary, 0.22),
      "primary-strong": darken(primary, 0.14),
      "primary-soft": lighten(primary, 0.16),
      "primary-mid": mix(darken(primary, 0.1), "#3d4248", 0.5),
      "primary-light": lighten(primary, 0.05),
      "primary-hover": darken(primary, 0.21),
      accent,
      "accent-strong": readable(darken(accent, 0.1), [bg.cream], 2.2),
      "accent-text": readable(darken(accent, 0.22), [bg.cream, "#ffffff"], 3.3),
      "accent-deep": readable(darken(accent, 0.38), [bg.cream, "#ffffff"], 4.5),
      "accent-soft": lighten(accent, 0.35),
      "accent-pale": lighten(accent, 0.28),
    });
    return { vars: toVars(tokens), adjusted: primary.toLowerCase() !== wanted.toLowerCase(), primary };
  }
  return { vars: toVars(tokens), adjusted: false, primary: DEFAULT_TOKENS.primary };
}

function toVars(tokens: Record<string, string>) {
  return Object.fromEntries(Object.entries(tokens).map(([k, v]) => [`--color-gr-${k}`, v]));
}
