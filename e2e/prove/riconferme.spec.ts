import { createHmac, randomUUID } from "node:crypto";
import type { APIRequestContext, Page } from "@playwright/test";
import { inInglese, testiItaliani } from "../inglese";
import { expect, statoDi, test } from "../utenti";

const PONTE = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SEGRETO = process.env.RESEND_WEBHOOK_SECRET!;
type Mail = { to: string[]; subject: string; text: string; reply_to?: string; from: string };

const partite = async (request: APIRequestContext) => (await (await request.get(`${PONTE}/__mails`)).json()) as Mail[];

// Un fornitore risponde: il testo sta «da Resend» e il sito riceve l'avviso firmato
async function risponde(request: APIRequestContext, p: { a: string; da: string; testo: string; id?: string; firma?: string; oggetto?: string }) {
  const id = p.id ?? randomUUID();
  await request.post(`${PONTE}/__received`, { data: { id, from: p.da, subject: p.oggetto ?? "Re: Riconferma", text: p.testo, html: null, headers: {}, attachments: [] } });
  const body = JSON.stringify({ type: "email.received", data: { email_id: id, from: p.da, to: [p.a] } });
  const quando = `${Math.floor(Date.now() / 1000)}`;
  const firma = p.firma ?? `v1,${createHmac("sha256", Buffer.from(SEGRETO.slice(6), "base64")).update(`msg_${id}.${quando}.${body}`).digest("base64")}`;
  const answer = await request.post("/api/email/risposte", { data: body, headers: { "content-type": "application/json", "svix-id": `msg_${id}`, "svix-timestamp": quando, "svix-signature": firma } });
  return { stato: answer.status(), corpo: await answer.json() };
}

const apri = async (page: Page) => {
  await page.goto("/dashboard/operativo?v=giorno&d=2027-03-10&riconferme=1");
  await expect(page.getByText(/^(Nessun servizio da riconfermare|No services to reconfirm)/)).toBeVisible(); // domani non c'è niente: la pagina è pronta
  await page.locator("input[type=date]").last().fill("2027-03-10");
};
const scheda = (page: Page, nome: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: nome, exact: true }) }).filter({ has: page.locator("textarea") });

