import { expect, statoDi, test, VIAGGIO } from "../utenti";

test.describe("agenzia", () => {
  test.use({ storageState: statoDi("agenzia") });

  test("la barra di Zefiro risponde sui paesi senza AI", async ({ page }) => {
    await page.goto("/dashboard");
    await page.keyboard.press("Control+k");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare").first();
    await barra.fill("Cosa mettere in valigia per il Marocco?");
    await barra.press("Enter");
    await expect(page.getByText(/giacca calda/).first()).toBeVisible();
  });

  test("la scheda paese ha la guida pratica", async ({ page }) => {
    await page.goto("/dashboard/mappamondo");
    await page.getByPlaceholder("Es. Quando conviene andare a Phuket?").fill("Cosa vedere a Kyoto?");
    await page.getByRole("button", { name: "Chiedi", exact: true }).click();
    await expect(page.getByText(/Cosa vedere e fare a Kyoto/)).toBeVisible();
    await page.getByRole("button", { name: "Cerca un paese" }).click();
    await page.getByRole("textbox", { name: "Cerca un paese" }).fill("Giappone");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Scheda paese", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Guida pratica" })).toBeVisible();
    await expect(page.getByText(/Polizia 110/)).toBeVisible();
  });
});

test.describe("cliente", () => {
  test.use({ storageState: statoDi("cliente") });

  test("Zefiro dà al cliente i consigli sul paese del viaggio", async ({ page }) => {
    await page.goto(`/client/trips/${VIAGGIO}`);
    await page.getByRole("button", { name: "Chiedi a Zefiro" }).click();
    await page.getByPlaceholder("Scrivi la tua domanda…").fill("Devo lasciare la mancia?");
    await page.getByRole("button", { name: "Invia la domanda" }).click();
    await expect(page.locator("[aria-live=polite]").first().getByText(/manc[ei]/i).last()).toBeVisible();
  });
});
