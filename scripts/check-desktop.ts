// Controlli sulle regole di Zefiro sul computer (desktop/logica.cjs, src/lib/zefiroDesktop.ts). Uso: npx tsx scripts/check-desktop.ts
import logic from "../desktop/logica.cjs";
import { isSummaryAsk, newAlerts } from "../src/lib/zefiroDesktop";
import { jobsFor } from "../src/lib/zefiroFile";
import { dueReminders, isReminder, parseReminder } from "../src/lib/zefiroReminder";

const { BOX, PANEL_W, PANEL_H, LARGE_W, keepInside, cornerOf, placement, openBounds, pageUrl, externalUrl, whereIs } = logic;
let done = 0;
let bad = 0;
const check = (ok: boolean, what: string) => {
  done++;
  if (!ok) {
    bad++;
    console.log("ERRORE  " + what);
  }
};

// Schermi: normale, portatile piccolo, secondo schermo a sinistra (coordinate negative), in verticale
const areas = [{ x: 0, y: 0, width: 1920, height: 1040 }, { x: 0, y: 0, width: 1280, height: 680 }, { x: -1600, y: -200, width: 1600, height: 860 }, { x: 1920, y: 0, width: 1080, height: 1880 }];
for (const area of areas) {
  const inside = (r: { x: number; y: number; width: number; height: number }) => r.x >= area.x && r.y >= area.y && r.x + r.width <= area.x + area.width && r.y + r.height <= area.y + area.height;
  check(inside({ ...cornerOf(area), width: BOX, height: BOX }), "posto di partenza dentro lo schermo");
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= 12; j++) {
      const box = keepInside({ x: area.x - 300 + ((area.width + 600) * i) / 12, y: area.y - 300 + ((area.height + 600) * j) / 12 }, area);
      const w = openBounds(box, area);
      const p = placement(box, area);
      const same = (p.left ? w.x + w.width === box.x + BOX : w.x === box.x) && (p.above ? w.y + w.height === box.y + BOX : w.y === box.y);
      if (!inside({ ...box, width: BOX, height: BOX }) || !inside(w) || !same || w.width < PANEL_W || w.height < Math.min(PANEL_H + BOX, area.height / 2)) check(false, `riquadro in ${JSON.stringify({ area, box, w })}`);
      else check(true, "");
      const big = openBounds(box, area, true);
      const still = (p.left ? big.x + big.width === box.x + BOX : big.x === box.x) && (p.above ? big.y + big.height === box.y + BOX : big.y === box.y);
      check(inside(big) && still && big.width >= w.width && big.height >= w.height && big.width <= LARGE_W, `finestra grande in ${JSON.stringify({ area, box, big })}`);
    }
}

const O = "https://pro.grandroute.it";
check(pageUrl(O, "/dashboard/clients?q=a#b") === `${O}/dashboard/clients?q=a#b`, "pagina del sito");
for (const p of ["//altro.example", "/\\altro.example", "https://altro.example", "javascript:alert(1)", "file:///c:/x", "", null, 3]) check(pageUrl(O, p) === null, `pagina rifiutata: ${p}`);
for (const u of ["https://wa.me/39", "mailto:a@b.it", "tel:+39"]) check(externalUrl(u) !== null, `collegamento buono: ${u}`);
for (const u of ["file:///c:/windows/system32/calc.exe", "javascript:1", "ms-settings:", "http://x.example", "\\\\server\\x", ""]) check(externalUrl(u) === null, `collegamento rifiutato: ${u}`);
check(whereIs(O, `${O}/zefiro-desktop?x=1`) === "zefiro" && whereIs(O, `${O}/dashboard`) === "gestionale" && whereIs(O, `${O}/verifica`) === "sito", "pagine del sito");
check(whereIs(O, "https://pro.grandroute.it.example/zefiro-desktop") === "fuori" && whereIs(O, "http://pro.grandroute.it/zefiro-desktop") === "fuori" && whereIs(O, "x") === "fuori", "un sito che gli somiglia");

