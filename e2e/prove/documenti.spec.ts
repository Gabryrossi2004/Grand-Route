import path from "node:path";
import type { Page } from "@playwright/test";
import { expect, statoDi, test } from "../utenti";

// Documenti finti (e2e/file, segnati «FAC-SIMILE»): la lettura avviene davvero nel browser
test.use({ storageState: statoDi("agenzia2") });
const file = (nome: string) => path.join(__dirname, "../file", nome);
const riquadro = (page: Page) => page.getByRole("group", { name: "Compila da un documento" });
const valore = (page: Page, nome: string) => page.locator(`[name="${nome}"]`);

test("la foto del passaporto compila la scheda, senza uscire dal computer", async ({ page }) => {
  test.setTimeout(90_000);
  const inviate: string[] = [];
  await page.goto("/dashboard/clients/new");
  page.on("request", (r) => r.method() !== "GET" && inviate.push(r.url()));
  await valore(page, "full_name").fill("Mario Rossi");
  await riquadro(page).locator("input[type=file]").setInputFiles(file("passaporto-finto.jpg"));
  await expect(riquadro(page).getByText("Ecco cosa ho letto")).toBeVisible({ timeout: 60_000 });
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/documento.png`, fullPage: true });
  for (const [nome, atteso] of Object.entries({
    date_of_birth: "1985-03-12", place_of_birth: "Roma (RM)", gender: "M", nationality: "Italiana",
    passport_number: "YA1234567", passport_issue_date: "2021-06-14", passport_expiry: "2031-06-13", id_card_number: "",
  })) await expect(valore(page, nome), nome).toHaveValue(atteso);
  expect(inviate).toEqual([]);

  // quello che c'è già lo cambia solo l'agente, e il resto non si perde
  await expect(valore(page, "full_name")).toHaveValue("Mario Rossi");
  await riquadro(page).getByRole("button", { name: "Usa quello del documento" }).click();
  await expect(valore(page, "full_name")).toHaveValue("Mario Giuseppe Rossi");
  await expect(valore(page, "passport_expiry")).toHaveValue("2031-06-13");

  await page.locator("main form button[type=submit]").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mario Giuseppe Rossi");
  await expect(valore(page, "passport_issue_date")).toHaveValue("2021-06-14");
  await expect(valore(page, "gender")).toHaveValue("M");
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Elimina cliente" }).click();
  await expect(page).toHaveURL(/\/dashboard\/clients$/);
});

test("fronte e retro della carta d'identità, un PDF e una foto che non si legge", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/dashboard/clients/new");
  const scegli = riquadro(page).locator("input[type=file]");
  await scegli.setInputFiles([file("carta-finta-fronte.jpg"), file("carta-finta-retro.jpg")]);
  await expect(riquadro(page).getByText("Ecco cosa ho letto")).toBeVisible({ timeout: 60_000 });
  for (const [nome, atteso] of Object.entries({
    full_name: "Maria Concetta De Luca", place_of_birth: "Reggio di Calabria (RC)", fiscal_code: "DLCMCN68S70H224P",
    id_card_number: "CA70812AA", id_card_issue_date: "2019-09-02", id_card_expiry: "2029-09-01", passport_number: "",
  })) await expect(valore(page, nome), nome).toHaveValue(atteso);

  await page.reload();
  await scegli.setInputFiles(file("passaporto-finto.pdf"));
  await expect(valore(page, "passport_number")).toHaveValue("YA1234567", { timeout: 60_000 });

  await page.reload();
  await scegli.setInputFiles("public/guide/03-nuovo-cliente.png");
  await expect(riquadro(page).getByRole("alert")).toContainText("Non riesco a leggere il documento", { timeout: 60_000 });
  await expect(valore(page, "full_name")).toHaveValue("");
});
