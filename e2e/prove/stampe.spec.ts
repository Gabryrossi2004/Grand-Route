import { expect, FATTURA, paginaDi, salvando, statoDi, test, VIAGGIO } from "../utenti";

// La carta intestata: in ogni stampa c'è una volta sola, con il nome giusto, e il menu del sito non finisce sul foglio.
const carta = (page: import("@playwright/test").Page) => page.locator("[data-letterhead]").filter({ visible: true });

test.describe("seconda agenzia", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("i contatti scritti in Impostazioni escono sulla stampa, la commissione si nasconde", async ({ page }) => {
    const via = `Corso di Prova ${Date.now() % 1e6}, Torino`;
    await page.goto("/dashboard/settings");
    const contatti = page.getByLabel("Contatti (massimo 4 righe)");
    await expect(async () => {
      await contatti.fill(`${via}\n\n  011   000 0000  \nuno\ndue\ntre`);
      await expect(page.locator("#carta-intestata [data-letterhead]")).toContainText("011 000 0000"); // l'esempio segue mentre si scrive
    }).toPass();
    await salvando(page, () => page.getByRole("button", { name: "Salva i contatti" }).click());
    await expect(contatti).toHaveValue(`${via}\n011 000 0000\nuno\ndue`); // niente righe vuote, al massimo quattro

    await page.goto("/dashboard/preventivi/rapidi");
    await page.getByRole("button", { name: "Nuovo preventivo rapido" }).click();
    const casella = (nome: string) => page.getByRole("textbox", { name: nome, exact: true });
    await casella("Nome del preventivo").fill(`Carta ${Date.now() % 1e6}`);
    await casella("Voce 1").fill("Lodge a notte");
    await casella("Quantità della voce 1").fill("3");
    await casella("Netto della voce 1").fill("80");
    await casella("Lordo della voce 1").fill("100");
    await casella("Note").fill("Margine basso");

    await page.emulateMedia({ media: "print" });
    await expect(carta(page)).toHaveCount(1);
    await expect(carta(page)).toContainText(via);
    await expect(carta(page).locator("svg")).toBeVisible(); // senza logo, la mongolfiera
    const foglio = page.locator("#quick-quote-print");
    await expect(foglio).toContainText("240,00");
    await page.emulateMedia({ media: "screen" });

    // davanti al cliente: né sullo schermo né sul foglio c'è qualcosa da cui ricavare la commissione
    await page.getByRole("button", { name: "Nascondi commissione" }).click();
    const tabella = page.getByRole("table", { name: "Voci del preventivo" });
    await expect(tabella).toContainText("300,00");
    await expect(casella("Prezzo della voce 1")).toHaveValue("100,00");
    await expect(page.getByText(/commission|netto|lordo|240,00|60,00|Margine basso/i).filter({ visible: true })).toHaveCount(0);
    await expect(casella("Note")).toHaveCount(0);
    await page.emulateMedia({ media: "print" });
    await expect(foglio).toContainText("300,00");
    await expect(foglio).toContainText(/3 × 100,00/);
    await expect(foglio).not.toContainText(/commission|netto|lordo|interno|240,00|60,00|20%|Margine basso/i);
    await page.emulateMedia({ media: "screen" });
    await page.getByLabel("Mostra anche le note").check();
    await expect(casella("Note")).toHaveValue("Margine basso");
    await expect(foglio).toContainText("Margine basso");
    await page.getByRole("button", { name: "Torna alla vista completa" }).click();
    await expect(casella("Netto della voce 1")).toHaveValue("80,00");
    await expect(foglio).toContainText("uso interno");
  });
});

test("l'itinerario stampato dal cliente ha la carta della sua agenzia e niente menu", async ({ browser, page }) => {
  const cliente = await paginaDi(browser, "cliente");
  for (const [chi, indirizzo] of [[page, "/t/giappone-test"], [cliente, `/client/trips/${VIAGGIO}`], [page, "/scheda/scheda-giappone-di-prova"]] as const) {
    await chi.goto(indirizzo);
    await expect(carta(chi)).toHaveCount(0); // sullo schermo non c'è
    await chi.emulateMedia({ media: "print" });
    await expect(carta(chi)).toHaveCount(1);
    await expect(carta(chi)).toContainText("Viaggi Alfa");
    await expect(carta(chi)).toContainText("Via di Esempio 12, 20100 Milano");
    await expect(chi.getByRole("navigation").filter({ visible: true })).toHaveCount(0);
    await chi.emulateMedia({ media: "screen" });
  }
});

test("operativo, giornata della Rete e fattura", async ({ browser }) => {
  const agenzia = await paginaDi(browser, "agenzia");
  await agenzia.goto("/dashboard/operativo");
  await agenzia.emulateMedia({ media: "print" });
  await expect(carta(agenzia)).toContainText("02 0000 0000");
  const guida = await paginaDi(browser, "guida");
  await guida.emulateMedia({ media: "print" });
  await guida.goto("/rete/giorno");
  await expect(carta(guida)).toContainText("Marta Ferri");
  await expect(carta(guida)).toContainText("P. IVA"); // dal profilo della Rete
  await guida.goto(`/stampa/fattura/${FATTURA}`);
  await expect(carta(guida)).toHaveCount(1);
  await expect(carta(guida)).toContainText("Marta Ferri");
});

test("la scheda di una regione si stampa da sola, senza ripetersi su ogni foglio", async ({ browser }) => {
  const page = await paginaDi(browser, "agenzia");
  await page.goto("/dashboard/mappamondo");
  await page.getByRole("button", { name: /Italia, regione per regione/ }).click();
  const scheda = page.getByRole("dialog");
  await expect(scheda).toBeVisible();
  // dietro la finestra il mappamondo 3D continua a disegnarsi: su un computer senza scheda grafica occupa tutto e il clic non arriva
  await page.evaluate(() => void (window.requestAnimationFrame = () => 0));
  await scheda.getByRole("button", { name: /^Toscana/ }).click();
  await expect(scheda.getByRole("heading", { name: "Toscana" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(carta(page)).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Atlante" })).toBeHidden();
  // una finestra «fixed» verrebbe ristampata uguale su tutti i fogli, sopra al resto del testo
  await expect(scheda).toHaveCSS("position", "static");
});
