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
        await expect(page.locator("h1").first()).toBeAttached();
        const found = await page.evaluate(() => {
          const visible = (e: Element) => e.getBoundingClientRect().width > 0;
          const named = (e: Element) => e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.getAttribute("title") || (e as HTMLInputElement).labels?.length;
          const short = (e: Element) => e.outerHTML.slice(0, 160);
          return {
            fuoriSchermo: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth - 1),
            testiRotti: document.body.innerText.match(/\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date/g) ?? [],
            senzaNome: [...document.querySelectorAll("button, a[href]")]
              .filter((e) => visible(e) && !e.textContent?.trim() && !named(e) && !e.querySelector('img[alt]:not([alt=""]), svg title, [aria-label], .sr-only'))
              .map(short),
            campiSenzaEtichetta: [...document.querySelectorAll("input:not([type=hidden]), select, textarea")]
              .filter((e) => visible(e) && !named(e) && !e.getAttribute("placeholder"))
              .map(short),
          };
        });
        expect(found).toEqual({ fuoriSchermo: 0, testiRotti: [], senzaNome: [], campiSenzaEtichetta: [] });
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
