// Controlli sulle regole di Zefiro sul computer (desktop/logica.cjs, src/lib/zefiroDesktop.ts). Uso: npx tsx scripts/check-desktop.ts
import logic from "../desktop/logica.cjs";
import { newAlerts } from "../src/lib/zefiroDesktop";

const { BOX, PANEL_W, PANEL_H, keepInside, cornerOf, placement, openBounds, pageUrl, externalUrl, whereIs } = logic;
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
    }
}

const O = "https://pro.grandroute.it";
check(pageUrl(O, "/dashboard/clients?q=a#b") === `${O}/dashboard/clients?q=a#b`, "pagina del sito");
for (const p of ["//altro.example", "/\\altro.example", "https://altro.example", "javascript:alert(1)", "file:///c:/x", "", null, 3]) check(pageUrl(O, p) === null, `pagina rifiutata: ${p}`);
for (const u of ["https://wa.me/39", "mailto:a@b.it", "tel:+39"]) check(externalUrl(u) !== null, `collegamento buono: ${u}`);
for (const u of ["file:///c:/windows/system32/calc.exe", "javascript:1", "ms-settings:", "http://x.example", "\\\\server\\x", ""]) check(externalUrl(u) === null, `collegamento rifiutato: ${u}`);
check(whereIs(O, `${O}/zefiro-desktop?x=1`) === "zefiro" && whereIs(O, `${O}/dashboard`) === "gestionale" && whereIs(O, `${O}/verifica`) === "sito", "pagine del sito");
check(whereIs(O, "https://pro.grandroute.it.example/zefiro-desktop") === "fuori" && whereIs(O, "http://pro.grandroute.it/zefiro-desktop") === "fuori" && whereIs(O, "x") === "fuori", "un sito che gli somiglia");

const now = [{ id: "clients" as const, n: 2 }, { id: "orders" as const, n: 1 }];
check(newAlerts(null, now).length === 0, "la prima volta nessuna notifica");
check(newAlerts([{ id: "clients", n: 1 }, { id: "orders", n: 1 }], now).map((a) => a.id).join() === "clients", "solo quelli cresciuti");
check(newAlerts([{ id: "clients", n: 5 }], now).map((a) => a.id).join() === "orders", "letti alcuni, niente notifica");

console.log(bad ? `${bad} controlli non superati.` : `Zefiro sul computer: ${done} controlli superati.`);
process.exit(bad ? 1 : 0);