// File: cosa ci si può fare
check(jobsFor(["Clienti.XLSX"]).join() === "clients,trips" && jobsFor(["giappone.pdf"]).join() === "trips,document" && jobsFor(["fronte.JPG", "retro.png"]).join() === "document" && jobsFor(["a.docx", "b.pdf"]).join() === "trips", "file che si leggono");
for (const f of [[], ["foto.gif"], ["foto.jpg", "a.pdf"], ["1.jpg", "2.jpg", "3.jpg", "4.jpg", "5.jpg"], ["a.pdf", "b.exe"], ["a.xlsx", "b.xlsx"], ["senza-estensione"]]) check(jobsFor(f).length === 0, `file rifiutati: ${f}`);

// Riepilogo
for (const q of ["Riepilogo", "il riepilogo di oggi", "cosa devo fare oggi?", "dammi il riassunto della giornata", "today’s summary", "what do I have to do today?"]) check(isSummaryAsk(q), `riepilogo: ${q}`);
for (const q of ["riepilogo del viaggio in Giappone", "chi parte oggi?", "cosa devo fare per il visto"]) check(!isSummaryAsk(q), `non è il riepilogo: ${q}`);

// Promemoria: martedì 29 dicembre 2026, ore 15:20
const at = new Date(2026, 11, 29, 15, 20);
const said: [string, string, string][] = [
  ["ricordami di chiamare Rossi domani alle 15", "30/12 15:00", "Chiamare Rossi"],
  ["Ricordami tra 20 minuti di mandare il preventivo", "29/12 15:40", "Mandare il preventivo"],
  ["ricordami fra mezz’ora di chiamare", "29/12 15:50", "Chiamare"],
  ["ricordami venerdì di prenotare il volo per il Giappone", "1/1 9:00", "Prenotare il volo per il Giappone"],
  ["ricordami alle 3 di chiamare Bianchi", "30/12 15:00", "Chiamare Bianchi"],
  ["ricordami il 5 gennaio alle 9 e mezza di pagare Hotel Roma", "5/1 9:30", "Pagare Hotel Roma"],
  ["ricordami di mandare 3 preventivi a Rossi alle 18", "29/12 18:00", "Mandare 3 preventivi a Rossi"],
  ["ricordami di chiamare Rossi per 2 camere il 12/3", "12/3 9:00", "Chiamare Rossi per 2 camere"],
  ["ricordami tra 3 giorni alle 11 di sollecitare il saldo", "1/1 11:00", "Sollecitare il saldo"],
  ["ricordami martedì alle 9 di sentire la guida", "5/1 9:00", "Sentire la guida"],
  ["remind me to call Mr Smith tomorrow at 3pm", "30/12 15:00", "Call Mr Smith"],
  ["remind me in 2 hours to send the quote", "29/12 17:20", "Send the quote"],
];
for (const [q, when, text] of said) {
  const r = parseReminder(q, at);
  const got = r.ok ? `${r.at.getDate()}/${r.at.getMonth() + 1} ${r.at.getHours()}:${String(r.at.getMinutes()).padStart(2, "0")}` : r.missing;
  check(isReminder(q) && r.ok && got === when && r.text === text, `promemoria «${q}»: ${got} ${r.ok ? r.text : ""}`);
}
for (const [q, missing] of [["ricordami di chiamare Rossi", "when"], ["ricordami domani alle 10", "what"], ["ricordami oggi alle 10 di uscire", "past"], ["ricordami alle 25 di uscire", "when"], ["ricordami il 31/2 di uscire", "when"]]) {
  const r = parseReminder(q, at);
  check(!r.ok && r.missing === missing, `promemoria da completare: ${q}`);
}
check(!isReminder("telefono di Rossi") && dueReminders([{ id: "a", at: 5, text: "" }, { id: "b", at: 9, text: "" }], 6).length === 1, "promemoria arrivati");

const now = [{ id: "clients" as const, n: 2 }, { id: "orders" as const, n: 1 }];
check(newAlerts(null, now).length === 0, "la prima volta nessuna notifica");
check(newAlerts([{ id: "clients", n: 1 }, { id: "orders", n: 1 }], now).map((a) => a.id).join() === "clients", "solo quelli cresciuti");
check(newAlerts([{ id: "clients", n: 5 }], now).map((a) => a.id).join() === "orders", "letti alcuni, niente notifica");

console.log(bad ? `${bad} controlli non superati.` : `Zefiro sul computer: ${done} controlli superati.`);
process.exit(bad ? 1 : 0);
