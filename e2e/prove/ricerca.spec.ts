import { execFileSync } from "node:child_process";
import { createHash, createHmac } from "node:crypto";
import type { Page } from "@playwright/test";
import { askKey, type WebFound, type WebShown } from "../../src/lib/webAsk";
import { expect, statoDi, test } from "../utenti";

// Ricerche su internet dalla barra di Zefiro (docs/RICERCA-WEB.md). Qui l'AI non c'è: la prima prova usa una ricerca già in
// memoria, messa nel database come la salverebbe il sito; le altre fingono la risposta del nostro indirizzo.
const chiedi = async (page: Page, frase: string) => {
  const barra = page.getByLabel("Scrivi a Zefiro cosa vuoi fare");
  if (!(await barra.isVisible())) await page.getByRole("button", { name: /^Zefiro/ }).last().click();
  await barra.fill(frase);
  await barra.press("Enter");
};
const foto = async (page: Page, nome: string) => { if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/${nome}.png` }); };
const sql = (testo: string) => execFileSync("psql", ["-qAt", process.env.E2E_DB_URL!, "-c", testo]).toString().trim();
const posto = { name: "Hotel Aurora", area: "Sukumvit, Bangkok", why: "Vicino allo Skytrain, camere silenziose e una piscina sul tetto.", score: "Booking 8,9 · Tripadvisor 4,5", site: "https://www.hotelaurora.example/", booking: "https://www.booking.com/hotel/th/aurora-sukumvit.it.html" };
const trovato: WebFound = {
  on: new Date().toISOString().slice(0, 10), hotels: true, place: "Bangkok, Thailandia", answer: "Ecco gli hotel a 5 stelle di Sukumvit con i voti migliori.",
  items: [{ ...posto, page: posto.site }, { name: "Zenith Bangkok", area: "Thong Lo, Bangkok", why: "Suite grandi, adatto alle famiglie.", score: "Booking 9", site: null, booking: null, page: null }],
  sources: [{ title: "Hotel Aurora", url: posto.site }],
};
const impronta = createHash("sha256").update(askKey("i 5 migliori hotel 5 stelle a Sukumvit in Thailandia", "it")).digest("hex");
const firma = (cosa: string, testo: string, chiave = "solo-per-le-prove") => createHmac("sha256", chiave).update(`${cosa}\n${testo}`).digest("base64url");
const salva = (found: WebFound, chiave?: string) => {
  const testo = JSON.stringify(found);
  sql(`insert into public.web_finds (ask_key, result, sign) values ('${impronta}', $t$${testo}$t$, '${firma(`find ${impronta}`, testo, chiave)}') on conflict (ask_key) do update set result = excluded.result, sign = excluded.sign, found_at = now()`);
};

test.describe("ricerche su internet", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ storageState: statoDi("agenzia2") });

  test("una ricerca già fatta torna gratis, e l'hotel si tiene in archivio", async ({ page }) => {
    // riga scritta da qualcun altro, con un'altra firma: non si mostra
    salva({ ...trovato, answer: "Testo falso" }, "chiave-di-un-altro");
    await page.goto("/dashboard");
    await chiedi(page, "i 5 migliori hotel 5 stelle a Sukumvit in Thailandia");
    await expect(page.getByRole("link", { name: "Guarda su Google" })).toBeVisible();
    await expect(page.getByText("Testo falso")).toHaveCount(0);

    salva(trovato);
    await page.reload();
    // scritta in un altro modo è la stessa domanda
    await chiedi(page, "alberghi 5 stelle più belli a Sukumvit, Thailandia: i migliori");
    await expect(page.getByText("questa volta non ha usato l’AI", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Apri il sito: Hotel Aurora" })).toHaveAttribute("href", posto.site);
    await expect(page.getByRole("link", { name: "Booking: Hotel Aurora" })).toHaveAttribute("href", posto.booking);
    // senza un sito sicuro si cerca su Google
    await expect(page.getByRole("link", { name: "Cerca il sito: Zenith Bangkok" })).toHaveAttribute("href", /google\.com\/search\?q=Zenith/);
    await expect(page.getByRole("link", { name: "hotelaurora.example" })).toBeVisible();
    await page.getByRole("button", { name: "Tieni in archivio" }).first().click();
    await expect(page.getByText("In archivio", { exact: true })).toBeVisible();
    await foto(page, "ricerca-hotel");
    expect(sql("select place_key || '|' || name from public.hotel_library where name = 'Hotel Aurora'")).toBe("bangkok thailandia|Hotel Aurora");
    // la volta dopo è lì per primo
    await page.reload();
    await chiedi(page, "i migliori hotel 5 stelle a Sukumvit Thailandia");
    await expect(page.getByRole("region", { name: "Dal tuo archivio" }).getByText("Hotel Aurora")).toBeVisible();
  });

  test("attesa, foto, risposta senza elenco e niente trovato", async ({ page }) => {
    let risposta: object = {};
    const chieste: unknown[] = [];
    await page.route("**/dashboard/cerca", async (route) => {
      chieste.push(route.request().postDataJSON());
      await new Promise((ok) => setTimeout(ok, 300));
      await route.fulfill({ json: risposta });
    });
    await page.route("**/dashboard/cerca/foto?*", (route) => route.fulfill({ path: "public/grand-route-logo.jpg" }));
    const mostrato: WebShown = { ...trovato, kept: [], free: false, items: trovato.items.map((i) => ({ ...i, photo: i.site ? "/dashboard/cerca/foto?u=x&s=y" : null })) };
    risposta = mostrato;
    await page.goto("/dashboard");
    await chiedi(page, "cerca su internet hotel di lusso a Bangkok");
    await expect(page.getByText("Cerco su internet e controllo le fonti", { exact: false })).toBeVisible();
    await expect(page.getByRole("img", { name: "Hotel Aurora" })).toBeVisible();
    await foto(page, "ricerca-foto");
    expect(chieste).toEqual([{ q: "hotel di lusso a Bangkok", again: false }]);

    risposta = { ...mostrato, hotels: false, items: [], answer: "Il traghetto parte dal Molo Beverello." };
    await chiedi(page, "cerca online il traghetto per Capri");
    await expect(page.getByText("Il traghetto parte dal Molo Beverello.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Tieni in archivio" })).toHaveCount(0);
    risposta = { why: "nothing" };
    await chiedi(page, "cerca online xyzzy");
    await expect(page.getByText("Non ho trovato niente di abbastanza sicuro", { exact: false })).toBeVisible();

    // da una frase non trovata nel gestionale si può passare a internet
    await chiedi(page, "zzyzx qwrt");
    await page.getByRole("button", { name: "Cerca su internet (usa l’AI)" }).click();
    await expect(page.getByText("Non ho trovato niente di abbastanza sicuro", { exact: false })).toBeVisible();
    expect(chieste.at(-1)).toEqual({ q: "zzyzx qwrt", again: false });
  });

  test("la foto si scarica solo con la firma del sito", async ({ page }) => {
    const apri = async (indirizzo: string, prova: string) => (await page.request.get(`/dashboard/cerca/foto?u=${encodeURIComponent(indirizzo)}&s=${prova}`)).status();
    expect(await apri("https://example.com/", "falsa")).toBe(403);
    const interno = "http://127.0.0.1:3200/";
    expect(await apri(interno, firma("photo", interno))).toBe(404);
  });
});
