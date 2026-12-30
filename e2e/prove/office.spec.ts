import { readFile } from "node:fs/promises";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import type { Page } from "@playwright/test";
import { expect, PREVENTIVO_RAPIDO, salvando, statoDi, test, VIAGGIO, VIAGGIO_ALTRUI } from "../utenti";

// I file Word ed Excel: dai pulsanti e da Zefiro, con dentro quello che serve e niente di riservato.
async function scaricato(page: Page, azione: () => Promise<unknown>) {
  const [file] = await Promise.all([page.waitForEvent("download"), azione()]);
  return { nome: file.suggestedFilename(), dati: await readFile(await file.path()) };
}
async function testoWord(dati: Buffer) {
  const zip = await JSZip.loadAsync(dati);
  const parti = await Promise.all(Object.keys(zip.files).filter((n) => /^word\/(document|header\d+|footer\d+)\.xml$/.test(n)).map((n) => zip.file(n)!.async("string")));
  return parti.join("\n").replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
}
/** L'email scaricata: testata, testo e allegato. */
function leggiEmail(dati: Buffer) {
  const intera = dati.toString("latin1");
  const parti = intera.split("--=_grandroute_bozza").slice(1, -1).map((p) => Buffer.from(p.slice(p.indexOf("\r\n\r\n")), "base64"));
  const testo = parti[0].toString().replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  return { testata: intera.slice(0, intera.indexOf("\r\n\r\n") + 2), testo, allegato: parti[1] };
}
async function foglio(dati: Buffer) {
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(dati as unknown as Parameters<typeof libro.xlsx.load>[0]);
  return JSON.stringify(libro.worksheets[0].getSheetValues());
}
const chiedi = async (page: Page, frase: string) => {
  const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare");
  if (!(await barra.isVisible())) await page.getByRole("button", { name: /^Zefiro/ }).last().click();
  await barra.fill(frase);
  await barra.press("Enter");
};

