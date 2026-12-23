import type { Box } from "@/lib/geo/globePins";

// Nomi delle città sul mappamondo: da lontano solo le più grandi, avvicinandosi sempre di più.
// Si scrivono su un foglio trasparente sopra il globo e stanno solo dove non coprono viaggi, segnaposto e comandi.
// Dati: Natural Earth (pubblico dominio), preparati da scripts/build-cities.py.

type Row = [it: string, en: string | 0, lat: number, lon: number, zoom: number, capital: 0 | 1];
type Sprite = { image: HTMLCanvasElement; w: number; h: number };
type City = { name: string; x: number; y: number; z: number; zoom: number; capital: boolean; alpha: number; side: number; sprite: Sprite | null; w: number };

export type CityView = {
  /** Matrice del globo (rotazione) e di proiezione, per colonne come in three.js */
  world: ArrayLike<number>;
  camera: number; // distanza dal centro
  pxPerUnit: number;
  offsetY: number; // la vista si alza quando una scheda copre la parte bassa
  w: number;
  h: number;
  dt: number;
};

const FADE = 5; // comparsa e scomparsa, al secondo
const PAD = 3;

const INK = {
  antique: { text: "#1d3150", halo: "rgba(250,243,222,.92)", dot: "#1d3150", center: "#fffaf0" },
  physical: { text: "#ffffff", halo: "rgba(8,20,40,.82)", dot: "#ffffff", center: "#1d3150" },
} as const;

