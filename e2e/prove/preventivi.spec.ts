import { expect, paginaDi, PREVENTIVO, salvando, statoDi, test } from "../utenti";

const fase = (page: import("@playwright/test").Page, nome: string) => page.getByRole("region", { name: new RegExp(`^${nome}`) });

test.describe("seconda agenzia", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("un preventivo si sposta di fase, si chiude con un motivo e torna automatico", async ({ page }, info) => {
    const titolo = `Preventivo Canada ${info.repeatEachIndex}-${Date.now() % 1e6}`; // un titolo diverso a ogni ripetizione
    await page.goto("/dashboard/trips/new");
    await page.getByLabel("Titolo del viaggio *").fill(titolo);
    await page.getByLabel(/^Cliente collegato/).selectOption({ label: "Anna Bianchi" });
    await page.getByRole("button", { name: "Crea viaggio" }).click();
    await expect(page).toHaveURL(/\/dashboard\/trips\/[0-9a-f-]{36}/);
    const scheda = page.url();
    await expect(page.getByLabel("Fase del preventivo")).toHaveValue("da_inviare");

    await page.goto("/dashboard/preventivi");
    const scelta = page.getByLabel(`Fase di «${titolo}»`);
    await expect(fase(page, "Da inviare").getByRole("link", { name: titolo })).toBeVisible();
    await salvando(page, () => scelta.selectOption("trattativa"));
    await expect(fase(page, "In trattativa").getByRole("link", { name: titolo })).toBeVisible();

    await scelta.selectOption("perso");
    await page.getByLabel("Prezzo troppo alto").check();
    await page.getByLabel("Nota (facoltativa)").fill("Voleva spendere meno");
    await salvando(page, () => page.getByRole("button", { name: "Segna come non confermato" }).click());
    await page.reload(); // resta anche dopo aver ricaricato la pagina
    const chiusi = fase(page, "Non confermati");
    await expect(chiusi.getByRole("link", { name: titolo })).toBeVisible();
    await expect(chiusi.getByText("«Voleva spendere meno»").first()).toBeVisible();

    await page.goto(scheda);
    await expect(page.getByLabel("Fase del preventivo")).toHaveValue("perso");
    await salvando(page, () => page.getByRole("button", { name: "Torna automatica" }).click());
    await expect(page.getByLabel("Fase del preventivo")).toHaveValue("da_inviare");
  });

  test("un preventivo fermo è da richiamare, anche in Home e per Zefiro", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText(/Norvegia in inverno.*fermo da 9 giorni/)).toBeVisible();
    await page.goto("/dashboard/preventivi");
    await page.getByRole("button", { name: /Da richiamare/ }).click();
    await expect(fase(page, "Inviati").getByRole("link")).toHaveText(["Norvegia in inverno"]);
    await expect(fase(page, "Da inviare").getByRole("link")).toHaveCount(0);

    await page.keyboard.press("Control+k");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare").first();
    await barra.fill("preventivi da richiamare");
    await barra.press("Enter");
    await expect(page.getByText("Preventivi da richiamare, fermi da 5 giorni o più")).toBeVisible();
    await expect(page.getByRole("button", { name: /Norvegia in inverno.*Anna Bianchi/ })).toBeVisible();
  });
});

test("il cliente approva e il preventivo è confermato; lui non vede la fase", async ({ browser }) => {
  const agenzia = await paginaDi(browser, "agenzia");
  await agenzia.goto(`/dashboard/trips/${PREVENTIVO}?chat=1`);
  const scelta = agenzia.getByLabel("Fase del preventivo");
  // con le prove ripetute il viaggio può essere già approvato: si rimanda comunque in approvazione
  await agenzia.getByRole("button", { name: /Invia.*approvazione/ }).first().click();
  // i controlli automatici mostrano prima cosa manca (alloggi, prezzi…)
  await agenzia.getByRole("button", { name: "Invia comunque" }).click();
  await expect(scelta).toHaveValue("inviato");

  const cliente = await paginaDi(browser, "cliente");
  await cliente.goto(`/client/trips/${PREVENTIVO}`);
  await cliente.getByRole("button", { name: /itinerario è pronto|approv/i }).first().click();
  // Aprendo la conversazione il sito segna anche i messaggi come letti, e quel salvataggio può partire per primo:
  // si aspetta la conferma dell'approvazione, non un salvataggio qualunque
  await cliente.getByRole("button", { name: "Approva l'itinerario" }).click();
  await expect(cliente.getByText("Approvazione inviata ✓")).toBeVisible();
  expect(await cliente.content()).not.toMatch(/Fase del preventivo|trip_sales|lost_reason/);

  await agenzia.goto("/dashboard/preventivi");
  await expect(fase(agenzia, "Confermati").getByRole("link", { name: "Isole greche" })).toBeVisible();
  await agenzia.context().close();
  await cliente.context().close();
});
