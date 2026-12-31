import { expect, statoDi, test } from "../utenti";

// Le domande del mestiere dalla barra di Zefiro (docs/ZEFIRO-MESTIERE.md): senza AI, quindi si provano per davvero.
test.describe("domande del mestiere", () => {
  test.use({ storageState: statoDi("agenzia2") });

  test("risposta breve, approfondimento, testo da copiare e mete", async ({ page }) => {
    await page.goto("/dashboard");
    const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare");
    const chiedi = async (frase: string) => {
      if (!(await barra.isVisible())) await page.getByRole("button", { name: /^Zefiro/ }).last().click();
      await barra.fill(frase);
      await barra.press("Enter");
    };

    await chiedi("valigia non arrivata a Bangkok, cosa deve fare il cliente?");
    await expect(page.getByText("andare all'ufficio Lost & Found", { exact: false })).toBeVisible();
    await expect(page.getByText("Testo pronto da copiare")).toBeVisible();
    // il resto è chiuso finché non lo apre
    const resto = page.getByText("Con il codice del PIR si segue la valigia online", { exact: false });
    await expect(resto).toBeHidden();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/mestiere-valigia.png` });
    await page.getByText("Approfondisci").click();
    await expect(resto).toBeVisible();

    await chiedi("dove li mando a febbraio al caldo?");
    await expect(page.getByText("tre proposte che a febbraio", { exact: false })).toBeVisible();
    await expect(page.getByText("clima mite tutto l'anno", { exact: false })).toBeVisible();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/mestiere-mete.png` });

    await chiedi("cosa vuol dire allotment");
    await expect(page.getByText("camere o posti che un fornitore tiene riservati", { exact: false })).toBeVisible();
  });
});