export class CityLabels {
  private cities: City[] = [];
  private shown = new Set<City>();
  private ctx: CanvasRenderingContext2D;
  private ink: (typeof INK)[keyof typeof INK] = INK.antique;
  private ratio = 1;
  private dirty = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private font: string,
  ) {
    this.ctx = canvas.getContext("2d")!;
  }

  load(rows: unknown, lang: "it" | "en") {
    const D = Math.PI / 180;
    this.cities = (rows as Row[]).map(([it, en, lat, lon, zoom, capital]) => ({
      name: lang === "en" && en ? en : it,
      x: Math.cos(lat * D) * Math.cos(lon * D),
      y: Math.sin(lat * D),
      z: -Math.cos(lat * D) * Math.sin(lon * D),
      zoom: zoom / 10,
      capital: capital === 1,
      alpha: 0,
      side: 0,
      sprite: null,
      w: 0,
    }));
  }

  resize(w: number, h: number, ratio: number) {
    this.ratio = ratio;
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.forget();
  }

  setStyle(style: keyof typeof INK) {
    this.ink = INK[style];
    this.forget();
  }

  private forget() {
    for (const c of this.shown) c.sprite = null;
  }

  private fontOf(c: City) {
    return `${c.capital ? 700 : 600} ${c.capital ? 12.5 : 11.5}px ${this.font}`;
  }

  /** Il nome si disegna una volta sola e poi si ricopia: scriverlo a ogni fotogramma sarebbe lento sui telefoni. */
  private spriteOf(c: City): Sprite {
    if (c.sprite) return c.sprite;
    const image = document.createElement("canvas");
    const ctx = image.getContext("2d")!;
    const w = c.w + PAD * 2;
    const h = 18;
    image.width = Math.ceil(w * this.ratio);
    image.height = Math.ceil(h * this.ratio);
    ctx.scale(this.ratio, this.ratio);
    ctx.font = this.fontOf(c);
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.ink.halo;
    ctx.strokeText(c.name, PAD, h / 2);
    ctx.fillStyle = this.ink.text;
    ctx.fillText(c.name, PAD, h / 2);
    return (c.sprite = { image, w, h });
  }

  /** `taken`: ciò che sta già sullo schermo (segnaposto, etichette dei viaggi, comandi). */
  draw(view: CityView, taken: Box[]) {
    const { ctx, ratio } = this;
    const { world: m, camera, pxPerUnit, w, h } = view;
    if (this.dirty) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.dirty = false;
    }
    if (this.cities.length === 0) return;
    // ingrandimento come nelle mappe online: 0 = tutto il mondo in 256 pixel, ogni livello raddoppia
    const zoom = Math.log2(((pxPerUnit / Math.max(0.001, camera - 1)) * 2 * Math.PI) / 256) + 0.7;
    const max = w < 520 ? 34 : 80;
    // da lontano i nomi stanno dentro il disco del globo, non sul cielo intorno
    const edge = (pxPerUnit / Math.sqrt(camera * camera - 1) - 3) ** 2;
    const inside = (b: Box) => [b[0], b[2]].every((x) => [b[1], b[3]].every((y) => (x - w / 2) ** 2 + (y - h / 2 + view.offsetY) ** 2 < edge));
    const placed: Box[] = [...taken];
    const next = new Map<City, [number, number]>();

    const place = (c: City): boolean => {
      const z = m[2] * c.x + m[6] * c.y + m[10] * c.z;
      if (z * camera < 1.04) return false; // dietro il bordo del globo
      const depth = camera - z;
      const x = w / 2 + ((m[0] * c.x + m[4] * c.y + m[8] * c.z) * pxPerUnit) / depth;
      const y = h / 2 - ((m[1] * c.x + m[5] * c.y + m[9] * c.z) * pxPerUnit) / depth - view.offsetY;
      if (x < 4 || y < 4 || x > w - 4 || y > h - 4) return false;
      if (!c.w) {
        ctx.font = this.fontOf(c);
        c.w = ctx.measureText(c.name).width;
      }
      // chi è già scritto resta finché c'è posto; per comparire serve un po' di spazio in più: così i nomi non lampeggiano
      const air = this.shown.has(c) ? 0 : 4;
      const free = (b: Box) => !placed.some((t) => b[2] + air > t[0] && b[0] - air < t[2] && b[3] + air > t[1] && b[1] - air < t[3]);
      const dot: Box = [x - 4, y - 4, x + 4, y + 4];
      if (!free(dot)) return false;
      const sides: Box[] = [
        [x + 6, y - 7, x + 7 + c.w, y + 7],
        [x - 7 - c.w, y - 7, x - 6, y + 7],
        [x - c.w / 2, y - 19, x + c.w / 2, y - 5],
        [x - c.w / 2, y + 5, x + c.w / 2, y + 19],
      ];
      for (let i = 0; i < 4; i++) {
        const side = (c.side + i) % 4;
        const box = sides[side];
        if (box[0] < 2 || box[2] > w - 2 || box[1] < 2 || box[3] > h - 2 || !inside(box) || !free(box)) continue;
        c.side = side;
        placed.push(box, dot);
        next.set(c, [x, y]);
        return true;
      }
      return false;
    };

    // le città sono già in ordine d'importanza
    for (const c of this.cities) {
      if (c.zoom > zoom || next.size >= max) break;
      place(c);
    }

    const step = Math.min(1, view.dt * FADE);
    for (const c of next.keys()) c.alpha = Math.min(1, c.alpha + step);
    for (const c of this.shown)
      if (!next.has(c)) {
        // sparisce subito: sotto potrebbe essere arrivata un'etichetta del viaggio
        c.alpha = 0;
        c.sprite = null;
      }
    this.shown = new Set(next.keys());

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const [c, [x, y]] of next) {
      const s = this.spriteOf(c);
      ctx.globalAlpha = c.alpha;
      ctx.beginPath();
      ctx.arc(x, y, c.capital ? 3.1 : 2.3, 0, 7);
      ctx.fillStyle = this.ink.dot;
      ctx.fill();
      if (c.capital) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, 7);
        ctx.fillStyle = this.ink.center;
        ctx.fill();
      }
      const left = c.side === 0 ? x + 6 : c.side === 1 ? x - 6 - c.w : x - c.w / 2;
      const top = c.side < 2 ? y - s.h / 2 : c.side === 2 ? y - 12 - s.h / 2 : y + 12 - s.h / 2;
      // a pixel interi il testo resta nitido
      ctx.drawImage(s.image, Math.round((left - PAD) * ratio) / ratio, Math.round(top * ratio) / ratio, s.image.width / ratio, s.image.height / ratio);
    }
    ctx.globalAlpha = 1;
    this.dirty = next.size > 0;
  }
}
