import type { Page } from "@playwright/test";
import { expect, statoDi, test } from "../utenti";

// La propria casella Gmail: si collega, invia le email di Zefiro e si scollega (docs/GMAIL.md). Al posto di Google c'è il ponte.
type Posta = { sent: string[]; revoked: string[]; asked: Record<string, string> };
const ponte = `http://127.0.0.1:${process.env.E2E_GATEWAY_PORT}/google`;
const posta = async (page: Page) => (await (await page.request.get(`${ponte}/__posta`)).json()) as Posta;
const google = (page: Page, come: object) => page.request.post(`${ponte}/__come`, { data: come });
const PAGINA = "/dashboard/settings/personalizza";
const TUTTO = "openid email https://www.googleapis.com/auth/gmail.send";
const chiedi = async (page: Page, frase: string) => {
  const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare");
  if (!(await barra.isVisible())) await page.getByRole("button", { name: /^Zefiro/ }).last().click();
  await barra.fill(frase);
  await barra.press("Enter");
};

test.describe("Gmail", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ storageState: statoDi("agenzia2") });

  test("si collega solo con il permesso di inviare", async ({ page }) => {
    await page.goto(PAGINA);
    const scheda = page.locator("#gmail");
    await google(page, { refuse: true });
    await scheda.getByRole("link", { name: "Collega Gmail" }).click();
    await expect(page).toHaveURL(/gmail=no/);
    await expect(scheda.getByRole("alert")).toHaveCount(0); // ha detto no lui: niente errore
    await google(page, { refuse: false, scope: "openid email" });
    await scheda.getByRole("link", { name: "Collega Gmail" }).click();
    await expect(scheda.getByRole("alert")).toContainText("Manca il permesso di inviare email");
    expect((await posta(page)).revoked).toEqual(["chiave-di-gmail"]);
    // un ritorno preparato da qualcun altro non collega niente
    await page.goto("/dashboard/gmail/ritorno?code=codice&state=inventato");
    await expect(scheda.getByRole("alert")).toContainText("Il collegamento non è riuscito");
    await google(page, { scope: TUTTO });
    await scheda.getByRole("link", { name: "Collega Gmail" }).click();
    await expect(scheda.getByText("Collegata: agenzia.prova@gmail.com")).toBeVisible();
    if (process.env.FOTO) await scheda.screenshot({ path: `${process.env.FOTO}/gmail-collegata.png` });
    const { asked } = await posta(page);
    expect(asked.scope).toBe(TUTTO); // mai il permesso di leggere
    expect(asked.redirect_uri).toBe(`${process.env.E2E_SITE_URL}/dashboard/gmail/ritorno`);
  });

  test("l'email parte da Gmail solo premendo Invia; se non parte il testo resta", async ({ page }) => {
    await page.goto("/dashboard");
    await chiedi(page, "invia una mail a prova@example.com chiedendo quando verranno inviati i cataloghi invernali");
    await expect(page.getByText("Parte da agenzia.prova@gmail.com")).toBeVisible();
    const oggetto = "Perché è così: città, menù e qualità dell'attività per il prossimo inverno";
    await page.getByRole("textbox", { name: "Oggetto" }).fill(oggetto);
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/gmail-email.png` });
    expect((await posta(page)).sent).toEqual([]);
    await google(page, { full: true });
    await page.getByRole("button", { name: "Invia con Gmail" }).click();
    await expect(page.getByText("Gmail ha raggiunto il limite di invii", { exact: false })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Oggetto" })).toHaveValue(oggetto);
    await google(page, { full: false });
    await page.getByRole("button", { name: "Invia con Gmail" }).click();
    await expect(page.getByText("Inviata a prova@example.com con Gmail", { exact: false })).toBeVisible();
    const { sent } = await posta(page);
    expect(sent).toHaveLength(1);
    const [testa, corpo] = sent[0].split("\r\n\r\n");
    expect(testa).toMatch(/^To: prova@example\.com\r\nSubject: /);
    expect(testa.split("\r\n").every((riga) => riga.length <= 78)).toBe(true);
    const letto = [...testa.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)].map((m) => Buffer.from(m[1], "base64").toString("utf8"));
    expect(letto.join("")).toBe(oggetto);
    expect(Buffer.from(corpo, "base64").toString("utf8")).toContain("vorrei sapere quando verranno inviati i cataloghi invernali.");
  });

  test("permesso tolto da Google: lo dice e si ricollega; poi si scollega", async ({ page }) => {
    await google(page, { expired: true });
    await page.goto("/dashboard");
    await chiedi(page, "invia una mail a prova@example.com dicendo che siamo chiusi");
    await page.getByRole("button", { name: "Invia con Gmail" }).click();
    await expect(page.getByText("Gmail non è più collegato", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Collega Gmail per inviarla da qui" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Apri nella tua email" })).toBeVisible();
    expect((await posta(page)).sent).toHaveLength(1);
    await google(page, { expired: false, revoked: [] });
    await page.goto(PAGINA);
    const scheda = page.locator("#gmail");
    await scheda.getByRole("link", { name: "Collega Gmail" }).click();
    await scheda.getByRole("button", { name: "Scollega" }).click();
    await expect(scheda.getByRole("link", { name: "Collega Gmail" })).toBeVisible();
    expect((await posta(page)).revoked).toEqual(["chiave-di-gmail"]);
  });
});

test("la pagina iniziale spiega il sito e porta alla Privacy, senza account (lo chiede Google)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Cosa fai con Grand Route" })).toBeVisible();
  await expect(page.getByText("Non possiamo leggere la tua posta", { exact: false })).toBeVisible();
  if (process.env.FOTO) {
    await page.screenshot({ path: `${process.env.FOTO}/home.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 800 });
    await page.screenshot({ path: `${process.env.FOTO}/home-telefono.png`, fullPage: true });
  }
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByText("Google (Gmail)")).toBeVisible();
});
