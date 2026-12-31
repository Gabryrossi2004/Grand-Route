import type { Page } from "@playwright/test";
import { expect, statoDi, test, users } from "../utenti";

// «Email di accesso» in Sicurezza: il cambio vale solo dopo la conferma da tutti e due gli indirizzi.
const ponte = `http://127.0.0.1:${process.env.E2E_GATEWAY_PORT}`;
type Cambio = { id: string; to: string };
const link = async (page: Page, to: string) => {
  const tutti = (await (await page.request.get(`${ponte}/__cambi`)).json()) as Cambio[];
  return `${ponte}/__cambio?id=${tutti.findLast((c) => c.to === to)!.id}`;
};
const entra = async (page: Page, email: string) => {
  await page.goto("/clienti");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("una-password-lunga");
  await page.locator("form", { has: page.locator("#password") }).locator("button[type=submit]").click();
};

test("si cambia l'email con cui si entra, confermando da tutti e due gli indirizzi", async ({ page, browser }) => {
  const [prima, dopo] = ["prima.del.cambio@test.it", "dopo.il.cambio@test.it"];
  await page.goto("/viaggiatore/signup");
  await page.locator("#fullName").fill("Chi Cambia");
  await page.locator("#email").fill(prima);
  await page.locator("#password").fill("una-password-lunga");
  await page.locator("input[name=acceptTerms]").check();
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/viaggiatore$/);

  await page.goto("/sicurezza");
  const scheda = page.locator("#email");
  await expect(scheda).toContainText(`Entri con ${prima}`);
  await scheda.getByRole("button", { name: "Cambia email" }).click();
  const campo = scheda.getByLabel("Nuovo indirizzo email");
  for (const [scritto, avviso] of [["senza-chiocciola", "indirizzo email valido"], [prima, "già l’indirizzo con cui entri"], [users.agenzia2.email, "ha già un account"]]) {
    await campo.fill(scritto);
    await scheda.getByRole("button", { name: "Manda la conferma" }).click();
    await expect(scheda.getByRole("alert")).toContainText(avviso);
  }
  await campo.fill(` ${dopo.toUpperCase()} `);
  await scheda.getByRole("button", { name: "Manda la conferma" }).click();
  await expect(scheda.getByRole("status")).toContainText(`Cambio in attesa: ${dopo}`);
  await page.reload();
  await expect(scheda).toContainText(`Entri con ${prima}`); // finché non si conferma non cambia niente
  await expect(scheda.getByRole("status")).toContainText(dopo);
  if (process.env.FOTO) await scheda.screenshot({ path: `${process.env.FOTO}/email-in-attesa.png` });

  // il primo link si apre da un altro dispositivo, senza essere entrati
  const altrove = await (await browser.newContext({ baseURL: process.env.E2E_SITE_URL, locale: "it-IT" })).newPage();
  const primo = await link(page, prima);
  await altrove.goto(primo);
  await expect(altrove.getByRole("heading", { name: "Manca un’altra conferma" })).toBeVisible();
  await altrove.goto(primo);
  await expect(altrove.getByRole("heading", { name: "Il link non è più valido" })).toBeVisible();
  await page.goto(await link(page, dopo));
  await expect(page.getByRole("heading", { name: "Email cambiata" })).toBeVisible();
  await page.getByRole("link", { name: "Apri «Sicurezza e accesso»" }).click();
  await expect(scheda).toContainText(`Entri con ${dopo}`);
  await expect(scheda.getByRole("status")).toHaveCount(0);

  await entra(altrove, prima);
  await expect(altrove.getByText(/non corrett/i)).toBeVisible();
  await entra(altrove, dopo);
  await expect(altrove).toHaveURL(/\/viaggiatore$/);
  await altrove.context().close();
});

test.describe("professionisti", () => {
  test.use({ storageState: statoDi("agenzia2") });
  test("sanno chi vede il loro indirizzo", async ({ page }) => {
    await page.goto("/sicurezza");
    await expect(page.locator("#email")).toContainText("che vedono clienti, fornitori e colleghi");
    if (process.env.FOTO) await page.locator("#email").screenshot({ path: `${process.env.FOTO}/email-di-accesso.png` });
  });
});
