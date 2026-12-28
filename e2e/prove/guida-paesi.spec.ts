import { expect, statoDi, test, VIAGGIO } from "../utenti";

test.describe("agenzia", () => {
  test.use({ storageState: statoDi("agenzia") });

  test("la barra di Zefiro risponde sui paesi senza AI", async ({ page }) => {
    await page.goto("/dashboard");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare").first();
    // la scorciatoia funziona solo quando la pagina è pronta: si ripete finché la barra si apre
    await expect(async () => {
      await page.keyboard.press("Control+k");
      await expect(barra).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 20_000 });
    await barra.fill("Cosa mettere in valigia per il Marocco?");
    await barra.press("Enter");
    await expect(page.getByText(/giacca calda/).first()).toBeVisible();
  });

  test("i controlli del viaggio dicono la differenza di fuso", async ({ page }) => {
    await page.goto(`/dashboard/trips/${VIAGGIO}?zefiro=trip-review`);
    await expect(page.getByText(/Fuso orario rispetto all'Italia nelle date del viaggio: Giappone [78] ore avanti/)).toBeVisible();
  });

  test("«Chiedi all'Atlante» riconosce una città", async ({ page }) => {
    await page.goto("/dashboard/settings/zefiro"); // lo stesso riquadro dell'Atlante, senza il mappamondo 3D
    await page.getByPlaceholder("Es. Quando conviene andare a Phuket?").fill("Cosa vedere a Kyoto?");
    await page.getByRole("button", { name: "Chiedi", exact: true }).click();
    await expect(page.getByText(/Cosa vedere e fare a Kyoto/)).toBeVisible();
  });
});

test("la scheda paese condivisa ha la guida pratica", async ({ page }) => {
  await page.goto("/scheda/scheda-giappone-di-prova");
  await expect(page.getByRole("heading", { name: "Guida pratica" })).toBeVisible();
  await expect(page.getByText(/Polizia 110/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Avviso di sicurezza" })).toHaveCount(0);
});

test("la scheda di un paese sconsigliato si apre con l'avviso di sicurezza", async ({ page }) => {
  await page.goto("/scheda/scheda-siria-di-prova");
  const avviso = page.getByRole("note").filter({ hasText: "Avviso di sicurezza" });
  await expect(avviso).toBeVisible();
  // prima della scheda tecnica, e non ripetuto nella guida pratica
  const [sopra, sotto] = await Promise.all([avviso.boundingBox(), page.getByRole("heading", { name: "Scheda tecnica" }).boundingBox()]);
  expect(sopra!.y).toBeLessThan(sotto!.y);
  await expect(page.getByRole("heading", { name: "Avviso di sicurezza" })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Zone sconsigliate" })).toHaveCount(0);
});

test("dove sono sconsigliate solo alcune zone la scheda si apre con il riquadro delle zone", async ({ page }) => {
  await page.goto("/scheda/scheda-thailandia-di-prova");
  const zone = page.getByRole("note").filter({ hasText: "Zone sconsigliate" });
  await expect(zone).toContainText("Narathiwat");
  await expect(page.getByRole("heading", { name: "Zone sconsigliate" })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Avviso di sicurezza" })).toHaveCount(0);
});

test.describe("cliente", () => {
  test.use({ storageState: statoDi("cliente") });

  test("Zefiro dà al cliente i consigli sul paese del viaggio", async ({ page }) => {
    await page.goto(`/client/trips/${VIAGGIO}`);
    await page.getByRole("button", { name: "Chiedi a Zefiro" }).click();
    await page.getByPlaceholder("Scrivi la tua domanda…").fill("Devo lasciare la mancia?");
    await page.getByRole("button", { name: "Invia la domanda" }).click();
    // una frase della risposta: «mancia» c'è già nella domanda
    await expect(page.getByText(/Non si lascia la mancia/)).toBeVisible();
    await page.getByPlaceholder("Scrivi la tua domanda…").fill("Che ore sono a Tokyo?");
    await page.getByRole("button", { name: "Invia la domanda" }).click();
    await expect(page.getByText(/Giappone: adesso sono le \d\d:\d\d di/)).toBeVisible();
  });
});
