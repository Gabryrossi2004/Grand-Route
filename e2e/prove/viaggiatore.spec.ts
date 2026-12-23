import { expect, statoDi, test } from "../utenti";

test.use({ storageState: statoDi("viaggiatore") });

test("un viaggiatore crea un viaggio vuoto e lo elimina", async ({ page }) => {
  await page.goto("/viaggiatore/nuovo");
  await page.getByPlaceholder(/^Titolo/).fill("Prova Portogallo");
  await page.getByLabel("Quanti giorni").fill("4");
  await page.getByRole("button", { name: "Crea il viaggio vuoto" }).click();
  await expect(page).toHaveURL(/\/viaggiatore\/viaggi\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prova Portogallo");
  await expect(page.getByRole("complementary").getByRole("button", { name: /^Giorno \d/ })).toHaveCount(4);
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Elimina il viaggio" }).click();
  await expect(page).toHaveURL(/\/viaggiatore$/);
  await expect(page.getByText("Prova Portogallo")).toHaveCount(0);
});
