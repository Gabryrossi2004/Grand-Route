import type { Page } from "@playwright/test";
import { inInglese, testiItaliani } from "../inglese";
import { expect, salvando, statoDi, test } from "../utenti";

// La pagina che il programma per Windows mostra sul desktop (/zefiro-desktop). Il programma vero si prova in desktop/prova:
// qui al suo posto c'è un ponte finto che annota le richieste.
type Richiesta = [string, ...unknown[]];
const colPonte = (page: Page, posta?: string) =>
  page.addInitScript((posta) => {
    const w = window as unknown as { richieste: unknown[]; apri?: (open: boolean) => void; grandRouteDesktop: unknown };
    w.richieste = [];
    const nota = (nome: string) => (...a: unknown[]) => void w.richieste.push([nome, ...a]);
    w.grandRouteDesktop = {
      place: async () => ({ above: true, left: true }),
      setOpen: async (open: boolean, large?: boolean) => nota("setOpen")(open, !!large),
      dragStart: nota("dragStart"), dragEnd: nota("dragEnd"), openPage: nota("openPage"), openWork: nota("openWork"), notify: nota("notify"), showMenu: nota("showMenu"), setLanguage: nota("setLanguage"),
      onOpen: (f: (open: boolean) => void) => { w.apri = f; return () => {}; },
      ...(posta ? { sendMail: async (m: unknown) => { nota("sendMail")(m); return posta; } } : {}),
    };
    window.open = ((url: string) => { nota("apre")(url); return null; }) as typeof window.open;
  }, posta);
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

  test("scrive un'email e la invia con Outlook solo dopo «Invia»; se non può, apre il programma di posta", async ({ context }) => {
    for (const [posta, risposta] of [["sent", "Inviata a esempio@esempio.it con Outlook"], ["queued", "È nella Posta in uscita"], ["unsure", "Outlook non ha risposto in tempo"], ["no", "Non riesco a usare Outlook classico"]]) {
      const page = await context.newPage();
      await colPonte(page, posta);
      await page.goto("/zefiro-desktop");
      await zefiro(page).click();
      const riquadro = page.getByRole("region", { name: "Zefiro" });
      await riquadro.getByRole("textbox").fill('invia una mail a "esempio@esempio.it" chiedendo quando verranno inviati i cataloghi invernali');
      await page.keyboard.press("Enter");
      await expect(riquadro.getByLabel("A", { exact: true })).toHaveValue("esempio@esempio.it");
      await expect(riquadro.getByLabel("Oggetto")).toHaveValue("Cataloghi invernali");
      const testo = riquadro.getByRole("textbox", { name: "Testo" });
      await expect(testo).toHaveValue(/^Buongiorno,\nvorrei sapere quando verranno inviati i cataloghi invernali\.\n\nUn cordiale saluto\n[\s\S]*Viaggi Alfa$/);
      if (process.env.FOTO && posta === "sent") await page.screenshot({ path: `${process.env.FOTO}/desktop-email.png`, omitBackground: true });
      // la modifica resta anche se il riquadro si chiude e si riapre; finché non si preme Invia non parte niente
      await testo.fill("Buongiorno,\nquando arrivano i cataloghi?");
      await page.evaluate(() => (window as unknown as { apri: (open: boolean) => void }).apri(false));
      await zefiro(page).click();
      await expect(testo).toHaveValue("Buongiorno,\nquando arrivano i cataloghi?");
      expect((await richieste(page)).some(([n]) => n === "sendMail")).toBe(false);
      await riquadro.getByRole("button", { name: "Invia", exact: true }).last().click();
      await expect(riquadro.getByText(risposta)).toBeVisible();
      const fatte = await richieste(page);
      expect(fatte.filter(([n]) => n === "sendMail")).toEqual([["sendMail", { to: ["esempio@esempio.it"], subject: "Cataloghi invernali", text: "Buongiorno,\nquando arrivano i cataloghi?" }]]);
      expect(fatte.some(([n, a]) => n === "apre" && String(a).startsWith("mailto:esempio@esempio.it?subject=Cataloghi%20invernali"))).toBe(posta === "no");
      await page.close();
    }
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

  test("finestra grande: la conversazione resta e le domande di prima si rifanno con un clic", async ({ page }) => {
    await page.setViewportSize({ width: 860, height: 768 });
    await colPonte(page);
    await page.goto("/zefiro-desktop");
    await zefiro(page).click();
    await page.getByRole("button", { name: "Ingrandisci" }).click();
    expect(await richieste(page)).toContainEqual(["setOpen", true, true]);
    const riquadro = page.getByRole("region", { name: "Zefiro" });
    const barra = riquadro.getByRole("textbox");
    await barra.fill("telefono di Mario Rossi");
    await barra.press("Enter");
    await expect(riquadro.getByRole("button", { name: /^Apri scheda/ })).toBeVisible();
    await barra.fill("cosa devo fare oggi?");
    await barra.press("Enter");
    await expect(riquadro.getByText(/^Oggi non c’è niente di urgente|^Altre \d+ nella Home/).or(riquadro.locator("li button.items-start")).first()).toBeVisible();
    await expect(riquadro.getByRole("button", { name: /^Apri scheda/ })).toBeVisible(); // la risposta di prima è ancora lì
    await barra.fill("apri clienti");
    await barra.press("Enter");
    await expect.poll(() => richieste(page)).toContainEqual(["openPage", "/dashboard/clients"]);
    await expect(riquadro).toBeVisible(); // grande, resta aperta
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/desktop-grande.png`, omitBackground: true });

    await page.reload();
    await zefiro(page).click();
    await page.getByRole("button", { name: "Ingrandisci" }).click();
    await riquadro.getByRole("button", { name: "telefono di Mario Rossi" }).click();
    await expect(riquadro.getByRole("button", { name: /^Apri scheda/ })).toBeVisible();
    await riquadro.getByRole("button", { name: "Cancella tutte" }).click();
    await expect(riquadro.getByRole("button", { name: "telefono di Mario Rossi" })).toHaveCount(0);
  });

  test("promemoria all'ora giusta e riepilogo del mattino", async ({ page }) => {
    await colPonte(page);
    await page.clock.install({ time: new Date("2026-12-29T07:50:00+01:00") });
    await page.goto("/zefiro-desktop");
    await zefiro(page).click();
    const riquadro = page.getByRole("region", { name: "Zefiro" });
    await riquadro.getByRole("combobox").selectOption("08:30");
    const barra = riquadro.getByRole("textbox");
    await barra.fill("ricordami di chiamare Rossi");
    await barra.press("Enter");
    await expect(riquadro.getByText(/Quando te lo ricordo/)).toBeVisible();
    await barra.fill("ricordami di chiamare Rossi alle 8:10");
    await barra.press("Enter");
    await expect(riquadro.getByText(/martedì 29 dicembre.* 08:10.*«Chiamare Rossi»/)).toBeVisible();
    const avvisi = async () => (await richieste(page)).filter((r) => r[0] === "notify").map((r) => r[1] as { title: string; body: string; path: string });
    expect((await avvisi()).filter((a) => a.title === "Promemoria")).toHaveLength(0);
    await page.clock.runFor(21 * 60_000);
    expect((await avvisi()).filter((a) => a.title === "Promemoria")).toEqual([{ title: "Promemoria", body: "Chiamare Rossi", path: "/zefiro-desktop" }]);
    const arrivato = riquadro.getByRole("group", { name: "Promemoria: Chiamare Rossi" });
    await arrivato.getByRole("button", { name: "Tra 10 minuti" }).click();
    await expect(arrivato).toHaveCount(0);
    await page.clock.runFor(11 * 60_000);
    await expect(arrivato).toBeVisible();
    await arrivato.getByRole("button", { name: "Fatto" }).click();
    await expect(arrivato).toHaveCount(0);

    await page.clock.runFor(10 * 60_000);
    await expect.poll(async () => (await avvisi()).filter((a) => /^Buongiorno! Cose da guardare|^Oggi non c’è niente/.test(a.body)).length).toBe(1);
    await page.clock.runFor(10 * 60_000);
    expect((await avvisi()).filter((a) => /^Buongiorno! Cose da guardare|^Oggi non c’è niente/.test(a.body))).toHaveLength(1);
  });

  test("un file trascinato su Zefiro arriva già aperto nell'importazione", async ({ page }) => {
    await colPonte(page);
    await page.goto("/zefiro-desktop");
    await expect(zefiro(page)).toBeVisible();
    const trascina = (name: string, body: string) =>
      page.evaluate(([n, b]) => {
        const dt = new DataTransfer();
        dt.items.add(new File([b], n, { type: "text/csv" }));
        const main = document.querySelector("main")!;
        for (const tipo of ["dragover", "drop"]) main.dispatchEvent(new DragEvent(tipo, { bubbles: true, cancelable: true, dataTransfer: dt }));
      }, [name, body]);
    await trascina("foto.gif", "x");
    await expect(page.getByText(/Questo file non lo so leggere/)).toBeVisible();
    await page.getByRole("button", { name: "Annulla" }).click();
    await trascina("vecchi-clienti.csv", "Nome;Cognome;Email\nAda;Prova;ada.prova@example.com\n");
    await expect(page.getByText("Cosa c’è in vecchi-clienti.csv?")).toBeVisible();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/desktop-file.png`, omitBackground: true });
    await page.getByRole("button", { name: "Un elenco di clienti" }).click();
    await expect.poll(() => richieste(page)).toContainEqual(["openWork", "/dashboard/importa?da=zefiro"]);
    await page.goto("/dashboard/importa?da=zefiro");
    await expect(page.getByText("vecchi-clienti.csv")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/importa$/);
    await page.reload(); // il file si legge una volta sola
    await expect(page.getByText("vecchi-clienti.csv")).toHaveCount(0);
  });

  test("la foto di un documento apre la scheda di un nuovo cliente", async ({ page }) => {
    await colPonte(page);
    await page.goto("/zefiro-desktop");
    await expect(zefiro(page)).toBeVisible();
    await page.evaluate(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(["non è una foto"], "passaporto.jpg", { type: "image/jpeg" }));
      const main = document.querySelector("main")!;
      for (const tipo of ["dragover", "drop"]) main.dispatchEvent(new DragEvent(tipo, { bubbles: true, cancelable: true, dataTransfer: dt }));
    });
    await expect(page.getByText(/compilo la scheda di un nuovo cliente/)).toBeVisible();
    await page.getByRole("button", { name: "Un passaporto o una carta d’identità" }).click();
    await expect.poll(() => richieste(page)).toContainEqual(["openWork", "/dashboard/clients/new?da=zefiro"]);
    // il file è arrivato alla scheda (qui è rovinato apposta: lo dice)
    await page.goto("/dashboard/clients/new?da=zefiro");
    await expect(page.getByText(/Non riesco ad aprire questa foto/)).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/clients\/new$/);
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
