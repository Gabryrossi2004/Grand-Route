import { expect, salvando, statoDi, test } from "../utenti";

test.use({ storageState: statoDi("agenzia2") });

test("creare un cliente, cambiarlo, cercarlo, eliminarlo", async ({ page }, info) => {
  const nome = `Carla Provetti${"abcdefghijklmnopqrstuvwxyz"[info.repeatEachIndex % 26]}`; // un nome per ogni ripetizione della prova
  await page.goto("/dashboard/clients/new");
  await page.getByLabel(/^Nome e cognome/).fill(nome);
  await page.getByLabel("Email").fill(`prova${info.repeatEachIndex}@test.it`);
  await page.getByLabel("Telefono").fill("333 1234567");
  await page.locator("main form button[type=submit]").click();
  await expect(page).not.toHaveURL(/\/new$/);

  await page.goto("/dashboard/clients");
  await page.getByPlaceholder(/Cerca per nome/).fill(nome.toLowerCase());
  await page.getByRole("link", { name: nome }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(nome);
  await page.getByLabel("Telefono").fill("333 7654321");
  await salvando(page, () => page.getByRole("button", { name: "Salva modifiche" }).click());
  await page.reload();
  await expect(page.getByLabel("Telefono")).toHaveValue("333 7654321");

  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Elimina cliente" }).click();
  await expect(page).toHaveURL(/\/dashboard\/clients$/);
  await expect(page.getByText(nome, { exact: true })).toHaveCount(0);
});