test.describe("riconferme ai fornitori", () => {
  test.use({ storageState: statoDi("agenzia2") });
  test.describe.configure({ mode: "serial" });

  test("l'email parte dal sito, il «confermato» segna il servizio, il dubbio resta da leggere", async ({ page, request }, info) => {
    test.skip(info.repeatEachIndex > 0, "usa servizi fissi");
    await apri(page);

    // Oslo: conferma chiara
    const oslo = scheda(page, "Transfer Oslo");
    await oslo.getByLabel("Email").fill("info@transfer-oslo.example");
    await oslo.getByRole("button", { name: "Invia email" }).click();
    await expect(oslo.getByText("Email inviata a info@transfer-oslo.example")).toBeVisible();
    await expect(oslo.getByText("1 riconferma inviata")).toBeVisible();
    const richiesta = (await partite(request)).find((m) => m.to[0] === "info@transfer-oslo.example")!;
    expect(richiesta.reply_to).toMatch(/^[^<>@]+ <r-[0-9a-f]{32}@risposte\.prova\.example>$/); // davanti c'è il nome dell'agenzia
    expect(richiesta.text).toContain("Transfer aeroporto");
    expect(richiesta.text).toContain("basta rispondere a questa email");

    // una firma falsa o un codice inventato non fanno niente
    expect((await risponde(request, { a: richiesta.reply_to!, da: "info@transfer-oslo.example", testo: "Confermato", firma: "v1,AAAA" })).stato).toBe(401);
    expect((await risponde(request, { a: `r-${"0".repeat(32)}@risposte.prova.example`, da: "info@transfer-oslo.example", testo: "Confermato" })).corpo).toEqual({ ok: true, ignored: true });

    const id = randomUUID();
    const testo = "Buongiorno, confermato. Grazie\n\nIl giorno mer 9 mar 2027 Agenzia <noreply@mail.example> ha scritto:\n> non dimenticate le 08:30";
    expect((await risponde(request, { a: richiesta.reply_to!, da: "info@transfer-oslo.example", testo, id })).corpo).toEqual({ ok: true });
    expect((await risponde(request, { a: richiesta.reply_to!, da: "info@transfer-oslo.example", testo, id })).corpo).toEqual({ ok: true, ignored: true }); // stesso avviso due volte
    const copie = (await partite(request)).filter((m) => m.subject === "✓ Risposta di Transfer Oslo");
    expect(copie).toHaveLength(1);
    expect(copie[0].reply_to).toBe("info@transfer-oslo.example");
    expect(copie[0].text).toContain("Buongiorno, confermato. Grazie");
    expect(copie[0].text).not.toContain("non dimenticate");

    // Bergen: risponde ma cambia l'orario
    const bergen = scheda(page, "Guide Bergen");
    await bergen.getByLabel("Email").fill("booking@guide-bergen.example");
    await bergen.getByRole("button", { name: "Invia email" }).click();
    await expect(bergen.getByText("Email inviata a booking@guide-bergen.example")).toBeVisible();
    const altra = (await partite(request)).find((m) => m.to[0] === "booking@guide-bergen.example")!;
    await risponde(request, { a: altra.reply_to!, da: "booking@guide-bergen.example", testo: "Confermato, ma la guida arriva alle 11" });

    await apri(page);
    await expect(scheda(page, "Transfer Oslo").getByText("1 riconfermato")).toBeVisible();
    await expect(scheda(page, "Transfer Oslo").getByText("Letta da Zefiro: conferma")).toBeVisible();
    await expect(scheda(page, "Guide Bergen").getByText("1 riconferma inviata")).toBeVisible();
    const daLeggere = page.getByRole("region", { name: "Risposte da leggere" });
    await expect(daLeggere.getByText("Confermato, ma la guida arriva alle 11")).toBeVisible();
    await expect(page.getByLabel("1 risposta da leggere")).toBeAttached();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/riconferme.png` });

    await page.goto("/dashboard");
    await expect(page.getByText("1 risposta di un fornitore alle riconferme da leggere")).toBeVisible();

    await inInglese(page);
    await apri(page);
    await expect(page.getByRole("region", { name: "Replies to read" })).toBeVisible();
    expect((await testiItaliani(page)).filter((t) => !/Confermato, ma|Buongiorno, confermato|Transfer aeroporto|Visita guidata/.test(t))).toEqual([]);

    // le stesse riconferme stanno nella Posta, insieme ai messaggi dei partner
    await page.goto("/dashboard/posta?cartella=riconferme");
    await expect(page.getByRole("link", { name: /Guide Bergen/ })).toContainText("To read");
    expect((await testiItaliani(page)).filter((t) => !/Confermato, ma|Buongiorno, confermato/.test(t))).toEqual([]);
    await page.context().addCookies([{ name: "gr_lang", value: "it", url: process.env.E2E_SITE_URL! }]);
    await page.goto("/dashboard/posta");
    const inPosta = (nome: string) => page.getByRole("main").getByRole("link", { name: nome });
    await expect(inPosta("Transfer Oslo")).toContainText("Riconfermato");
    await expect(inPosta("Transfer Oslo")).toContainText("Riconferma servizi: mer 10 mar");
    await expect(inPosta("Guide Bergen")).toContainText("Da leggere");
    await expect(page.getByRole("link", { name: /^Riconferme\s*1$/ })).toBeVisible();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/posta.png` });
    await page.getByPlaceholder(/^Cerca per oggetto/).fill("guida arriva");
    await page.getByRole("button", { name: "Cerca", exact: true }).click();
    await expect(page.getByText(/^Risultati per «guida arriva»/)).toBeVisible();
    await expect(inPosta("Transfer Oslo")).toHaveCount(0);
    await inPosta("Guide Bergen").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Riconferma servizi: mer 10 mar");
    await expect(page.getByText("Confermato, ma la guida arriva alle 11")).toBeVisible();
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/posta-riconferma.png` });
    await expect(page.getByRole("link", { name: "Rispondi dalla tua email" })).toHaveAttribute("href", /^mailto:booking@guide-bergen\.example\?subject=Re/);
    await page.goto("/dashboard/posta?cartella=riconferme"); // aprirla vale come averla letta
    await expect(inPosta("Guide Bergen")).toContainText("Letta");

    await apri(page);
    await expect(page.getByRole("region", { name: "Risposte da leggere" })).toHaveCount(0);
    await expect(scheda(page, "Guide Bergen").getByText("Letta", { exact: true })).toBeVisible();
    await expect(page.getByLabel("1 risposta da leggere")).toHaveCount(0);

    // dalla Posta si può segnare anche la conferma scritta a parole
    await page.goto("/dashboard/posta?cartella=riconferme");
    await inPosta("Guide Bergen").click();
    await page.getByRole("button", { name: "È una conferma" }).click();
    await expect(page.getByRole("button", { name: "È una conferma" })).toHaveCount(0);
    await expect(page.getByRole("main").getByText("Riconfermato", { exact: true })).toBeVisible();
  });
});
