import { CLIENTE_ALTRUI, CODICE, expect, statoDi, test, users, VIAGGIO, VIAGGIO_ALTRUI } from "../utenti";
import { inInglese, inItaliano } from "../inglese";
import type { Page } from "@playwright/test";

const entra = async (page: Page, email: string, password: string) => {
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("form", { has: page.locator("#password") }).locator("button[type=submit]").click();
};

test("la password sbagliata non fa entrare", async ({ page }) => {
  for (const [porta, email] of [["/professionisti", users.agenzia2.email], ["/clienti", users.viaggiatore.email]]) {
    await page.goto(porta);
    await entra(page, email, "password-sbagliata");
    await expect(page.getByText(/non corrett/i)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(porta));
  }
});

test("senza accesso le pagine private rimandano alla porta giusta", async ({ page }) => {
  for (const [pagina, porta] of [["/dashboard", "/professionisti"], [`/dashboard/trips/${VIAGGIO}`, "/professionisti"], ["/rete/home", "/professionisti"], [`/client/trips/${VIAGGIO}`, "/clienti"], ["/viaggiatore", "/clienti"]]) {
    await page.goto(pagina);
    expect(new URL(page.url()).pathname, pagina).toBe(porta);
  }
});

test("dopo l'accesso si torna alla pagina chiesta", async ({ page }) => {
  await page.goto("/dashboard/clients");
  await entra(page, users.agenzia2.email, users.agenzia2.password);
  await expect(page).toHaveURL(/\/dashboard\/clients$/);
  await expect(page.getByText("Anna Bianchi")).toBeVisible();
});

test("chi ha la verifica in due passaggi non entra senza il codice", async ({ page }) => {
  await page.goto("/professionisti");
  await entra(page, users.agenzia.email, users.agenzia.password);
  await expect(page).toHaveURL(/\/verifica/);
  await page.locator("#code").fill("000000");
  await page.getByRole("button", { name: "Conferma" }).click();
  await expect(page.locator("form [role=alert]")).toBeVisible();
  for (const pagina of ["/dashboard", "/dashboard/clients", `/dashboard/trips/${VIAGGIO}`]) {
    await page.goto(pagina);
    await expect(page, `${pagina} senza codice`).toHaveURL(/\/verifica/);
  }
  await page.locator("#code").fill(CODICE);
  await page.getByRole("button", { name: "Conferma" }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/trips/${VIAGGIO}`));
});

test("ognuno entra solo dalla sua porta", async ({ page }) => {
  await page.goto("/professionisti");
  await entra(page, users.viaggiatore.email, users.viaggiatore.password);
  await expect(page.getByText(/è di un cliente o di un viaggiatore/)).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/professionisti/);
});

test("un viaggiatore si registra, entra ed esce", async ({ page }) => {
  await page.goto("/viaggiatore/signup");
  await page.locator("#fullName").fill("Nuovo Viaggiatore");
  await page.locator("#email").fill("nuovo.viaggiatore@test.it");
  await page.locator("#password").fill("una-password-lunga");
  await page.locator("input[name=acceptTerms]").check();
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/viaggiatore$/);
  await page.getByText("Più tardi").click(); // il benvenuto di Zefiro
  await page.getByRole("button", { name: "Esci" }).click();
  await expect(page).toHaveURL(/\/clienti/);
  await page.goto("/viaggiatore");
  await expect(page).toHaveURL(/\/clienti/);
});

test("un'email già registrata non crea un secondo account", async ({ page }) => {
  await page.goto("/viaggiatore/signup");
  await page.locator("#fullName").fill("Lia Neri");
  await page.locator("#email").fill(users.viaggiatore.email);
  await page.locator("#password").fill("una-password-lunga");
  await page.locator("input[name=acceptTerms]").check();
  await page.locator("form button[type=submit]").click();
  await expect(page.getByText(/c'è già un account/)).toBeVisible();
});

test("un'agenzia si registra ed entra nel gestionale", async ({ page }) => {
  await page.goto("/signup?tipo=agenzia");
  await page.locator("[name=fullName]").fill("Nuova Agenzia");
  await page.locator("[name=email]").first().fill("nuova.agenzia@test.it");
  await page.locator("[name=password]").fill("una-password-lunga");
  await page.locator("[name=acceptTerms]").check();
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/dashboard/);
});

test.describe("un'agenzia non vede i dati dell'altra", () => {
  test.use({ storageState: statoDi("agenzia") });
  test("viaggi e clienti", async ({ page }) => {
    for (const pagina of [`/dashboard/trips/${VIAGGIO_ALTRUI}`, `/trips/${VIAGGIO_ALTRUI}/preview`, `/dashboard/clients/${CLIENTE_ALTRUI}`]) {
      await page.goto(pagina);
      await expect(page.locator("body"), pagina).not.toContainText(/Perù|Anna Bianchi|Miraflores/);
    }
    await page.goto("/dashboard/clients");
    await expect(page.getByText("Mario Rossi")).toBeVisible();
    await expect(page.getByText("Anna Bianchi")).toHaveCount(0);
  });
});

test("l'email «Password dimenticata» esce nella lingua della pagina", async ({ page, request }) => {
  const { email } = users.guida;
  const partite = async () => {
    const answer = await request.get(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/__recoveries`);
    return ((await answer.json()) as { email: string; lang: string }[]).filter((r) => r.email === email).map((r) => r.lang);
  };
  for (const [lingua, scegli, titolo] of [["en", inInglese, "Forgot password"], ["it", inItaliano, "Password dimenticata"]] as const) {
    await scegli(page);
    await page.goto("/forgot-password?area=professionisti");
    await expect(page.getByRole("heading", { name: titolo })).toBeVisible();
    const prima = (await partite()).length;
    await page.locator("[name=email]").fill(email);
    await page.locator("form button[type=submit]").last().click();
    await expect.poll(partite).toHaveLength(prima + 1);
    expect((await partite()).at(-1)).toBe(lingua);
  }
});
