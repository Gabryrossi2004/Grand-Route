import { execFileSync } from "node:child_process";
import type { Page } from "@playwright/test";
import { expect, statoDi, test } from "../utenti";

// Zefiro impara dalla barra del sito: chiede prima di ricordare, si vede cosa sa e si può spegnere (docs/ZEFIRO-IMPARA.md)
const chiedi = async (page: Page, frase: string) => {
  const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare");
  if (!(await barra.isVisible())) await page.getByRole("button", { name: /^Zefiro/ }).last().click();
  await barra.fill(frase);
  await barra.press("Enter");
};
const pronto = (page: Page) => page.waitForResponse((r) => r.url().endsWith("/dashboard/impara") && r.request().method() === "GET");
const foto = async (page: Page, nome: string) => { if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/${nome}.png` }); };
const sql = (testo: string) => execFileSync("psql", ["-qAt", process.env.E2E_DB_URL!, "-c", testo]).toString().trim();
const AVVISO = "Zefiro impara più in fretta se lo aiutate tutti";
const PAGINA = "/dashboard/settings/personalizza";

test.describe("Zefiro impara", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ storageState: statoDi("agenzia2") });

  test("impara una frase dopo il sì, la usa e la dimentica", async ({ page }) => {
    await page.goto("/dashboard");
    const letto = pronto(page);
    await page.getByRole("button", { name: /^Zefiro/ }).last().click();
    await letto;
    await chiedi(page, "grane coi quattrini");
    await expect(page.getByText("Non ho trovato nulla", { exact: false })).toBeVisible();
    // la condivisione è accesa di base, ma prima lo dice: la frase scritta prima dell'avviso non parte
    await expect(page.getByText(AVVISO)).toBeVisible();
    await foto(page, "impara-condividi");
    await page.getByRole("button", { name: "Va bene" }).click();
    await expect(page.getByText(AVVISO)).toHaveCount(0);
    expect(sql("select count(*) from public.zefiro_phrases")).toBe("0");
    await chiedi(page, "pagamenti scaduti");
    await expect(page.getByText("Quando scrivi «grane coi quattrini» intendi «pagamenti scaduti»?")).toBeVisible();
    await foto(page, "impara-domanda");
    // con la rete lenta la frase appena imparata deve valere subito, senza aspettare la rilettura
    await page.route("**/dashboard/impara", async (route) => {
      if (route.request().method() === "GET") await new Promise((ok) => setTimeout(ok, 1500));
      await route.continue();
    });
    await page.getByRole("button", { name: "Sì, ricordalo" }).click();
    await expect(page.getByText("la prossima volta ci arrivo da solo", { exact: false })).toBeVisible();

    await chiedi(page, "grane coi quattrini");
    await expect(page.getByText("Ho letto: «pagamenti scaduti»")).toBeVisible();
    await page.unrouteAll({ behavior: "wait" });
    await expect(page.getByText("Non ho trovato nulla", { exact: false })).toHaveCount(0);
    // l'avviso si è visto: questa arriva al team senza il nome
    await chiedi(page, "faccende urgenti Kowalski");
    await expect(page.getByText("Non ho trovato nulla", { exact: false })).toBeVisible();

    // chiesta tre volte: diventa un pulsante
    for (let i = 0; i < 2; i++) {
      const segnato = page.waitForResponse((r) => r.url().endsWith("/dashboard/impara") && r.request().method() === "POST");
      await chiedi(page, "pagamenti scaduti");
      await segnato;
    }
    await page.reload();
    await page.getByRole("button", { name: /^Zefiro/ }).last().click();
    await expect(page.getByRole("group", { name: "Chiedi spesso" }).getByRole("button", { name: "pagamenti scaduti" })).toBeVisible();
    await foto(page, "impara-spesso");

    await page.goto(PAGINA);
    const riquadro = page.locator("#zefiro-impara");
    await expect(riquadro.getByText("«grane coi quattrini» vuol dire «pagamenti scaduti»")).toBeVisible();
    await expect(riquadro.getByLabel("Aiuta Zefiro a imparare più in fretta")).toBeChecked();
    await riquadro.scrollIntoViewIfNeeded();
    await foto(page, "impara-riquadro");
    await riquadro.getByRole("button", { name: /^Dimentica: «grane coi quattrini»/ }).click();
    await expect(riquadro.getByText("«grane coi quattrini» vuol dire", { exact: false })).toHaveCount(0);
    await riquadro.getByRole("button", { name: "Dimentica tutto" }).click();
    await riquadro.getByRole("button", { name: "Dimentica tutto" }).click();
    await expect(riquadro.getByText("Ancora niente.", { exact: false })).toBeVisible();
  });

  test("spento non impara; i nomi non si salvano nemmeno chiedendolo direttamente", async ({ page }) => {
    await page.goto(PAGINA);
    const riquadro = page.locator("#zefiro-impara");
    const manda = async (data: object) => (await (await page.request.post("/dashboard/impara", { data })).json()).saved;
    expect(await manda({ when: "roba di mario", means: "clienti" })).toBe(false);
    expect(await manda({ when: "roba 349", means: "clienti" })).toBe(false);
    expect(await manda({ lang: "it", hello: "Gentile Mario" })).toBe(false);
    expect(await manda({ lang: "it", hello: "Gentile …", bye: "Cordiali saluti" })).toBe(true);
    await riquadro.getByLabel("Zefiro può imparare da me").uncheck();
    await expect(riquadro.getByText("Spento: non impara", { exact: false })).toBeVisible();
    expect(await manda({ when: "roba di …", means: "viaggio …" })).toBe(false);
    await page.reload();
    await expect(riquadro.getByText("Saluto: Gentile …")).toBeVisible();
    await expect(riquadro.getByText("roba di", { exact: false })).toHaveCount(0);
    await riquadro.getByLabel("Zefiro può imparare da me").check();
    await expect(riquadro.getByText("Spento: non impara", { exact: false })).toHaveCount(0);
  });

  test("chi la disattiva dall'avviso non manda niente e non lo rivede", async ({ page }) => {
    const chi = "id in (select id from auth.users where email = 'agenzia2@test.it')";
    sql(`update public.profiles set ai_preferences = ai_preferences - 'zefiro_share' where ${chi}`);
    await page.goto("/dashboard");
    const letto = pronto(page);
    await page.getByRole("button", { name: /^Zefiro/ }).last().click();
    await letto;
    await chiedi(page, "faccende noiose");
    await page.getByRole("button", { name: "Disattiva" }).click();
    await expect(page.getByText(AVVISO)).toHaveCount(0);
    expect(sql(`select ai_preferences ->> 'zefiro_share' from public.profiles where ${chi}`)).toBe("off");
    await page.goto(PAGINA);
    await expect(page.locator("#zefiro-impara").getByLabel("Aiuta Zefiro a imparare più in fretta")).not.toBeChecked();
    await chiedi(page, "faccende noiose");
    await expect(page.getByText("Non ho trovato nulla", { exact: false })).toBeVisible();
    await expect(page.getByText(AVVISO)).toHaveCount(0);
    expect(sql("select count(*) from public.zefiro_phrases where say like '%noiose%'")).toBe("0");
  });

  test("il team approva una frase e vale per tutti", async ({ browser }) => {
    const team = await browser.newContext({ storageState: statoDi("agenzia"), baseURL: process.env.E2E_SITE_URL });
    const page = await team.newPage();
    await page.goto("/dashboard/admin/domande?s=frasi");
    await expect(page.getByText("Kowalski", { exact: false })).toHaveCount(0);
    const frase = page.getByRole("form", { name: "faccende urgenti …" });
    await expect(frase).toBeVisible();
    await foto(page, "impara-team");
    // un significato che Zefiro non capisce non passa
    await frase.getByRole("textbox").fill("bla bla");
    await frase.getByRole("button", { name: "Insegna a tutti" }).click();
    await expect(page.getByText("Zefiro non capisce quel significato", { exact: false })).toBeVisible();
    await frase.getByRole("textbox").fill("viaggio …");
    await frase.getByRole("button", { name: "Insegna a tutti" }).click();
    await expect(page.getByText("«faccende urgenti …» → «viaggio …»")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Insegnate a tutti: 1" })).toBeVisible();
    await page.goto("/dashboard");
    const letto = pronto(page);
    await page.getByRole("button", { name: /^Zefiro/ }).last().click();
    await letto;
    await chiedi(page, "faccende urgenti Giappone");
    await expect(page.getByText("Ho letto: «viaggio giappone»")).toBeVisible();
    await team.close();
  });
});
