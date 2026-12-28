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

  test("si sceglie quando richiamare il cliente, dalla lista e dalla scheda del viaggio", async ({ page }, info) => {
    const titolo = `Preventivo Perù ${info.repeatEachIndex}-${Date.now() % 1e6}`;
    await page.goto("/dashboard/trips/new");
    await page.getByLabel("Titolo del viaggio *").fill(titolo);
    await page.getByLabel(/^Cliente collegato/).selectOption({ label: "Anna Bianchi" });
    await page.getByRole("button", { name: "Crea viaggio" }).click();
    await expect(page).toHaveURL(/\/dashboard\/trips\/[0-9a-f-]{36}/);
    const scheda = page.url();

    // un giorno futuro: scritto sulla scheda, ma non è ancora da richiamare
    await page.goto("/dashboard/preventivi");
    const carta = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: titolo }) });
    await carta.getByRole("button", { name: /^Scegli quando richiamare/ }).click();
    await salvando(page, () => page.getByRole("button", { name: /^Tra una settimana/ }).click());
    await expect(carta.getByText(/^Da richiamare il \d+/)).toBeVisible();
    await page.getByRole("button", { name: /^Da richiamare/ }).click();
    await expect(page.getByRole("link", { name: titolo })).toHaveCount(0);

    // oggi, dalla scheda del viaggio: compare tra quelli da richiamare
    await page.goto(scheda);
    await page.getByRole("button", { name: /^Cambia data/ }).click();
    const oggi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
    await page.getByLabel("Un altro giorno").fill(oggi);
    await salvando(page, () => page.getByRole("button", { name: "Salva", exact: true }).click());
    await expect(page.getByText("Da richiamare oggi")).toBeVisible();
    await page.goto("/dashboard/preventivi?vista=richiamare");
    await expect(fase(page, "Da inviare").getByRole("link", { name: titolo })).toBeVisible();

    // senza data torna la regola di sempre (e la Home resta com'era per le altre prove)
    await carta.getByRole("button", { name: /^Cambia data/ }).click();
    await salvando(page, () => page.getByRole("button", { name: "Togli la data" }).click());
    await expect(page.getByRole("link", { name: titolo })).toHaveCount(0);
  });

  test("un messaggio già pronto per il cliente, da inviare con WhatsApp o email", async ({ page }) => {
    await page.goto("/dashboard/preventivi");
    await page.getByRole("button", { name: "Scrivi al cliente: «Norvegia in inverno»" }).click();
    const testo = page.getByRole("textbox", { name: "Messaggio", exact: true });
    await expect(testo).toHaveValue(/^Buongiorno Anna Bianchi,\nha avuto modo di vedere la proposta per il suo viaggio \(Norvegia, /);

    // telefono ed email si possono scrivere lì; i pulsanti aprono WhatsApp e la posta con il testo, senza inviare nulla
    await page.getByRole("textbox", { name: "Telefono", exact: true }).fill("333 1234567");
    await page.getByRole("textbox", { name: "Email", exact: true }).fill("anna@esempio.test");
    await testo.fill("Buongiorno Anna, ci sentiamo?");
    await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/393331234567?text=Buongiorno%20Anna%2C%20ci%20sentiamo%3F");
    await expect(page.getByRole("link", { name: "Apri l'email" })).toHaveAttribute("href", /^mailto:anna@esempio\.test\?subject=Il%20suo%20viaggio%3A%20Norvegia&body=Buongiorno/);

    await page.getByRole("button", { name: "English" }).click();
    await expect(testo).toHaveValue(/^Hello Anna Bianchi,\nhave you had a chance/);
    await expect(page.getByText("Quando vuoi risentire il cliente?")).toHaveCount(0);
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copia testo" }).click();
    await expect(page.getByRole("group", { name: "Quando vuoi risentire il cliente?" }).getByRole("button", { name: /^Tra una settimana/ })).toBeVisible();
  });

  test("un preventivo fermo è da richiamare, anche in Home e per Zefiro", async ({ page }) => {
    // la prova qui sopra, in contemporanea, ha per qualche secondo un altro preventivo da richiamare oggi: si ricarica finché non l'ha tolto
    await expect(async () => {
      await page.goto("/dashboard");
      await expect(page.getByText(/Norvegia in inverno.*fermo da 9 giorni/)).toBeVisible({ timeout: 3_000 });
    }).toPass();
    await expect(async () => {
      await page.goto("/dashboard/preventivi?vista=richiamare");
      await expect(fase(page, "Inviati").getByRole("link")).toHaveText(["Norvegia in inverno"], { timeout: 3_000 });
      await expect(fase(page, "Da inviare").getByRole("link")).toHaveCount(0, { timeout: 1_000 });
    }).toPass();

    await page.keyboard.press("Control+k");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare").first();
    await barra.fill("preventivi da richiamare");
    await barra.press("Enter");
    await expect(page.getByText("Preventivi da richiamare: nel giorno scelto da voi, o fermi da 5 giorni")).toBeVisible();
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
