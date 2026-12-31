import { execFileSync } from "node:child_process";
import { createHash, createHmac } from "node:crypto";
import type { Page } from "@playwright/test";
import { askKey, type WebFound, type WebShown } from "../../src/lib/webAsk";
import { expect, paginaDi, statoDi, test } from "../utenti";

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

  test("spostando Zefiro la risposta resta, e la cronologia la ritrova gratis", async ({ page, browser }) => {
    salva(trovato);
    sql("delete from public.web_asks");
    await page.goto("/dashboard");
    const zefiro = page.getByRole("button", { name: /^Zefiro/ }).last();
    const cronologia = page.getByRole("region", { name: "Le tue ricerche su internet" });
    await chiedi(page, "i 5 migliori hotel 5 stelle a Sukumvit in Thailandia");
    const hotel = page.getByRole("heading", { name: "Hotel Aurora" });
    await expect(hotel).toBeVisible();
    // si trascina
    const prima = (await zefiro.boundingBox())!;
    await page.mouse.move(prima.x + 40, prima.y + 40);
    await page.mouse.down();
    await page.mouse.move(prima.x - 260, prima.y - 60, { steps: 6 });
    await expect(hotel).toBeHidden();
    await page.mouse.up();
    await expect(hotel).toBeVisible();
    expect((await zefiro.boundingBox())!.x).toBeLessThan(prima.x - 200);
    // si clicca altrove e si riapre
    await page.mouse.click(5, 5);
    await expect(hotel).toBeHidden();
    await zefiro.click();
    await expect(hotel).toBeVisible();
    // ricaricata la pagina, è nella cronologia
    await page.reload();
    await zefiro.click();
    await expect(cronologia).toBeVisible();
    await foto(page, "ricerche-cronologia");
    await cronologia.getByRole("button", { name: /i 5 migliori hotel/ }).click();
    await expect(hotel).toBeVisible();
    await expect(page.getByText("questa volta non ha usato l’AI", { exact: false })).toBeVisible();
    // la vede solo chi l'ha fatta
    const altra = await paginaDi(browser, "agenzia");
    await altra.goto("/dashboard");
    await chiedi(altra, "le mie ricerche");
    await expect(altra.getByText("Non ci sono ricerche su internet", { exact: false })).toBeVisible();
    await altra.context().close();
    // e la cancella quando vuole
    await chiedi(page, "le mie ricerche");
    await cronologia.getByRole("button", { name: "Togli dalla cronologia: i 5 migliori hotel 5 stelle a Sukumvit in Thailandia" }).click();
    await expect(page.getByText("Non ci sono ricerche su internet", { exact: false })).toBeVisible();
    expect(sql("select count(*) from public.web_asks")).toBe("0");
    await chiedi(page, "che AI sei?");
    await expect(page.getByText("Sono Zefiro, l'assistente AI di Grand Route.", { exact: false })).toBeVisible();
  });

  test("attesa, foto, risposta senza elenco e niente trovato", async ({ page }) => {
    let risposta: object = {};
    const chieste: unknown[] = [];
    await page.route("**/dashboard/cerca", async (route) => {
      if (route.request().method() !== "POST") return route.fallback(); // la cronologia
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
    expect(chieste).toEqual([{ q: "hotel di lusso a Bangkok", again: false, exact: false }]);

    risposta = { ...mostrato, hotels: false, items: [], answer: "Il traghetto parte dal Molo Beverello." };
    await chiedi(page, "cerca online il traghetto per Capri");
    await expect(page.getByText("Il traghetto parte dal Molo Beverello.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Tieni in archivio" })).toHaveCount(0);
    risposta = { why: "nothing" };
    await chiedi(page, "cerca online xyzzy");
    await expect(page.getByText("Non ho trovato niente di abbastanza sicuro", { exact: false })).toBeVisible();

    // come ci si sposta è una domanda sul mondo, non sul gestionale
    risposta = { ...mostrato, hotels: false, items: [], answer: "Barca a coda lunga: dalla spiaggia di Ao Nang, 15 minuti.\nA piedi non si arriva." };
    await chiedi(page, "come posso arrivare da Ao nang a railay bech ?");
    await expect(page.getByText("A piedi non si arriva.", { exact: false })).toBeVisible();
    await foto(page, "ricerca-come-arrivare");
    risposta = { why: "nothing" };

    // da una frase non trovata nel gestionale si può passare a internet
    await chiedi(page, "zzyzx qwrt");
    await page.getByRole("button", { name: "Cerca su internet (usa l’AI)" }).click();
    await expect(page.getByText("Non ho trovato niente di abbastanza sicuro", { exact: false })).toBeVisible();
    expect(chieste.at(-1)).toEqual({ q: "zzyzx qwrt", again: false, exact: false });
  });

  test("approvata resta per sempre: si corregge, si ricontrolla, si toglie", async ({ page }) => {
    const giorni = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
    const domanda = "come posso arrivare da Ao Nang a Railay Beach";
    const chiave = createHash("sha256").update(askKey(domanda, "it")).digest("hex");
    const barca: WebFound = { on: giorni(0), hotels: false, place: "Krabi, Thailandia", answer: "Barca a coda lunga, 15 minuti.", items: [], sources: [{ title: "Barche", url: posto.site }] };
    const testo = JSON.stringify(barca);
    sql(`delete from public.web_kept; insert into public.web_finds (ask_key, result, sign) values ('${chiave}', $t$${testo}$t$, '${firma(`find ${chiave}`, testo)}') on conflict (ask_key) do update set result = excluded.result, sign = excluded.sign, found_at = now()`);
    await page.goto("/dashboard");
    await chiedi(page, domanda);
    const approva = page.getByRole("region", { name: "È giusta, ricordala" });
    await approva.getByRole("button", { name: "È giusta, ricordala" }).click();
    await expect(page.getByText("Approvata il", { exact: false })).toBeVisible();
    expect(sql(`select kept from public.web_finds where ask_key = '${chiave}'`)).toBe("t");
    // una correzione resta dell'agenzia, la memoria comune non cambia
    await approva.getByRole("button", { name: "Correggi" }).click();
    await page.getByLabel("Correggi la risposta").fill("Barca a coda lunga, 15 minuti, 100 baht.");
    await foto(page, "ricerca-correggi");
    await approva.getByRole("button", { name: "Salva e ricorda" }).click();
    await expect(page.getByText("100 baht", { exact: false })).toBeVisible();
    await foto(page, "ricerca-approvata");
    expect(sql(`select edited from public.web_kept where ask_key = '${chiave}'`)).toBe("t");
    expect(sql(`select result like '%100 baht%' from public.web_finds where ask_key = '${chiave}'`)).toBe("f");
    // scritta in un altro modo è la stessa; scritta male si propone
    await page.reload();
    await chiedi(page, "come si va da Ao Nang a Railay Beach?");
    await expect(page.getByText("Dalla memoria di Zefiro")).toBeVisible();
    await chiedi(page, "come posso arrivare da Ao nang a railay bech ?");
    await expect(page.getByText("domanda simile", { exact: false })).toBeVisible();
    await foto(page, "ricerca-simile");
    await page.getByRole("button", { name: domanda }).click();
    await expect(page.getByText("100 baht", { exact: false })).toBeVisible();

    // dopo 40 giorni: qui l'AI non c'è, quindi resta la risposta con l'avviso
    const chi = sql(`select owner_id from public.web_kept where ask_key = '${chiave}'`);
    const vecchia = JSON.stringify({ ...barca, on: giorni(40), answer: "Barca a coda lunga, 100 baht." });
    sql(`update public.web_kept set result = $t$${vecchia}$t$, sign = '${firma(`kept ${chi} ${chiave}`, vecchia)}' where ask_key = '${chiave}'`);
    await page.reload();
    await chiedi(page, domanda);
    await expect(page.getByText("Può essere cambiata", { exact: false })).toBeVisible();
    // se il ricontrollo trova una novità, sceglie l'agente
    const nuova = JSON.stringify({ ...barca, answer: "Barca a coda lunga, 150 baht.", what: "Il prezzo è salito a 150 baht." });
    sql(`update public.web_kept set news = $t$${nuova}$t$, news_sign = '${firma(`news ${chi} ${chiave}`, nuova)}' where ask_key = '${chiave}'`);
    await page.reload();
    await chiedi(page, domanda);
    const novita = page.getByRole("region", { name: "Qualcosa è cambiato" });
    await expect(novita.getByText("Il prezzo è salito a 150 baht.")).toBeVisible();
    await foto(page, "ricerca-cambiata");
    await novita.getByRole("button", { name: "Usa quella nuova" }).click();
    await expect(novita).toHaveCount(0);
    await expect(page.getByText("Barca a coda lunga, 150 baht.")).toBeVisible();

    // nell'archivio si corregge e si toglie
    await page.goto("/dashboard/settings/zefiro");
    const elenco = page.getByRole("region", { name: "Risposte da internet approvate" });
    await expect(elenco.getByText("Barca a coda lunga, 150 baht.")).toBeVisible();
    if (process.env.FOTO) await elenco.screenshot({ path: `${process.env.FOTO}/ricerca-archivio.png` });
    page.once("dialog", (d) => void d.accept());
    await elenco.getByRole("button", { name: `Elimina: ${domanda}` }).click();
    await expect(elenco.getByText("Barca a coda lunga", { exact: false })).toHaveCount(0);
    expect(sql("select count(*) from public.web_kept")).toBe("0");
  });

  test("la foto si scarica solo con la firma del sito", async ({ page }) => {
    const apri = async (indirizzo: string, prova: string) => (await page.request.get(`/dashboard/cerca/foto?u=${encodeURIComponent(indirizzo)}&s=${prova}`)).status();
    expect(await apri("https://example.com/", "falsa")).toBe(403);
    const interno = "http://127.0.0.1:3200/";
    expect(await apri(interno, firma("photo", interno))).toBe(404);
  });
});
