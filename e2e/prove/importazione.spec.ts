import { expect, statoDi, test } from "../utenti";

test.use({ storageState: statoDi("agenzia2") });
test.describe.configure({ mode: "serial" });

const file = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text, "utf8") });

test("importare i clienti da un elenco e annullare", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/dashboard/importa");
  // Anna Bianchi c'è già: non va creata due volte
  await page.setInputFiles("input[type=file]", file("clienti.csv", "Cognome;Nome;E-mail;Cellulare\nBIANCHI;ANNA;anna@test.it;333 111\nIMPORTATI;UGO;ugo@test.it;333 222\nIMPORTATI;PIA;pia@test.it;333 333\n"));
  await page.getByRole("button", { name: "Controlla i clienti" }).click();
  await page.getByRole("button", { name: /^Importa 2 clienti/ }).click();
  await expect(page.getByText("Importazione completata")).toBeVisible();
  const elenco = await page.context().newPage();
  await elenco.goto("/dashboard/clients");
  await expect(elenco.getByRole("link", { name: /Ugo Importati|Importati Ugo/i })).toBeVisible();
  await expect(elenco.getByRole("link", { name: /Bianchi/i })).toHaveCount(1);
  await page.getByRole("button", { name: /Annulla l/ }).first().click();
  await expect(page.getByText(/annullata/i).first()).toBeVisible();
  await elenco.reload();
  await expect(elenco.getByRole("link", { name: /Bianchi/i })).toHaveCount(1);
  await expect(elenco.getByRole("link", { name: /Importati/i })).toHaveCount(0);
});

test("importare un programma di viaggio e annullare", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/dashboard/importa?cosa=viaggi");
  await page.setInputFiles("input[type=file]", file("giappone.txt", "GIAPPONE IMPORTATO\nDal 12 al 14 aprile 2027\n\nGiorno 1 - Tokyo\nArrivo a Tokyo e trasferimento in hotel.\n\nGiorno 2 - Kyoto\n09:30 Visita del tempio Kinkaku-ji.\n\nGiorno 3 - Osaka\nVolo di rientro.\n"));
  await page.getByRole("button", { name: /^Importa 1 viaggio/ }).click();
  await expect(page.getByText("Importazione completata")).toBeVisible();
  const viaggio = await page.context().newPage();
  await viaggio.goto((await page.getByRole("link", { name: "Apri il viaggio" }).getAttribute("href"))!);
  await expect(viaggio.getByRole("heading", { level: 1 })).toHaveText(/Giappone importato/i);
  await expect(viaggio.getByRole("complementary").getByRole("button", { name: /^Giorno \d/ })).toHaveCount(3);
  await page.getByRole("button", { name: /Annulla l/ }).first().click();
  await expect(page.getByText(/annullata/i).first()).toBeVisible();
  await page.goto("/dashboard/trips");
  await expect(page.getByText(/Giappone importato/i)).toHaveCount(0);
});
