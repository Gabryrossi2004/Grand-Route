// Prova il programma vero con un sito finto: entrare, aprire e chiudere il riquadro, spostarsi, avvisi, sito che non risponde.
//   npm run prova          (FOTO=cartella salva le immagini; su Linux senza schermo: xvfb-run -a npm run prova)
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { _electron } = require("playwright-core");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, test) {
  for (let i = 0; i < 100; i++) {
    if (await test()) return console.log(`✓ ${what}`);
    await wait(100);
  }
  throw new Error(`Non succede: ${what}`);
}

// Il sito finto: senza accesso manda alla pagina d'ingresso, come quello vero
let inside = false;
let broken = false;
const site = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const html = (body) => res.writeHead(broken ? 503 : 200, { "content-type": "text/html; charset=utf-8" }).end(`<!doctype html><meta charset=utf-8><style>html,body{background:transparent;margin:0}</style>${body}`);
  if (url.pathname === "/zefiro-desktop") return inside || broken ? html(`<main id=qui style="position:fixed;right:0;bottom:0;width:128px;height:128px;border-radius:99px;background:#c8942f">Zefiro</main>`) : res.writeHead(307, { location: "/professionisti?next=/zefiro-desktop" }).end();
  if (url.pathname === "/professionisti") return html("<h1>Accedi</h1><a id=entra href=/entra>Entra</a>");
  if (url.pathname.startsWith("/dashboard/")) return html("<h1>Gestionale</h1>");
  if (url.pathname === "/entra") { inside = true; return res.writeHead(307, { location: "/zefiro-desktop" }).end(); }
  res.writeHead(404).end();
});
await new Promise((ready) => site.listen(0, "127.0.0.1", ready));
const origin = `http://127.0.0.1:${site.address().port}`;

const data = fs.mkdtempSync(path.join(os.tmpdir(), "zefiro-prova-"));
const args = [root, `--user-data-dir=${data}`, "--lang=it", ...(process.platform === "linux" ? ["--no-sandbox"] : [])];
const start = () => _electron.launch({ args, executablePath: require("electron"), env: { ...process.env, GR_ORIGIN: origin } });
let app = await start();
const photo = async (page, name) => process.env.FOTO && page.screenshot({ path: path.join(process.env.FOTO, `${name}.png`), omitBackground: true });
const avatar = () => app.windows().find((w) => !w.isClosed() && !/professionisti/.test(w.url()));
const bounds = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => w.isAlwaysOnTop()).getBounds());

