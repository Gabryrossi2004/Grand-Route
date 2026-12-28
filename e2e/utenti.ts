import { test as base, expect, type Browser, type Page } from "@playwright/test";
import users from "./stack/users.json";

export type Utente = keyof typeof users;
export { users, expect };

export const CODICE = "123456"; // il codice dell'app di autenticazione accettato dalla copia di prova
export const statoDi = (u: Utente) => `${process.env.E2E_DIR}/stato/${u}.json`;

// Dati fissi della copia di prova (supabase/tests/seed_mfa.sql ed e2e/stack/seed.sql)
export const VIAGGIO = "71717171-0000-0000-0000-000000000001"; // Giappone, dell'agenzia «Viaggi Alfa», cliente Mario Rossi
export const VIAGGIO_ALTRUI = "71717171-0000-0000-0000-000000000002"; // Perù, dell'altra agenzia
export const VIAGGIO_VIAGGIATORE = "71717171-0000-0000-0000-000000000009"; // Weekend a Lisbona
export const PREVENTIVO = "71717171-0000-0000-0000-000000000004"; // Isole greche, dell'agenzia «Viaggi Alfa» per Mario Rossi
export const PREVENTIVO_RAPIDO = "71717171-0000-4000-8000-000000000113"; // Weekend a Parigi, tabella interna dell'agenzia «Viaggi Alfa»
export const FATTURA = "71717171-0000-4000-8000-000000000115"; // della guida di prova a «Viaggi Alfa»
export const CLIENTE = "c1c1c1c1-0000-0000-0000-000000000001"; // Mario Rossi
export const CLIENTE_ALTRUI = "c1c1c1c1-0000-0000-0000-000000000002"; // Anna Bianchi, dell'altra agenzia

// Niente internet nelle prove: le immagini e le mappe esterne non devono decidere se una prova passa.
async function soloSito(page: Page) {
  await page.context().route((url) => !["localhost", "127.0.0.1"].includes(url.hostname), (route) => route.abort());
}

// Ogni prova controlla anche che la pagina non abbia avuto errori di programma, che chi la usa magari non vede.
export const test = base.extend<{ erroriPagina: string[] }>({
  erroriPagina: [
    async ({ page }, use) => {
      const errors: string[] = [];
      await soloSito(page);
      page.on("pageerror", (e) => errors.push(`errore di programma: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() === "error" && !/Failed to load resource|WebSocket connection to/.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`);
      });
      await use(errors);
      expect(errors, "errori di programma nella pagina").toEqual([]);
    },
    { auto: true },
  ],
});

// Fa una modifica e aspetta che il sito l'abbia salvata: l'itinerario mostra subito il risultato, mentre il salvataggio è ancora in
// viaggio. Ricaricare in quell'istante la interromperebbe, e la prova fallirebbe una volta ogni tanto.
export async function salvando(page: Page, azione: () => Promise<unknown>) {
  const sent = page.waitForRequest((r) => r.method() === "POST" && "next-action" in r.headers());
  await azione();
  // Il sito comincia a rispondere solo a salvataggio finito: basta l'inizio della risposta (aspettarne la fine a volte non finisce mai)
  const answer = await (await sent).response();
  expect(answer?.status(), "salvataggio").toBeLessThan(400);
}

// Una seconda persona nella stessa prova (es. l'agenzia scrive, il cliente legge)
export async function paginaDi(browser: Browser, u: Utente) {
  const context = await browser.newContext({ storageState: statoDi(u), baseURL: process.env.E2E_SITE_URL, locale: "it-IT" });
  const page = await context.newPage();
  await soloSito(page);
  return page;
}
