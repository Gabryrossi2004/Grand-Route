import type { Lang, Vars } from "./index";

// Testi del gestionale (agenzie, tour operator, fornitori) in italiano e inglese.
// Ogni pagina o componente tiene i suoi testi in un file accanto (es. DashboardNav.texts.ts), così:
//  - ogni frase ha sempre le due lingue (TypeScript non accetta una voce senza «en»);
//  - nel telefono/browser arrivano solo i testi della pagina aperta, non tutto il dizionario.
// L'inglese segue il glossario in docs/i18n/GLOSSARIO-EN.md (inglese britannico, termini del turismo).
// {nome} è un segnaposto: t("benvenuto", { nome: "Laura" }).

export type TextEntry = { it: string; en: string };
export type Texts = Record<string, TextEntry>;

export function defineTexts<const T extends Texts>(texts: T): T {
  return texts;
}

export function fill(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
}

export type TFn<T extends Texts> = (key: keyof T & string, vars?: Vars) => string;

export function makeT<T extends Texts>(texts: T, lang: Lang): TFn<T> {
  return (key, vars) => fill(texts[key]?.[lang] ?? texts[key]?.it ?? key, vars);
}
