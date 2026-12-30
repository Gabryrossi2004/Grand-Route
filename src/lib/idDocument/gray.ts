// Immagini in grigio per la lettura dei documenti: poche operazioni, senza librerie, uguali nel browser e nelle prove.

export type Gray = { w: number; h: number; d: Uint8Array };

export function fromRgba(data: Uint8Array | Uint8ClampedArray, w: number, h: number): Gray {
  const channels = Math.round(data.length / (w * h)) || 4;
  const d = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < d.length; i++, p += channels) d[i] = channels < 3 ? data[p] : (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
  return { w, h, d };
}

/** Rimpicciolisce facendo la media (niente puntini), ingrandisce sfumando. */
export function scaleBy(g: Gray, k: number): Gray {
  const w = Math.max(1, Math.round(g.w * k));
  const h = Math.max(1, Math.round(g.h * k));
  if (w === g.w && h === g.h) return g;
  const d = new Uint8Array(w * h);
  if (k < 0.75) {
    const sum = integral(g);
    const W = g.w + 1;
    for (let y = 0; y < h; y++) {
      const y0 = Math.floor((y * g.h) / h);
      const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * g.h) / h));
      for (let x = 0; x < w; x++) {
        const x0 = Math.floor((x * g.w) / w);
        const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * g.w) / w));
        d[y * w + x] = (sum[y1 * W + x1] - sum[y0 * W + x1] - sum[y1 * W + x0] + sum[y0 * W + x0]) / ((x1 - x0) * (y1 - y0));
      }
    }
    return { w, h, d };
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = sample(g, ((x + 0.5) * g.w) / w - 0.5, ((y + 0.5) * g.h) / h - 0.5, 255);
  return { w, h, d };
}

function sample(g: Gray, x: number, y: number, out: number): number {
  if (x < -1 || y < -1 || x > g.w || y > g.h) return out;
  const x0 = Math.max(0, Math.min(g.w - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(g.h - 1, Math.floor(y)));
  const x1 = Math.min(g.w - 1, x0 + 1);
  const y1 = Math.min(g.h - 1, y0 + 1);
  const fx = Math.max(0, Math.min(1, x - x0));
  const fy = Math.max(0, Math.min(1, y - y0));
  const a = g.d[y0 * g.w + x0] * (1 - fx) + g.d[y0 * g.w + x1] * fx;
  const b = g.d[y1 * g.w + x0] * (1 - fx) + g.d[y1 * g.w + x1] * fx;
  return a * (1 - fy) + b * fy;
}

function integral(g: Gray): Float64Array {
  const W = g.w + 1;
  const sum = new Float64Array(W * (g.h + 1));
  for (let y = 0; y < g.h; y++) {
    let row = 0;
    for (let x = 0; x < g.w; x++) {
      row += g.d[y * g.w + x];
      sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row;
    }
  }
  return sum;
}

/** Toglie ombre e fondo colorato: ogni punto si confronta con ciò che ha attorno. Il testo resta scuro, il resto diventa bianco. */
export function flatten(g: Gray, radius = Math.round(g.w / 40), white = 0.75): Gray {
  const sum = integral(g);
  const W = g.w + 1;
  const d = new Uint8Array(g.w * g.h);
  for (let y = 0; y < g.h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(g.h, y + radius + 1);
    for (let x = 0; x < g.w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(g.w, x + radius + 1);
      const mean = (sum[y1 * W + x1] - sum[y0 * W + x1] - sum[y1 * W + x0] + sum[y0 * W + x0]) / ((x1 - x0) * (y1 - y0));
      // fondo e trame leggere (oltre `white` della luce attorno) diventano bianco pieno
      const v = ((g.d[y * g.w + x] / Math.max(12, mean) - 0.28) / (white - 0.28)) * 255;
      d[y * g.w + x] = v > 255 ? 255 : v < 0 ? 0 : v;
    }
  }
  return { w: g.w, h: g.h, d };
}

/** Media dei punti vicini: toglie la grana delle foto fatte con poca luce. */
export function soften(g: Gray): Gray {
  const d = g.d.slice();
  for (let y = 1; y < g.h - 1; y++)
    for (let x = 1; x < g.w - 1; x++) {
      const i = y * g.w + x;
      d[i] = (g.d[i] * 4 + (g.d[i - 1] + g.d[i + 1] + g.d[i - g.w] + g.d[i + g.w]) * 2 + g.d[i - g.w - 1] + g.d[i - g.w + 1] + g.d[i + g.w - 1] + g.d[i + g.w + 1]) >> 4;
    }
  return { w: g.w, h: g.h, d };
}

/** Gira in senso antiorario di `deg` gradi, allargando il foglio quanto serve. */
export function rotate(g: Gray, deg: number): Gray {
  const a = (((deg % 360) + 360) % 360);
  if (a < 0.05 || a > 359.95) return g;
  const r = (a * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const w = Math.round(Math.abs(g.w * c) + Math.abs(g.h * s));
  const h = Math.round(Math.abs(g.w * s) + Math.abs(g.h * c));
  const d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const dy = y - h / 2;
    for (let x = 0; x < w; x++) {
      const dx = x - w / 2;
      d[y * w + x] = sample(g, dx * c - dy * s + g.w / 2, dx * s + dy * c + g.h / 2, 128);
    }
  }
  return { w, h, d };
}

export function crop(g: Gray, x0: number, y0: number, x1: number, y1: number): Gray {
  const a = Math.max(0, Math.floor(x0));
  const b = Math.max(0, Math.floor(y0));
  const w = Math.max(1, Math.min(g.w, Math.ceil(x1)) - a);
  const h = Math.max(1, Math.min(g.h, Math.ceil(y1)) - b);
  const d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) d.set(g.d.subarray((b + y) * g.w + a, (b + y) * g.w + a + w), y * w);
  return { w, h, d };
}

/** Di quanti gradi girare perché le righe siano dritte (tra -45 e 45) e quanto è netta la risposta. */
export function skewOf(source: Gray, limit = 20): { deg: number; score: number } {
  const g = flatten(scaleBy(source, Math.min(1, 700 / Math.max(source.w, source.h))), 12);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.d[y * g.w + x] < 170) { xs.push(x - g.w / 2); ys.push(y - g.h / 2); }
  if (xs.length < 50) return { deg: 0, score: 0 };
  const size = Math.ceil(Math.hypot(g.w, g.h)) + 4;
  const measure = (deg: number) => {
    const s = Math.sin((deg * Math.PI) / 180);
    const c = Math.cos((deg * Math.PI) / 180);
    const bins = new Float64Array(size);
    for (let i = 0; i < xs.length; i++) bins[Math.round(ys[i] * c - xs[i] * s + size / 2)]++;
    let t = 0;
    for (let i = 1; i < size; i++) t += (bins[i] - bins[i - 1]) ** 2;
    return t / xs.length;
  };
  let deg = 0;
  let score = -1;
  const look = (from: number, to: number, step: number) => {
    for (let a = from; a <= to + 1e-9; a += step) {
      const v = measure(a);
      if (v > score) { score = v; deg = a; }
    }
  };
  look(-limit, limit, 1);
  look(deg - 1, deg + 1, 0.2);
  return { deg, score };
}
