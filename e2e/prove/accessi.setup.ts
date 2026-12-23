import { CODICE, expect, statoDi, test as setup, users, type Utente } from "../utenti";

// Entra con ogni tipo di utente dalla sua porta, come farebbe una persona, e salva la sessione per le altre prove.
const CASI: { utente: Utente; porta: string; arrivo: RegExp }[] = [
  { utente: "agenzia", porta: "/professionisti", arrivo: /\/dashboard/ },
  { utente: "agenzia2", porta: "/professionisti", arrivo: /\/dashboard/ },
  { utente: "guida", porta: "/professionisti", arrivo: /\/rete/ },
  { utente: "cliente", porta: "/clienti", arrivo: /\/client/ },
  { utente: "viaggiatore", porta: "/clienti", arrivo: /\/viaggiatore/ },
];

for (const { utente, porta, arrivo } of CASI) {
  setup(`entra: ${utente}`, async ({ page }) => {
    const u = users[utente];
    await page.goto(porta);
    await page.locator("#email").fill(u.email);
    await page.locator("#password").fill(u.password);
    await page.locator("form", { has: page.locator("#password") }).locator("button[type=submit]").click();
    if (u.secondStep) {
      await expect(page).toHaveURL(/\/verifica/);
      await page.locator("#code").fill(CODICE);
      await page.getByRole("button", { name: "Conferma" }).click();
    }
    await expect(page).toHaveURL(arrivo);
    await page.context().storageState({ path: statoDi(utente) });
  });
}
