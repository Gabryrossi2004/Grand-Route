import { inInglese, inItaliano, testiItaliani } from "../inglese";
import { PAGINE } from "../pagine";
import { expect, statoDi, test } from "../utenti";

// L'area viaggiatori in inglese: nessuna frase deve restare in italiano, nemmeno nei suggerimenti dei campi e nei nomi dei pulsanti.
test.describe("viaggiatore già entrato", () => {
  test.use({ storageState: statoDi("viaggiatore") });
  test.beforeEach(({ page }) => inInglese(page));

  for (const pagina of PAGINE.viaggiatore) {
    test(`${pagina} è tutta in inglese`, async ({ page }) => {
      await page.goto(pagina);
      expect(await testiItaliani(page)).toEqual([]);
    });
  }

  test("crea un viaggio, prepara la valigia e divide una spesa", async ({ page }) => {
    await page.goto("/viaggiatore/nuovo");
    await page.getByPlaceholder(/^Title/).fill("Summer in Portugal");
    await page.getByLabel("How many days").fill("3");
    await page.getByRole("button", { name: "Create empty trip" }).click();
    await expect(page).toHaveURL(/\/viaggiatore\/viaggi\/[0-9a-f-]{36}$/);
    const trip = page.url();
    expect(await testiItaliani(page)).toEqual([]);

    await page.goto(`${trip}/valigia`);
    await page.getByRole("button", { name: "Beach" }).click();
    await page.getByRole("button", { name: "Create the list" }).click();
    await expect(page.getByText("3 T-shirts")).toBeVisible();
    await expect(page.getByText("Flip-flops")).toBeVisible();
    expect(await testiItaliani(page)).toEqual([]);

    await page.goto(`${trip}/spese`);
    for (const name of ["Emma", "Jack"]) {
      await page.getByPlaceholder("Name").fill(name);
      await page.getByRole("button", { name: "Add", exact: true }).click();
      await expect(page.getByRole("button", { name: `Remove ${name}` })).toBeVisible();
    }
    // la virgola inglese delle migliaia non deve diventare un decimale
    await page.getByPlaceholder(/^What for/).fill("Beach house");
    await page.getByPlaceholder(/^Amount/).fill("1,250");
    await page.getByRole("button", { name: "Add expense" }).click();
    await expect(page.getByText("Total: €1,250.00")).toBeVisible();
    await expect(page.getByText("Jack pays Emma €625.00")).toBeVisible();
    // un messaggio d'errore del server
    await page.getByRole("button", { name: "Remove Emma" }).click();
    await expect(page.getByText("This person appears in some expenses: delete those first.")).toBeVisible();
    expect(await testiItaliani(page)).toEqual([]);

    // La stessa lista e le stesse spese, viste in italiano
    await inItaliano(page);
    await page.goto(`${trip}/valigia`);
    await expect(page.getByText("3 magliette")).toBeVisible();
    await page.goto(`${trip}/spese`);
    await expect(page.getByText(/^Totale: 1\.?250,00\s€$/)).toBeVisible();

    await inInglese(page);
    await page.goto(trip);
    page.on("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete trip" }).click();
    await expect(page).toHaveURL(/\/viaggiatore$/);
  });
});

for (const pagina of PAGINE.visitatore) {
  test(`${pagina} è tutta in inglese`, async ({ page }) => {
    await inInglese(page);
    await page.goto(pagina);
    expect(await testiItaliani(page)).toEqual([]);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
}

test("un amico invitato lascia i contatti in inglese", async ({ page }) => {
  await page.goto("/r/a1b2c3d4e5f6");
  await expect(page.getByRole("heading", { name: "Il tuo prossimo viaggio con Viaggi Alfa" })).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your next trip with Viaggi Alfa" })).toBeVisible();
  await page.getByPlaceholder("Your full name").fill("Jack Brown");
  await page.getByPlaceholder("Email or phone number").fill("ab");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "I’d like to be contacted" }).click();
  await expect(page.getByText("Please leave an email address or a phone number.")).toBeVisible();
  await page.getByPlaceholder("Your full name").fill("Jack Brown");
  await page.getByPlaceholder("Email or phone number").fill("jack.brown@test.it");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "I’d like to be contacted" }).click();
  await expect(page.getByText("Thank you! You’ll hear from Viaggi Alfa soon about your next trip.")).toBeVisible();
});

test("il viaggio condiviso cambia lingua con il pulsante, il programma resta com'è scritto", async ({ page }) => {
  await page.goto("/t/giappone-test");
  await expect(page.getByRole("button", { name: "Salva in PDF" })).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByText(/^The itinerary is shown in the language it was written in/)).toBeVisible();
  await expect(page.getByText("Tokyo e Asakusa").first()).toBeVisible();
});

test("dalla pagina iniziale in inglese si arriva all'accesso in inglese", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sono un viaggiatore" })).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "I’m a traveller" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "First time here? Create your account" }).click();
  await expect(page).toHaveURL(/\/clienti$/);
  expect(await testiItaliani(page)).toEqual([]);
  await expect(page).toHaveTitle("Client area");
});

test("la lingua nell'indirizzo si salva e poi si può cambiare con il pulsante", async ({ page }) => {
  await page.goto("/professionisti?lang=en&next=/dashboard/clients");
  await expect(page).toHaveURL(/\/professionisti\?next=/); // il resto dell'indirizzo non si perde
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "I’m a travel professional" })).toBeVisible();
  await page.goto("/?lang=it");
  await expect(page.getByRole("heading", { name: "Sono un professionista" })).toBeVisible();
  await page.goto("/?lang=tedesco"); // una lingua che non c'è non cambia niente
  await expect(page.getByRole("heading", { name: "Sono un professionista" })).toBeVisible();
});

test("chi si registra sceglie l'inglese e lo ritrova al nuovo accesso", async ({ page }) => {
  await page.goto("/viaggiatore/signup");
  await expect(page.getByRole("heading", { name: "Organizza il tuo viaggio" })).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Plan your trip" })).toBeVisible();
  await page.locator("#fullName").fill("Emma Smith");
  await page.locator("#email").fill("emma.smith@test.it");
  await page.locator("#password").fill("prova-inglese-1");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/viaggiatore$/);
  await page.getByRole("button", { name: "Later" }).click();
  // avanti e indietro: la scelta fatta qui resta sull'account
  await page.getByRole("button", { name: "IT", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ciao Emma!" })).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hi Emma!" })).toBeVisible();
  // anche le email dell'account (nuova password, cambio indirizzo) saranno in inglese
  const session = (await page.context().cookies()).filter((c) => /-auth-token(\.\d+)?$/.test(c.name)).sort((a, b) => a.name.localeCompare(b.name)).map((c) => c.value).join("");
  expect(JSON.parse(Buffer.from(session.replace(/^base64-/, ""), "base64url").toString()).user.user_metadata.mail_en).toBe(true);
  // un altro dispositivo: nessuna scelta ricordata, si entra dalla pagina in italiano
  await page.context().clearCookies();
  await page.goto("/clienti");
  await page.locator("#email").fill("emma.smith@test.it");
  await page.locator("#password").fill("prova-inglese-1");
  await page.getByRole("button", { name: "Accedi", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hi Emma!" })).toBeVisible();
});
