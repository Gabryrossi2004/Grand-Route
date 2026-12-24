import { inInglese, testiItaliani } from "../inglese";
import { PAGINE } from "../pagine";
import { CODICE, expect, salvando, statoDi, test, users, VIAGGIO } from "../utenti";

// L'area clienti in inglese: nessuna frase del sito deve restare in italiano. I testi scritti dall'agenzia restano com'erano.
test.describe("cliente già entrato", () => {
  test.use({ storageState: statoDi("cliente") });
  test.beforeEach(({ page }) => inInglese(page));

  for (const pagina of PAGINE.cliente) {
    test(`${pagina} è tutta in inglese`, async ({ page }) => {
      await page.goto(pagina);
      expect(await testiItaliani(page)).toEqual([]);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });
  }

  test("l'itinerario resta quello dell'agenzia, senza traduzioni a pagamento", async ({ page }) => {
    await page.goto(`/client/trips/${VIAGGIO}`);
    await expect(page.getByText(/^The itinerary is shown in the language your agency wrote it in/)).toBeVisible();
    await expect(page.getByText("Tokyo e Asakusa").first()).toBeVisible();
    await expect(page.getByText(/1,250\.50|1250\.50/).first()).toBeVisible();
  });

  test("Zefiro risponde in inglese con i dati del viaggio, e in italiano a chi scrive in italiano", async ({ page }) => {
    await page.goto(`/client/trips/${VIAGGIO}`);
    await page.getByRole("button", { name: "Ask Zefiro" }).click();
    const chat = page.locator("[aria-live=polite]").first();
    const chiedi = async (domanda: string) => {
      await page.getByPlaceholder("Type your question…").fill(domanda);
      await page.getByRole("button", { name: "Send the question" }).click();
      await expect(chat.getByText(domanda, { exact: true }).first()).toBeVisible();
    };
    await chiedi("Which payments do I need to make?");
    await expect(chat.getByText(/You still have €1250\.50 to pay/)).toBeVisible();
    await chiedi("When do we leave?");
    await expect(chat.getByText(/^You leave on /)).toBeVisible();
    await chiedi("Where am I sleeping?");
    await expect(chat.getByRole("link", { name: /Hotel Gracery Shinjuku/ }).first()).toHaveAttribute("href", /google\.com\/maps/);
    await chiedi("Do people leave tips?");
    await expect(chat.getByText(/tip/i).last()).toBeVisible();
    await chiedi("Quando partiamo?");
    await expect(chat.getByText(/^La partenza è /)).toBeVisible();
  });

  test("le idee per il prossimo viaggio e la richiesta di preventivo", async ({ page }) => {
    await page.goto("/client");
    await expect(page.getByRole("heading", { name: "Your next trip" })).toBeVisible();
    await page.getByRole("button", { name: /I want to go!/ }).first().click();
    await page.getByLabel("When would you like to leave?").selectOption({ label: "In 3 to 6 months" });
    await page.getByLabel("How many of you are there?").fill("2");
    await page.getByLabel("Approximate budget per person").selectOption({ label: "€1,500 – €3,000" });
    expect(await testiItaliani(page)).toEqual([]);
    // una meta aperta dall'esploratore arriva dal server, sempre in inglese
    // sempre la stessa meta: a caso uscirebbero anche nomi spagnoli («Torres del Paine») scambiati per italiano.
    // Le didascalie delle foto di tutti i paesi le controlla scripts/check-practical.ts
    await page.evaluate(() => void (Math.random = () => 0));
    await page.getByRole("button", { name: /Surprise me/ }).click();
    await expect(page.getByRole("button", { name: /Back to destinations/ })).toBeVisible();
    expect(await testiItaliani(page)).toEqual([]);
  });

  test("la lingua scelta resta sull'account e si torna all'italiano con un tocco", async ({ page }) => {
    await page.goto("/client/account");
    await salvando(page, () => page.getByRole("button", { name: "IT", exact: true }).first().click());
    await expect(page.getByRole("heading", { name: "Il mio account" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "it");
    await salvando(page, () => page.getByRole("button", { name: "EN", exact: true }).first().click());
    await expect(page.getByRole("heading", { name: "My account" })).toBeVisible();
    // un altro dispositivo, dove il sito è in italiano: all'accesso torna l'inglese
    await page.context().clearCookies();
    await page.goto("/clienti");
    await page.locator("#email").fill(users.cliente.email);
    await page.locator("#password").fill(users.cliente.password);
    await page.getByRole("button", { name: "Accedi", exact: true }).click();
    await page.locator("#code").fill(CODICE);
    await page.getByRole("button", { name: "Conferma" }).click();
    await expect(page.getByRole("heading", { name: "Your trips" })).toBeVisible();
    // si lascia tutto in italiano per le altre prove
    await salvando(page, () => page.getByRole("button", { name: "IT", exact: true }).first().click());
    await expect(page.getByRole("heading", { name: "I tuoi viaggi" })).toBeVisible();
  });
});

test("la registrazione del cliente è tutta in inglese", async ({ page }) => {
  await inInglese(page);
  await page.goto("/client/signup");
  expect(await testiItaliani(page)).toEqual([]);
});

test("il viaggio condiviso resta in italiano, come i testi dell'agenzia", async ({ page }) => {
  await inInglese(page);
  await page.goto("/t/giappone-test");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.getByRole("button", { name: /PDF/ })).toHaveText(/Salva/);
});
