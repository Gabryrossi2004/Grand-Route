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
