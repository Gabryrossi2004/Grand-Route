import { expect, salvando, statoDi, test, VIAGGIO } from "../utenti";

test.describe("seconda agenzia", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("budget e totale si scrivono, si cambiano e il cliente vede solo quello che si sceglie", async ({ page }, info) => {
    const nome = `Lapponia ${info.repeatEachIndex}-${Date.now() % 1e6}`;
    await page.goto("/dashboard/trips/new");
    await page.getByLabel("Titolo del viaggio *").fill(nome);
    await page.getByLabel(/^Cliente collegato/).selectOption({ label: "Anna Bianchi" });
    await page.getByLabel("Il budget è").selectOption({ label: "a persona" });
    await page.getByLabel("Budget del cliente (€)").fill("1.500");
    await expect(page.getByText(/^3\.?000,00\s€ in tutto$/)).toBeVisible();
    await page.getByRole("button", { name: "Crea viaggio" }).click();
    await expect(page).toHaveURL(/\/dashboard\/trips\/[0-9a-f-]{36}/);
    const scheda = page.url();
    const id = scheda.match(/[0-9a-f-]{36}/)![0];

    const apri = page.getByRole("button", { name: /^Budget e totale/ });
    await expect(apri).toContainText(/Budget 3\.?000,00/);
    await apri.click();
    await page.getByLabel("Netto (€)").fill("2400");
    await page.getByLabel("Lordo (€)").fill("3200");
    await expect(page.getByLabel("Commissione (%)")).toHaveValue("25");
    await expect(page.getByText("Il totale supera il budget di 200,00 €.")).toBeVisible();
    await salvando(page, () => page.getByRole("button", { name: "Salva", exact: true }).click());
    await expect(page.getByText("Salvato", { exact: true })).toBeVisible();

    // le cifre restano anche se il cliente non vede nessun prezzo
    await page.goto(scheda);
    await expect(apri).toContainText("oltre il budget di 200,00");
    await page.goto(`/trips/${id}/preview`);
    await expect(page.getByText(nome).first()).toBeVisible();
    await expect(page.getByText(/3\.?200,00/)).toHaveCount(0);

    await page.goto("/dashboard/preventivi");
    const riga = page.getByRole("listitem").filter({ hasText: nome });
    await expect(riga).toContainText(/3\.?200/);
    await expect(riga).toContainText(/Budget 3\.?000\s€, superato/);

    await page.keyboard.press("Control+k");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare").first();
    await barra.fill(`budget di ${nome}`);
    await barra.press("Enter");
    await expect(page.getByText(/ma il totale è 3\.?200,00\s€: 200,00\s€ in più/)).toBeVisible();

    // si cambiano: ora il totale rientra nel budget e il cliente lo vede
    await page.goto(scheda);
    await apri.click();
    await page.getByLabel("Lordo (€)").fill("2900");
    await expect(page.getByText("Restano 100,00 € rispetto al budget.")).toBeVisible();
    await page.getByLabel("Cosa vede il cliente").selectOption({ label: "Solo il totale" });
    await salvando(page, () => page.getByRole("button", { name: "Salva", exact: true }).click());
    await expect(page.getByText("Salvato", { exact: true })).toBeVisible();
    await page.goto(`/trips/${id}/preview`);
    await expect(page.getByText(/2\.?900,00/).first()).toBeVisible();
    await expect(page.getByText(/2\.?400,00|3\.?000,00|[Bb]udget/)).toHaveCount(0);

    // salvare le informazioni del viaggio non tocca più il prezzo
    await page.goto(scheda);
    await page.getByRole("button", { name: /^Informazioni viaggio/ }).click();
    await page.getByLabel("Destinazione").fill("Finlandia");
    await salvando(page, () => page.getByRole("button", { name: "Salva informazioni" }).click());
    await page.goto(scheda);
    await expect(apri).toContainText(/Totale 2\.?900,00/);
  });

  test("il budget scritto in una richiesta finisce nel viaggio nuovo", async ({ page }) => {
    await page.goto("/dashboard/trips/new");
    await page.getByRole("button", { name: "Parti da una richiesta" }).click();
    await page.getByRole("textbox", { name: /testo/i }).fill("Buongiorno, siamo 2 adulti e vorremmo andare in Grecia dal 10 al 17 giugno 2027. Budget 1.500 euro a persona.");
    await page.getByRole("button", { name: /^Analizza/ }).click();
    await page.getByRole("button", { name: /^Usa quest/ }).click();
    await expect(page.getByLabel("Budget del cliente (€)")).toHaveValue(/^1\.?500,00$/);
    await expect(page.getByLabel("Persone", { exact: true })).toHaveValue("2");
  });
});

test.describe("prima agenzia", () => {
  test.use({ storageState: statoDi("agenzia") });

  test("le cifre si copiano dai servizi del viaggio", async ({ page }) => {
    await page.goto(`/dashboard/trips/${VIAGGIO}`);
    await page.getByRole("button", { name: /^Budget e totale/ }).click();
    await page.getByRole("button", { name: "Usa queste cifre" }).click();
    await expect(page.getByLabel("Netto (€)")).toHaveValue("800,00");
    await expect(page.getByLabel("Lordo (€)")).toHaveValue(/^1\.?100,00$/);
    await expect(page.getByText("La tua commissione: 300,00 €")).toBeVisible();
  });
});
