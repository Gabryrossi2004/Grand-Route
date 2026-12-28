import { expect, paginaDi, PREVENTIVO_RAPIDO, salvando, statoDi, test } from "../utenti";

const casella = (page: import("@playwright/test").Page, nome: string) => page.getByRole("textbox", { name: nome, exact: true });

test.describe("seconda agenzia", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("due numeri danno il terzo, i totali tornano e si salva da solo", async ({ page }, info) => {
    const nome = `Parigi ${info.repeatEachIndex}-${Date.now() % 1e6}`;
    await page.goto("/dashboard/preventivi");
    await page.getByRole("link", { name: "Preventivo rapido" }).click();
    await page.getByRole("button", { name: "Nuovo preventivo rapido" }).click();
    await expect(page.getByRole("table", { name: "Voci del preventivo" })).toBeVisible();

    await casella(page, "Nome del preventivo").fill(nome);
    await casella(page, "Voce 1").fill("Hotel 3 notti");
    await casella(page, "Netto della voce 1").fill("800");
    await casella(page, "Lordo della voce 1").fill("1.000");
    await expect(casella(page, "Commissione % della voce 1")).toHaveValue("20");
    await casella(page, "Voce 2").fill("Transfer");
    await casella(page, "Lordo della voce 2").fill("99,90");
    await casella(page, "Commissione % della voce 2").fill("10");
    await expect(casella(page, "Netto della voce 2")).toHaveValue("89,91");
    await casella(page, "Voce 3").fill("Assicurazione");
    await casella(page, "Lordo della voce 3").fill("50");
    await expect(page.getByText("A 1 voce manca il netto o il lordo")).toBeVisible();
    await casella(page, "Netto della voce 3").fill("tanto"); // non è un numero: si vede e non si salva
    await expect(casella(page, "Netto della voce 3")).toHaveAttribute("aria-invalid", "true");
    await casella(page, "Netto della voce 3").fill("60"); // in perdita
    await casella(page, "Netto della voce 3").press("Enter"); // dall'ultima riga ne aggiunge una
    await expect(casella(page, "Voce 4")).toBeFocused();
    const totale = page.getByRole("row").last();
    await expect(totale).toContainText("949,91");
    await expect(totale).toContainText("1149,90"); // l'italiano mette il punto solo da 10.000 in su
    await expect(totale).toContainText("199,99");
    await salvando(page, () => casella(page, "Note").fill("Tassa di soggiorno esclusa"));
    await expect(page.getByText("Salvato", { exact: true })).toBeVisible();

    await page.reload();
    await expect(casella(page, "Nome del preventivo")).toHaveValue(nome);
    await expect(casella(page, "Netto della voce 2")).toHaveValue("89,91");
    await expect(casella(page, "Note")).toHaveValue("Tassa di soggiorno esclusa");
    await expect(casella(page, "Voce 4")).toHaveCount(0); // le righe vuote non restano

    // un clic seleziona il numero: scrivendo si sostituisce, e il netto segue perché la percentuale era scritta a mano
    await casella(page, "Lordo della voce 2").click();
    await casella(page, "Lordo della voce 2").pressSequentially("200");
    await expect(casella(page, "Netto della voce 2")).toHaveValue("180,00");
    await casella(page, "Lordo della voce 2").fill("99,90");

    // togliere una voce e ripensarci
    await page.getByRole("button", { name: "Togli la voce 1" }).click();
    await expect(casella(page, "Voce 1")).toHaveValue("Transfer");
    await page.getByRole("button", { name: "Annulla" }).click();
    await expect(casella(page, "Voce 1")).toHaveValue("Hotel 3 notti");

    // tornando subito all'elenco l'ultima modifica non si perde
    await casella(page, "Cliente").fill("Anna Bianchi");
    await page.getByRole("link", { name: "Tutti i preventivi rapidi" }).click();
    const riga = page.getByRole("link", { name: new RegExp(nome) });
    await expect(riga).toContainText("Anna Bianchi");
    await expect(riga).toContainText("199,99");

    await riga.click();
    await expect(casella(page, "Cliente")).toHaveValue("Anna Bianchi");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Elimina" }).click();
    await expect(page).toHaveURL(/\/rapidi$/);
    await expect(page.getByRole("link", { name: new RegExp(nome) })).toHaveCount(0);
  });

  test("aprire e chiudere senza scrivere non lascia preventivi vuoti", async ({ page }) => {
    await page.goto("/dashboard/preventivi/rapidi");
    await page.getByRole("button", { name: "Nuovo preventivo rapido" }).click();
    await expect(casella(page, "Voce 1")).toBeVisible();
    await page.getByRole("link", { name: "Tutti i preventivi rapidi" }).click();
    await expect(page.getByRole("button", { name: "Nuovo preventivo rapido" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Senza nome/ })).toHaveCount(0);
  });

  test("un'altra agenzia non apre un preventivo non suo", async ({ page }) => {
    await page.goto(`/dashboard/preventivi/rapidi/${PREVENTIVO_RAPIDO}`);
    await expect(casella(page, "Nome del preventivo")).toHaveCount(0);
    await expect(page.getByText("Weekend a Parigi")).toHaveCount(0);
  });
});

test("due schede sullo stesso preventivo: la seconda avvisa e non cancella", async ({ browser }) => {
  const prima = await paginaDi(browser, "agenzia");
  const seconda = await paginaDi(browser, "agenzia");
  const indirizzo = `/dashboard/preventivi/rapidi/${PREVENTIVO_RAPIDO}`;
  await prima.goto(indirizzo);
  await seconda.goto(indirizzo);
  await expect(casella(seconda, "Voce 1")).toHaveValue("Hotel 2 notti");
  // la riga in più compare solo quando la pagina è pronta a ricevere quello che si scrive
  await prima.getByRole("button", { name: "Aggiungi voce" }).click();
  await expect(casella(prima, "Voce 3")).toBeVisible();
  const nota = `Dalla prima ${Date.now() % 1e6}`;
  await salvando(prima, () => casella(prima, "Note").fill(nota));
  await expect(prima.getByText("Salvato", { exact: true })).toBeVisible();
  await salvando(seconda, () => casella(seconda, "Note").fill("Dalla seconda"));
  await expect(seconda.getByText(/cambiato o eliminato da un'altra parte/)).toBeVisible();
  await seconda.getByRole("button", { name: "Ricarica" }).click();
  await expect(casella(seconda, "Note")).toHaveValue(nota);
});
