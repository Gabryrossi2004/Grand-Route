import { expect, paginaDi, statoDi, test, VIAGGIO } from "../utenti";

test.use({ storageState: statoDi("cliente") });

test("il cliente vede il suo viaggio e non i conti dell'agenzia", async ({ page }) => {
  await page.goto("/client");
  await page.locator(`main a[href="/client/trips/${VIAGGIO}"]`).first().click();
  await expect(page).toHaveURL(new RegExp(VIAGGIO));
  await expect(page.getByText("Hotel Gracery Shinjuku").first()).toBeVisible();
  await expect(page.getByText(/1250,50/)).toBeVisible(); // quanto deve pagare lui
  // costo netto (800), prezzo del servizio (1100) e voci della lista interna dell'agenzia: mai, nemmeno nascosti nella pagina
  const html = await page.content();
  expect(html).not.toMatch(/net_cost|sell_price|frequent flyer/);
});

test("Zefiro risponde da solo sui luoghi e apre le mappe", async ({ page }) => {
  await page.goto(`/client/trips/${VIAGGIO}`);
  await page.getByRole("button", { name: "Chiedi a Zefiro" }).click();
  const chat = page.locator("[aria-live=polite]").first();
  const chiedi = async (domanda: string) => {
    await page.getByPlaceholder("Scrivi la tua domanda…").fill(domanda);
    await page.getByRole("button", { name: "Invia la domanda" }).click();
    await expect(chat.getByText(domanda, { exact: true }).first()).toBeVisible();
  };
  await chiedi("Dove dormo?");
  await expect(chat.getByRole("link", { name: /Indicazioni per Hotel Gracery Shinjuku/ }).first()).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=Hotel%20Gracery/);
  await chiedi("portami lì");
  await expect(chat.getByRole("link", { name: /Indicazioni per/ })).toHaveCount(2);
});

test("cliente e agenzia si scrivono", async ({ page, browser }) => {
  await page.goto(`/client/trips/${VIAGGIO}`);
  await page.getByRole("button", { name: /Chat con l'agenzia/ }).click();
  const domanda = "A che ora è la colazione?";
  await page.getByPlaceholder("Scrivi un messaggio…").fill(domanda);
  await page.getByRole("button", { name: "Invia", exact: true }).click();
  await expect(page.getByPlaceholder("Scrivi un messaggio…")).toHaveValue("");
  await expect(page.getByText(domanda).first()).toBeVisible();

  const agenzia = await paginaDi(browser, "agenzia");
  await agenzia.goto(`/dashboard/trips/${VIAGGIO}`);
  await agenzia.getByRole("button", { name: /Chat con il cliente/ }).click();
  await expect(agenzia.getByText(domanda).first()).toBeVisible();
  await agenzia.context().close();
});
