// Le regole del programma che si possono provare senza aprire finestre (scripts/check-desktop.ts).
// Le stesse misure sono in src/components/desktop/DesktopZefiro.tsx.
const BOX = 128;
const PANEL_W = 392;
const PANEL_H = 560;
// la finestra grande, quando c'è spazio
const LARGE_W = 860;
const LARGE_H = 640;
const MARGIN = 16;
const HOME = "/zefiro-desktop";

const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

/** L'avatar resta tutto dentro lo schermo (senza la barra di Windows). */
const keepInside = (box, area) => ({ x: Math.round(clamp(box.x, area.x, area.x + area.width - BOX)), y: Math.round(clamp(box.y, area.y, area.y + area.height - BOX)) });

/** Posto di partenza: in basso a destra. */
const cornerOf = (area) => ({ x: area.x + area.width - BOX - MARGIN, y: area.y + area.height - BOX - MARGIN });

/** Il riquadro si apre dalla parte dove c'è più spazio. */
const placement = (box, area) => ({ above: box.y + BOX / 2 >= area.y + area.height / 2, left: box.x + BOX / 2 >= area.x + area.width / 2 });

/** La finestra aperta: l'avatar non si muove, il resto cresce attorno senza uscire dallo schermo. */
function openBounds(box, area, large = false) {
  const { above, left } = placement(box, area);
  const room = above ? box.y + BOX - area.y : area.y + area.height - box.y;
  const side = left ? box.x + BOX - area.x : area.x + area.width - box.x;
  const height = Math.round(Math.min((large ? LARGE_H : PANEL_H) + BOX, room));
  const width = Math.round(Math.min(large ? LARGE_W : PANEL_W, side));
  return { x: left ? box.x + BOX - width : box.x, y: above ? box.y + BOX - height : box.y, width, height };
}

/** Una pagina del gestionale da aprire nel browser: solo del nostro sito, qualunque cosa chieda la pagina. */
function pageUrl(origin, path) {
  if (typeof path !== "string" || !path.startsWith("/")) return null;
  try {
    const url = new URL(path, origin);
    return url.origin === origin ? url.href : null;
  } catch {
    return null;
  }
}

/** Collegamenti che possono uscire dal programma (chiama, scrivi un'email, apri un sito). */
function externalUrl(raw) {
  try {
    const url = new URL(raw);
    return ["https:", "mailto:", "tel:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** Dove si trova la finestra: la pagina di Zefiro, il gestionale (si è dentro), un'altra pagina del sito, o fuori. */
function whereIs(origin, raw) {
  try {
    const url = new URL(raw);
    if (url.origin !== origin) return "fuori";
    if (url.pathname === HOME) return "zefiro";
    return url.pathname === "/dashboard" || url.pathname.startsWith("/dashboard/") ? "gestionale" : "sito";
  } catch {
    return "fuori";
  }
}

module.exports = { BOX, PANEL_W, PANEL_H, LARGE_W, LARGE_H, HOME, keepInside, cornerOf, placement, openBounds, pageUrl, externalUrl, whereIs };
