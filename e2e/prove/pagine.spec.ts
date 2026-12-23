import { readdirSync } from "node:fs";
import path from "node:path";
import { PAGINE, SENZA_PROVA } from "../pagine";
import { expect, statoDi, test, type Utente } from "../utenti";

// Apre tutte le pagine del sito, su computer e su telefono: devono rispondere, avere un titolo, non mostrare testi rotti
// («undefined», «Invalid Date»), non uscire dallo schermo di lato, e pulsanti e campi devono avere un nome per chi non vede.
for (const [chi, pagine] of Object.entries(PAGINE)) {
  test.describe(chi, () => {
    test.use({ storageState: chi === "visitatore" ? undefined : statoDi(chi as Utente) });
    for (const pagina of pagine) {
      test(pagina, async ({ page }) => {
        const answer = await page.goto(pagina);
        expect(answer?.status(), "risposta della pagina").toBeLessThan(400);
        // La pagina arriva a pezzi: si guarda solo quando il segnaposto «sto caricando» è sparito e non ci sono più richieste in corso,
        // altrimenti un errore si vedrebbe una volta sì e una no.
        await expect(page.locator("h1").first()).toBeVisible();
        await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
        await page.waitForLoadState("networkidle");
        const found = await page.evaluate(() => {
          const visible = (e: Element) => e.getBoundingClientRect().width > 0;
          const named = (e: Element) => e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.getAttribute("title") || (e as HTMLInputElement).labels?.length;
          // Testi, immagini e campi tagliati dal bordo dello schermo. Il sito nasconde ciò che esce di lato, quindi non basta
          // guardare se la pagina scorre. Non conta quello che sta in un riquadro che scorre o taglia apposta (tabelle, giostre).
          const width = document.documentElement.clientWidth;
          const cut = (e: Element) => {
            const content = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) || e.matches("img, input, select, textarea, button");
            const box = e.getBoundingClientRect();
            if (!content || !box.width || !box.height || (box.right <= width + 1 && box.left >= -1)) return false;
            if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.closest(".sr-only, [aria-hidden=true]")) return false;
            for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return false;
            return true;
          };
          const short = (e: Element) => e.outerHTML.slice(0, 160);
          return {
            fuoriSchermo: [...document.querySelectorAll("body *")].filter(cut).map(short).slice(0, 5),
            testiRotti: document.body.innerText.match(/\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date/g) ?? [],
            senzaNome: [...document.querySelectorAll("button, a[href]")]
              .filter((e) => visible(e) && !e.textContent?.trim() && !named(e) && !e.querySelector('img[alt]:not([alt=""]), svg title, [aria-label], .sr-only'))
              .map(short),
            campiSenzaEtichetta: [...document.querySelectorAll("input:not([type=hidden]), select, textarea")]
              .filter((e) => visible(e) && !named(e) && !e.getAttribute("placeholder"))
              .map(short),
          };
        });
        expect(found).toEqual({ fuoriSchermo: [], testiRotti: [], senzaNome: [], campiSenzaEtichetta: [] });
      });
    }
  });
}

// Una pagina nuova deve entrare nell'elenco, altrimenti nessuno la controlla
test("ogni pagina del sito è nell'elenco", () => {
  const app = path.join(__dirname, "../../src/app");
  const routes = readdirSync(app, { recursive: true, encoding: "utf8" })
    .filter((f) => path.basename(f) === "page.tsx")
    .map((f) => "/" + path.dirname(f).split(path.sep).filter((s) => s !== "." && !/^\(.*\)$/.test(s)).join("/"));
  const opened = Object.values(PAGINE).flat().map((p) => p.split("?")[0]);
  const matches = (route: string) => new RegExp("^" + route.replace(/\[[^\]]+\]/g, "[^/]+") + "$");
  const exact = (route: string) => (route.includes("[") ? opened.filter((p) => !routes.includes(p)).some((p) => matches(route).test(p)) : opened.includes(route));
  expect(routes.filter((r) => !exact(r) && !(r in SENZA_PROVA)), "aggiungile in e2e/pagine.ts").toEqual([]);
  expect(Object.keys(SENZA_PROVA).filter((r) => !routes.includes(r)), "pagine che non esistono più: toglile da e2e/pagine.ts").toEqual([]);
});
