import type { Page } from "@playwright/test";
import { inInglese, testiItaliani } from "../inglese";
import { expect, salvando, statoDi, test } from "../utenti";

// La pagina che il programma per Windows mostra sul desktop (/zefiro-desktop). Il programma vero si prova in desktop/prova:
// qui al suo posto c'è un ponte finto che annota le richieste.
type Richiesta = [string, ...unknown[]];
const colPonte = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { richieste: unknown[]; apri?: (open: boolean) => void; grandRouteDesktop: unknown };
    w.richieste = [];
    const nota = (nome: string) => (...a: unknown[]) => void w.richieste.push([nome, ...a]);
    w.grandRouteDesktop = {
      place: async () => ({ above: true, left: true }),
      setOpen: async (open: boolean) => nota("setOpen")(open),
      dragStart: nota("dragStart"), dragEnd: nota("dragEnd"), openPage: nota("openPage"), notify: nota("notify"), showMenu: nota("showMenu"), setLanguage: nota("setLanguage"),
      onOpen: (f: (open: boolean) => void) => { w.apri = f; return () => {}; },
    };
  });
const richieste = (page: Page) => page.evaluate(() => (window as unknown as { richieste: Richiesta[] }).richieste);
const zefiro = (page: Page) => page.getByRole("button", { name: /^Zefiro: clic/ });
const accendi = async (page: Page, on: boolean) => {
  await page.goto("/dashboard/settings#zefiro-desktop");
  await salvando(page, () => page.getByLabel("Permetti Zefiro sul computer per la mia agenzia").setChecked(on));
};

test.describe("Zefiro sul computer", () => {
  test.use({ storageState: statoDi("agenzia"), viewport: { width: 392, height: 688 } });
  test.describe.configure({ mode: "serial" });

  test("spento finché il titolare non lo accende; acceso risponde e apre le pagine nel browser", async ({ page }) => {
    await colPonte(page);
    await page.goto("/zefiro-desktop");
    await zefiro(page).click();
    await expect(page.getByText("Zefiro sul computer è spento")).toBeVisible();
    await page.getByRole("button", { name: "Apri le Impostazioni" }).click();
    expect(await richieste(page)).toContainEqual(["openPage", "/dashboard/settings#zefiro-desktop"]);

    await accendi(page, true);
    await page.goto("/zefiro-desktop");
    await zefiro(page).click();
    await expect(page.getByRole("heading", { name: "Dimmi, cosa ti serve?" })).toBeVisible();
    await expect(page.getByRole("searchbox").or(page.getByRole("textbox")).first()).toBeFocused();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/desktop.png`, omitBackground: true });

    // una pagina: si apre nel browser e il riquadro si chiude
    await page.keyboard.type("apri clienti");
    await page.keyboard.press("Enter");
    await expect.poll(() => richieste(page)).toContainEqual(["openPage", "/dashboard/clients"]);
    await expect(page.getByRole("heading", { name: "Dimmi, cosa ti serve?" })).toHaveCount(0);

    // una domanda: la risposta resta nel riquadro
    await zefiro(page).click();
    const barra = page.getByRole("region", { name: "Zefiro" }).getByRole("textbox");
    await barra.fill("telefono di Mario Rossi");
    await barra.press("Enter");
    await expect(page.getByRole("region", { name: "Zefiro" }).getByRole("button", { name: /^Apri scheda/ })).toBeVisible();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/desktop-risposta.png`, omitBackground: true });

    // clic fuori: è il programma a chiedere di chiudere
    await page.evaluate(() => (window as unknown as { apri: (open: boolean) => void }).apri(false));
    await expect(page.getByRole("region", { name: "Zefiro" })).toHaveCount(0);
  });

  test("trascinandolo si sposta e non si apre; gli avvisi nuovi diventano una notifica", async ({ page }) => {
    await colPonte(page);
    let avvisi = [{ id: "clients", n: 50 }];
    await page.route("**/zefiro-desktop/avvisi", (route) => route.fulfill({ json: { alerts: avvisi, version: "locale" } }));
    await page.clock.install();
    await page.goto("/zefiro-desktop");
    await expect(zefiro(page)).toBeVisible();
    const qui = (await zefiro(page).boundingBox())!;
    await page.mouse.move(qui.x + 60, qui.y + 60);
    await page.mouse.down();
    await page.mouse.move(qui.x + 20, qui.y + 20, { steps: 4 });
    await page.mouse.up();
    expect((await richieste(page)).map((r) => r[0]).filter((n) => n.startsWith("drag"))).toEqual(["dragStart", "dragEnd"]);
    await expect(page.getByRole("region", { name: "Zefiro" })).toHaveCount(0);

    await page.clock.runFor(5 * 60_000 + 1000);
    await expect.poll(async () => (await richieste(page)).filter((r) => r[0] === "notify")).toEqual([["notify", { title: "Zefiro", body: "Un cliente ti ha scritto.", path: "/dashboard/messages" }]]);
    avvisi = [{ id: "clients", n: 50 }]; // niente di nuovo: nessun'altra notifica
    await page.clock.runFor(5 * 60_000 + 1000);
    expect((await richieste(page)).filter((r) => r[0] === "notify")).toHaveLength(1);
    await zefiro(page).click();
    await page.getByRole("button", { name: /Messaggi dei clienti/ }).click();
    expect(await richieste(page)).toContainEqual(["openPage", "/dashboard/messages"]);
  });

  test("in inglese, e nel browser senza programma", async ({ page }) => {
    await page.goto("/zefiro-desktop");
    await expect(page.getByRole("heading", { name: "Questa pagina è per il programma" })).toBeVisible();
    await colPonte(page);
    await inInglese(page);
    await page.goto("/zefiro-desktop");
    await page.getByRole("button", { name: /^Zefiro: click/ }).click();
    await expect(page.getByRole("heading", { name: "Tell me, what do you need?" })).toBeVisible();
    expect(await richieste(page)).toContainEqual(["setLanguage", "en"]);
    expect(await testiItaliani(page)).toEqual([]);
    await page.context().addCookies([{ name: "gr_lang", value: "it", url: process.env.E2E_SITE_URL! }]);
    await accendi(page, false);
  });

  test("non è per i fornitori", async ({ browser }) => {
    const context = await browser.newContext({ storageState: statoDi("guida"), baseURL: process.env.E2E_SITE_URL });
    const page = await context.newPage();
    await colPonte(page);
    await page.goto("/zefiro-desktop");
    await zefiro(page).click();
    await expect(page.getByText("Questo account non può usarlo")).toBeVisible();
    await context.close();
  });
});