test.describe("agenzia di prova", () => {
  test.use({ storageState: statoDi("agenzia") });

  test("l'itinerario in Word dal menu del viaggio", async ({ page }) => {
    await page.goto(`/dashboard/trips/${VIAGGIO}`);
    await page.getByRole("button", { name: "Altro", exact: true }).click();
    const { nome, dati } = await scaricato(page, () => page.getByRole("menuitem", { name: "Scarica in Word" }).click());
    expect(nome).toMatch(/^Itinerario - .*Giappone.*\.docx$/);
    const testo = await testoWord(dati);
    expect(testo).toContain("Viaggi Alfa");
    expect(testo).toContain("Via di Esempio 12, 20100 Milano");
    expect(testo).toContain("Giappone");
  });

  test("il viaggio di un'altra agenzia non si scarica, e senza accesso si torna all'ingresso", async ({ page, browser }) => {
    for (const indirizzo of [`viaggio/${VIAGGIO_ALTRUI}`, "viaggio/non-esiste", `email/viaggio/${VIAGGIO_ALTRUI}`, "email/preventivo/71717171-0000-4000-8000-00000000ffff", "preventivo/71717171-0000-4000-8000-00000000ffff", "excel/altro"])
      expect((await page.request.get(`/dashboard/scarica/${indirizzo}`)).status(), indirizzo).toBe(404);
    const fuori = await browser.newContext({ storageState: { cookies: [], origins: [] }, baseURL: process.env.E2E_SITE_URL });
    const risposta = await fuori.request.get(`/dashboard/scarica/viaggio/${VIAGGIO}`, { maxRedirects: 0 });
    expect(risposta.status()).toBe(307);
    expect(risposta.headers().location).toContain("/professionisti");
    await fuori.close();
  });

  test("l'email per Outlook con l'itinerario allegato, dal menu e da Zefiro", async ({ page }) => {
    await page.goto(`/dashboard/trips/${VIAGGIO}`);
    await page.getByRole("button", { name: "Altro", exact: true }).click();
    const { nome, dati } = await scaricato(page, () => page.getByRole("menuitem", { name: "Email in Outlook" }).click());
    expect(nome).toMatch(/^Email - .*\.eml$/);
    const email = leggiEmail(dati);
    expect(email.testata).toContain("X-Unsent: 1");
    expect(email.testo).toContain("in allegato trova l'itinerario del suo viaggio");
    expect(await testoWord(email.allegato)).toContain("Giappone");
    const zefiro = await scaricato(page, () => chiedi(page, "prepara l'email con il preventivo Parigi"));
    expect(zefiro.nome).toMatch(/^Email - .*Parigi.*\.eml$/);
    expect(await testoWord(leggiEmail(zefiro.dati).allegato)).not.toMatch(/netto|lordo|commission/i);
    await expect(page.getByText("Email per Outlook con il preventivo")).toBeVisible();
  });

  test("«Scrivi al cliente» porta in Outlook il testo cambiato", async ({ page }) => {
    await page.goto("/dashboard/preventivi");
    await page.getByRole("button", { name: /Scrivi al cliente/ }).first().click();
    const finestra = page.locator(".modal-card");
    await finestra.getByRole("textbox", { name: "Messaggio" }).fill("Perché no?\nÈ tutto pronto.");
    await finestra.getByLabel("Email", { exact: true }).fill("prova@example.com");
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/scrivi-outlook.png` });
    const { dati } = await scaricato(page, () => finestra.getByRole("button", { name: "Outlook con l'itinerario" }).click());
    const email = leggiEmail(dati);
    expect(email.testata).toMatch(/^To: prova@example\.com\r$/m);
    expect(email.testo).toBe("Perché no?È tutto pronto.");
    await expect(finestra.getByText("Quando vuoi risentire il cliente?")).toBeVisible();
  });

  test("gli elenchi in Excel dalle pagine", async ({ page }) => {
    for (const [pagina, pulsante, inizio, dentro] of [
      ["/dashboard/clients", "Scarica in Excel", "Clienti - Viaggi Alfa", "Mario Rossi"],
      ["/dashboard/trips", "Scarica in Excel", "Viaggi - Viaggi Alfa", "Giappone"],
      ["/dashboard/preventivi", "Scarica in Excel", "Preventivi - Viaggi Alfa", "Isole greche"],
      ["/dashboard/preventivi", "Tutti i pagamenti in Excel", "Pagamenti - Viaggi Alfa", "Scadenza"],
    ] as const) {
      await page.goto(pagina);
      const { nome, dati } = await scaricato(page, () => page.getByRole("link", { name: pulsante }).click());
      expect(nome.startsWith(inizio) && nome.endsWith(".xlsx"), nome).toBe(true);
      const testo = await foglio(dati);
      expect(testo).toContain(dentro);
      expect(testo).not.toContain("Perù"); // è dell'altra agenzia
    }
  });

  test("Zefiro prepara i file con una frase", async ({ page }) => {
    await page.goto("/dashboard");
    const word = await scaricato(page, () => chiedi(page, "fammi il word del viaggio in Giappone"));
    expect(word.nome).toMatch(/Giappone.*\.docx$/);
    await expect(page.getByText("Itinerario in Word di «Giappone»")).toBeVisible(); // si resta sulla pagina, con la risposta
    const preventivo = await scaricato(page, () => chiedi(page, "word del preventivo Parigi"));
    expect(preventivo.nome).toMatch(/^Preventivo - .*Parigi.*\.docx$/);
    expect(await testoWord(preventivo.dati)).not.toMatch(/netto|lordo|commission/i);
    const interno = await scaricato(page, () => chiedi(page, "word interno del preventivo Parigi"));
    expect(interno.nome).toContain("uso interno");
    expect(await testoWord(interno.dati)).toContain("Commissione");
    await chiedi(page, "excel");
    await expect(page.getByText("Quale elenco vuoi in Excel?")).toBeVisible();
    const clienti = await scaricato(page, () => page.getByRole("button", { name: "Clienti in Excel" }).click());
    expect(clienti.nome).toMatch(/^Clienti .*\.xlsx$/);
    await expect(page.getByText("Quale elenco vuoi in Excel?")).toBeVisible();
    await expect(page.getByText("Apro…")).toHaveCount(0);
  });

  test("in inglese anche il file è in inglese", async ({ page, context }) => {
    await context.addCookies([{ name: "gr_lang", value: "en", url: process.env.E2E_SITE_URL! }]);
    const risposta = await page.request.get(`/dashboard/scarica/preventivo/${PREVENTIVO_RAPIDO}?interno=1`);
    expect(await testoWord(await risposta.body())).toMatch(/Commission\b[\s\S]*Page /);
    expect(await foglio(await (await page.request.get("/dashboard/scarica/excel/viaggi")).body())).toContain("Departure");
  });
});

test.describe("seconda agenzia", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("il Word del preventivo rapido ha le ultime modifiche ed esce come lo si vede", async ({ page }) => {
    await page.goto("/dashboard/preventivi/rapidi");
    await page.getByRole("button", { name: "Nuovo preventivo rapido" }).click();
    const casella = (nome: string) => page.getByRole("textbox", { name: nome, exact: true });
    await casella("Nome del preventivo").fill("Lodge in Kenya");
    await casella("Voce 1").fill("Lodge a notte");
    await casella("Netto della voce 1").fill("80");
    await casella("Note").fill("Margine basso");
    await salvando(page, () => casella("Lordo della voce 1").fill("100"));
    await casella("Voce 1").fill("Lodge sul lago"); // ancora da salvare quando si chiede il file
    const interno = await scaricato(page, () => page.getByRole("button", { name: "Scarica in Word" }).click());
    expect(await testoWord(interno.dati)).toMatch(/Lodge sul lago[\s\S]*80,00[\s\S]*20%[\s\S]*Margine basso/);
    await page.getByRole("button", { name: "Nascondi commissione" }).click();
    const cliente = await scaricato(page, () => page.getByRole("button", { name: "Scarica in Word" }).click());
    const testo = await testoWord(cliente.dati);
    expect(testo).toContain("100,00");
    expect(testo).not.toMatch(/80,00|20%|commission|Margine basso/i);
  });
});
