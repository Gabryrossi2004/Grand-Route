import type { Page } from "@playwright/test";
import { expect } from "./utenti";

// Per le prove del sito in inglese: apre le pagine in inglese e cerca le parole rimaste in italiano.
export const inInglese = (page: Page) => page.context().addCookies([{ name: "gr_lang", value: "en", url: process.env.E2E_SITE_URL! }]);
export const inItaliano = (page: Page) => page.context().addCookies([{ name: "gr_lang", value: "it", url: process.env.E2E_SITE_URL! }]);

// Parole che in inglese non esistono.
const ITALIANO = /(?<![\p{L}’'])(il|lo|gli|una|uno|di|del|della|dei|delle|che|chi|con|sono|questo|questa|viaggio|viaggi|giorno|giorni|aggiungi|scegli|agenzia|agenzie|paese|crea|elimina|salva|chiudi|esci|accedi|registrati|valigia|spese|foto|tutti|ancora|puoi|tuo|tua|tuoi|dell|nell|sull|oggi|domani|volo|mappa|vantaggi|punti|scrivi|riprova)(?![\p{L}])/giu;

// I testi scritti dalle persone (titoli dei viaggi, attività, condizioni dell'agenzia) non si traducono: si tolgono prima di cercare.
const SCRITTI_DA_LORO =
  /Garante per la protezione dei dati personali|Sistema di Interscambio|Viaggi Alfa|Weekend a Lisbona|Lisbona|Volo ITA Airways Roma Fiumicino – Tokyo Haneda con scalo a Francoforte|Descrizione di prova abbastanza lunga da occupare più righe, con grassetto e un elenco di cose da vedere lungo il percorso della giornata\.|Visita guidata [^\n]*|Tokyo e Asakusa|Verso Kyoto|Kyoto, templi e giardini|Nara e rientro a Kyoto|Condizioni di prova|A che ora è la colazione\?/gi;

export async function testiItaliani(page: Page) {
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  const texts = await page.evaluate(() => {
    const out = [document.title, document.body.innerText];
    for (const e of document.querySelectorAll("[aria-label], [placeholder], [title], option")) out.push(e.getAttribute("aria-label") ?? "", e.getAttribute("placeholder") ?? "", e.getAttribute("title") ?? "", e.tagName === "OPTION" ? (e.textContent ?? "") : "");
    return out.flatMap((t) => t.split("\n"));
  });
  return [...new Set(texts.map((t) => t.replace(SCRITTI_DA_LORO, "").trim()).filter((t) => t.match(ITALIANO)))];
}
