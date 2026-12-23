import { expect, statoDi, test } from "../utenti";

test.describe("Rete, dall'agenzia", () => {
  test.use({ storageState: statoDi("agenzia") });
  test("cercare un fornitore e aprire la sua scheda", async ({ page }) => {
    await page.goto("/rete");
    await page.getByLabel("Cerca per nome, città, paese o attività").fill("Kyoto");
    await page.keyboard.press("Enter");
    const scheda = page.locator("main a[href^='/rete/']").filter({ hasText: /Kyoto/ }).first();
    await expect(scheda).toBeVisible();
    await scheda.click();
    await expect(page).toHaveURL(/\/rete\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("Rete, dal fornitore in inglese", () => {
  test.use({ storageState: statoDi("guida") });
  test("i primi passi con Zefiro si aprono", async ({ page }) => {
    await page.context().addCookies([{ name: "gr_lang", value: "en", url: process.env.E2E_SITE_URL! }]);
    await page.goto("/rete/home?iniziare=1");
    await expect(page.getByRole("dialog", { name: "Get started" })).toBeVisible();
  });
});
