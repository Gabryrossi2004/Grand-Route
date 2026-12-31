import { expect, statoDi, test } from "../utenti";

// Consigli sui voli dalla barra di Zefiro (docs/VOLI.md): senza AI, quindi si provano per davvero.
test.describe("consigli sui voli", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("tratte, alleanze e bagagli", async ({ page }) => {
    await page.goto("/dashboard");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare");
    const chiedi = async (frase: string) => {
      if (!(await barra.isVisible())) await page.getByRole("button", { name: /^Zefiro/ }).last().click();
      await barra.fill(frase);
      await barra.press("Enter");
    };
    await chiedi("voli da Roma a Bangkok");
    await expect(page.getByText("Senza scalo: ITA Airways (Star Alliance)", { exact: false })).toBeVisible();
    await expect(page.getByText("Combino solo voli della stessa compagnia o della stessa alleanza", { exact: false })).toBeVisible();
    const google = page.getByRole("link", { name: /Orari e prezzi su Google Voli/ });
    await expect(google).toHaveAttribute("href", /^https:\/\/www\.google\.com\/travel\/flights/);
    await expect(google).toHaveAttribute("target", "_blank");
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/voli.png` });

    await chiedi("posso combinare ITA e Air France?");
    await expect(page.getByText("non sono nella stessa alleanza", { exact: false })).toBeVisible();

    await chiedi("bagaglio a mano Ryanair");
    await expect(page.getByText("borsa piccola gratis, 40×30×20", { exact: false })).toBeVisible();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/voli-bagaglio.png` });
  });
});
