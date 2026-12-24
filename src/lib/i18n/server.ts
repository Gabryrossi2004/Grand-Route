import { cookies, headers } from "next/headers";
import { makeT, type Texts } from "./texts";
import { LANGUAGE_SWITCH_ENABLED, LANG_COOKIE, PRO_ENGLISH_ENABLED, langFromAcceptLanguage, localeFor, normalizeLang, translate, type Lang, type TKey, type Vars } from "./index";

// Lingua dell'area clienti, scelta dal visitatore: prima il cookie, poi la lingua del browser.
export async function getLang(): Promise<Lang> {
  if (!LANGUAGE_SWITCH_ENABLED) return "it";
  const saved = normalizeLang((await cookies()).get(LANG_COOKIE)?.value);
  if (saved) return saved;
  return langFromAcceptLanguage((await headers()).get("accept-language"));
}

export async function getT() {
  const lang = await getLang();
  return { lang, locale: localeFor(lang), t: (key: TKey, vars?: Vars) => translate(lang, key, vars) };
}

/** Testi di una pagina dell'area clienti lato server: come getProTexts, ma segue l'interruttore dell'area clienti. */
export async function getTexts<T extends Texts>(texts: T) {
  const lang = await getLang();
  return { lang, locale: localeFor(lang), t: makeT(texts, lang) };
}

// Lingua del gestionale (agenzie, tour operator, fornitori) e dell'area viaggiatori: la scelta personale salvata nel cookie
// (Impostazioni → Il tuo gestionale → Lingua, ripristinata a ogni accesso), altrimenti la lingua del browser.
export async function getProLang(): Promise<Lang> {
  if (!PRO_ENGLISH_ENABLED) return "it";
  const saved = normalizeLang((await cookies()).get(LANG_COOKIE)?.value);
  if (saved) return saved;
  return langFromAcceptLanguage((await headers()).get("accept-language"));
}

/** Come getT, ma nella lingua scelta dal visitatore anche se l'inglese dell'area clienti fosse spento: per l'accesso, comune a clienti e viaggiatori. */
export async function getProT() {
  const lang = await getProLang();
  return { lang, locale: localeFor(lang), t: (key: TKey, vars?: Vars) => translate(lang, key, vars) };
}

/** Testi di una pagina del gestionale lato server: const { t, lang, locale } = await getProTexts(TEXTS). */
export async function getProTexts<T extends Texts>(texts: T) {
  const lang = await getProLang();
  return { lang, locale: localeFor(lang), t: makeT(texts, lang) };
}
