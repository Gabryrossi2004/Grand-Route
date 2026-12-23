import { expect, salvando, statoDi, test } from "../utenti";

// con la seconda agenzia: le pagine della prima si controllano nello stesso momento e non devono cambiare
test.use({ storageState: statoDi("agenzia2") });

test("creare un viaggio, aggiungere giorni e attività, cambiarle, eliminarle", async ({ page }) => {
  await page.goto("/dashboard/trips/new");
  await page.getByLabel("Titolo del viaggio *").fill("Prova Marocco");
  await page.getByLabel("Destinazione").fill("Marocco");
  await page.getByLabel("Note sulla richiesta del cliente").fill("Due persone, niente voli interni");
  await page.getByRole("button", { name: "Crea viaggio" }).click();
  await expect(page).toHaveURL(/\/dashboard\/trips\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prova Marocco");

  const giorni = page.getByRole("complementary").getByRole("button", { name: /^Giorno \d/ });
  const prima = await giorni.count();
  await salvando(page, () => page.getByRole("button", { name: "+ Aggiungi giorno" }).click());
  await expect(giorni).toHaveCount(prima + 1);

  await page.getByRole("button", { name: "Attività", exact: true }).click();
  await page.getByPlaceholder(/^Titolo attività/).fill("Visita della medina");
  await salvando(page, () => page.getByRole("button", { name: "Aggiungi attività" }).click());
  await expect(page.getByRole("button", { name: "Visita della medina", exact: true })).toBeVisible();

  // doppio click: il titolo si cambia sul posto
  await page.getByRole("button", { name: "Visita della medina", exact: true }).dblclick();
  const titolo = page.getByRole("list").locator("textarea, input[type=text]").first();
  await titolo.fill("Visita della medina di Fès");
  await salvando(page, () => titolo.press("Enter"));
  await expect(page.getByRole("button", { name: "Visita della medina di Fès", exact: true })).toBeVisible();

  // resta tutto anche dopo aver ricaricato la pagina
  await page.reload();
  await expect(page.getByRole("button", { name: "Visita della medina di Fès", exact: true })).toBeVisible();
  await expect(giorni).toHaveCount(prima + 1);

  // l'anteprima mostra quello che vedrà il cliente
  const [anteprima] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Preview" }).click()]);
  await expect(anteprima.getByText("Visita della medina di Fès").first()).toBeVisible();
  await anteprima.close();

  page.on("dialog", (d) => d.accept());
  await salvando(page, () => page.getByRole("button", { name: "Elimina", exact: true }).click());
  await expect(page.getByRole("button", { name: "Visita della medina di Fès", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prova Marocco");
  await expect(page.getByRole("button", { name: "Visita della medina di Fès", exact: true })).toHaveCount(0);
});

test("un viaggio non pubblicato non si apre dal link pubblico", async ({ browser }) => {
  const page = await browser.newPage({ baseURL: process.env.E2E_SITE_URL }); // un visitatore qualunque
  await page.goto("/t/peru-test");
  await expect(page.locator("body")).not.toContainText(/Miraflores|Lima/);
  await page.goto("/t/giappone-test");
  await expect(page.getByText("Shibuya").first()).toBeVisible();
  await page.close();
});
