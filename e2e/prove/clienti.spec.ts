import { expect, statoDi, test } from "../utenti";

test.use({ storageState: statoDi("agenzia2") });

test("creare un cliente, cambiarlo, cercarlo, eliminarlo", async ({ page }) => {
  await page.goto("/dashboard/clients/new");
  await page.getByLabel(/^Nome e cognome/).fill("Carla Provetti");
  await page.getByLabel("Email").fill("carla.provetti@test.it");
  await page.getByLabel("Telefono").fill("333 1234567");
  await page.locator("main form button[type=submit]").click();
  await expect(page).not.toHaveURL(/\/new$/);

  await page.goto("/dashboard/clients");
  await page.getByPlaceholder(/Cerca per nome/).fill("provetti");
  await page.getByRole("link", { name: /Carla Provetti/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Carla Provetti");
  await page.getByLabel("Telefono").fill("333 7654321");
  await page.getByRole("button", { name: "Salva modifiche" }).click();
  await expect(page.getByRole("button", { name: "Salva modifiche" })).toBeEnabled();
  await expect(async () => {
    await page.reload();
    await expect(page.getByLabel("Telefono")).toHaveValue("333 7654321", { timeout: 1000 });
  }).toPass({ timeout: 10_000 });

  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Elimina cliente" }).click();
  await expect(page).toHaveURL(/\/dashboard\/clients$/);
  await expect(page.getByText("Carla Provetti")).toHaveCount(0);
});