try {
  // quello che esce verso il browser si annota invece di aprirlo
  const spy = () => app.evaluate(({ shell }) => { globalThis.fuori = []; shell.openExternal = async (url) => void globalThis.fuori.push(url); });
  const outside = () => app.evaluate(() => globalThis.fuori);
  await app.firstWindow();
  await spy();

  await until("senza accesso si vede «Clicca per entrare»", async () => (await avatar()?.locator("#testo").textContent({ timeout: 500 }).catch(() => "")) === "Clicca per entrare");
  await photo(avatar(), "entra");
  const look = await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; return { top: w.isAlwaysOnTop(), size: w.getSize(), resizable: w.isResizable() }; });
  assert.deepEqual(look, { top: true, size: [128, 128], resizable: false });

  await avatar().locator("#zefiro").click();
  await until("si apre la finestra per entrare", () => app.windows().some((w) => /professionisti/.test(w.url())));
  await app.windows().find((w) => /professionisti/.test(w.url())).locator("#entra").click();
  await until("dopo l'accesso resta solo Zefiro", async () => app.windows().length === 1 && avatar().url() === `${origin}/zefiro-desktop`);

  const page = avatar();
  const closed = await bounds();
  assert.deepEqual(await page.evaluate(() => window.grandRouteDesktop.place()), { above: true, left: true });
  await page.evaluate(() => window.grandRouteDesktop.setOpen(true));
  await until("il riquadro si apre e l'avatar non si muove", async () => {
    const b = await bounds();
    return b.width === 392 && b.x + b.width === closed.x + 128 && b.y + b.height === closed.y + 128;
  });
  await page.evaluate(() => window.grandRouteDesktop.setOpen(false));
  await until("si richiude dov'era", async () => JSON.stringify(await bounds()) === JSON.stringify(closed));

  // grande: più larga, l'avatar resta lì, si comporta come una finestra normale; richiusa torna in primo piano
  await page.evaluate(() => window.grandRouteDesktop.setOpen(true, true));
  await until("la finestra grande", async () => {
    const [b, top] = await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; return [w.getBounds(), w.isAlwaysOnTop()]; });
    return !top && b.width > 392 && b.x + b.width === closed.x + 128 && b.y + b.height === closed.y + 128;
  });
  await page.evaluate(() => window.grandRouteDesktop.setOpen(false));
  await until("richiusa, torna sopra le altre", async () => JSON.stringify(await bounds()) === JSON.stringify(closed));

  // scorciatoia da tastiera
  assert.equal(await app.evaluate(({ globalShortcut }) => globalShortcut.isRegistered("Control+Alt+Z")), true);
  console.log("✓ Ctrl+Alt+Z è di Zefiro");

  // il gestionale in una finestra del programma: solo le sue pagine, senza ponte, e con la stessa memoria per passare un file
  await page.evaluate(async () => {
    const db = await new Promise((done) => { const a = indexedDB.open("prova", 1); a.onupgradeneeded = () => a.result.createObjectStore("f"); a.onsuccess = () => done(a.result); });
    await new Promise((done) => { const t = db.transaction("f", "readwrite"); t.objectStore("f").put(new File(["Rossi"], "clienti.csv"), 1); t.oncomplete = done; });
    db.close();
    for (const p of ["https://altro.example/dashboard/x", "/professionisti", "//altro.example/dashboard/"]) window.grandRouteDesktop.openWork(p);
  });
  await wait(300);
  assert.equal(app.windows().length, 1);
  await page.evaluate(() => window.grandRouteDesktop.openWork("/dashboard/importa?da=zefiro"));
  const atWork = () => app.windows().find((w) => !w.isClosed() && /dashboard/.test(w.url()));
  await until("si apre il gestionale nel programma", () => !!atWork());
  await atWork().waitForLoadState();
  assert.deepEqual(
    await atWork().evaluate(async () => {
      const db = await new Promise((done) => { const a = indexedDB.open("prova", 1); a.onsuccess = () => done(a.result); });
      const f = await new Promise((done) => { const q = db.transaction("f").objectStore("f").get(1); q.onsuccess = () => done(q.result); });
      return [f.name, await f.text(), typeof window.grandRouteDesktop];
    }),
    ["clienti.csv", "Rossi", "undefined"],
  );
  console.log("✓ il file passa da una finestra all'altra");
  await atWork().close();
  await until("chiusa quella, Zefiro resta", () => app.windows().length === 1);

  // trascinare: il programma segue il mouse
  await app.evaluate(({ screen }) => { globalThis.mouse = { x: 500, y: 500 }; screen.getCursorScreenPoint = () => globalThis.mouse; });
  await page.evaluate(() => window.grandRouteDesktop.dragStart());
  await wait(50);
  await app.evaluate(() => { globalThis.mouse = { x: 300, y: 400 }; });
  await wait(100);
  await page.evaluate(() => window.grandRouteDesktop.dragEnd());
  await until("trascinato, si sposta senza cambiare misura", async () => JSON.stringify(await bounds()) === JSON.stringify({ ...closed, x: closed.x - 200, y: closed.y - 100 }));

  // dalla pagina escono solo pagine del nostro sito e collegamenti sicuri
  await page.evaluate(() => {
    for (const p of ["/dashboard/clients", "//altro.example/x", "https://altro.example", "file:///etc/passwd", "\\\\altro.example\\x"]) window.grandRouteDesktop.openPage(p);
    window.open("mailto:a@b.it");
    window.open("file:///etc/passwd");
  });
  await until("si aprono solo le pagine giuste", async () => JSON.stringify(await outside()) === JSON.stringify([`${origin}/dashboard/clients`, "mailto:a@b.it"]));
  // senza Outlook classico la richiesta torna indietro con un no, e la pagina apre il programma di posta
  assert.equal(await page.evaluate(() => window.grandRouteDesktop.sendMail({ to: ["a@b.it"], subject: "Prova", text: "Prova" })), "no");
  console.log("✓ senza Outlook lo dice");
  assert.equal(await page.evaluate(() => typeof window.require + typeof window.process), "undefinedundefined");

  // chiuso e riaperto: stesso posto, ancora dentro
  const place = await bounds();
  await app.close();
  app = await start();
  await app.firstWindow();
  await until("riaperto, è ancora dentro e al suo posto", async () => avatar()?.url() === `${origin}/zefiro-desktop` && JSON.stringify(await bounds()) === JSON.stringify(place));

  broken = true;
  await avatar().evaluate(() => window.location.reload()).catch(() => {});
  await until("se il sito non risponde lo dice", async () => (await avatar().locator("#testo").textContent({ timeout: 500 }).catch(() => "")) === "Non c'è rete");
  await photo(avatar(), "rete");
  broken = false;
  await avatar().locator("#zefiro").click();
  await until("un clic e riprova", () => avatar().url() === `${origin}/zefiro-desktop`);
  console.log("Programma: tutto a posto.");
} finally {
  await app.close().catch(() => {});
  site.close();
  fs.rmSync(data, { recursive: true, force: true });
}
