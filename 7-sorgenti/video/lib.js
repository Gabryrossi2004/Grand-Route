// strumenti condivisi dai due video (orizzontale e verticale)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const eio = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = (k) => 1 - Math.pow(1 - k, 3);
const back = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const $ = (id) => document.getElementById(id);
const css = (id, o) => Object.assign($(id).style, o);
const SW = 1170; // larghezza delle schermate originali
// Zefiro: fotogramma della sequenza registrata (12 s a 30 fps), lt = secondi da quando entra in scena
const ZF = (c, lt) => `zef/L-${c}/${String(clamp(Math.floor(lt * 30), 0, 359)).padStart(4, '0')}.png`;
const zef = (id, c, lt) => { const el = $(id); const src = ZF(c, lt); if (el.getAttribute('src') !== src) el.setAttribute('src', src); };

function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646); }

// particelle: petali, neve, sabbia, scintille
function particles(id, n, kind, W, H, seed = 7) {
  const host = $(id); const r = rng(seed); host._ps = []; host._k = kind; host._W = W; host._H = H;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'pt ' + kind; host.appendChild(d);
    host._ps.push({ d, x: r() * W, y: r() * H, s: .5 + r() * .9, sp: .6 + r() * .8, ph: r() * 6.28 });
  }
}
function updParticles(id, t) {
  const h = $(id), W = h._W, H = h._H, mod = (a, m) => ((a % m) + m) % m;
  for (const p of h._ps) {
    let x, y, rot = 0;
    if (h._k === 'petal') { y = mod(p.y + t * 110 * p.sp, H + 120) - 60; x = mod(p.x + Math.sin(t * 1.3 + p.ph) * 70 - t * 50 * p.sp, W + 120) - 60; rot = t * 120 * p.sp + p.ph * 57; }
    else if (h._k === 'snow') { y = mod(p.y + t * 80 * p.sp, H + 40) - 20; x = p.x + Math.sin(t * .9 + p.ph) * 30; }
    else { x = mod(p.x + t * 320 * p.sp, W + 200) - 100; y = p.y + Math.sin(t * 2 + p.ph) * 12; }
    p.d.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${p.s})`;
  }
}

// nuvoletta "puff" quando Zefiro cambia costume
function puff(id) {
  const host = $(id); host._c = [];
  for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'puffc'; host.appendChild(d); host._c.push({ d, a: i / 14 * 6.283 + (i % 3) * .3, r: .7 + (i % 4) * .15, s: .7 + (i % 5) * .12 }); }
  const star = []; for (let i = 0; i < 10; i++) { const d = document.createElement('div'); d.className = 'spark'; host.appendChild(d); star.push({ d, a: i / 10 * 6.283 + .2, r: 1.2 + (i % 3) * .25 }); } host._s = star;
}
function updPuff(id, k, size = 1) {
  const h = $(id); h.style.opacity = k > 0 && k < 1 ? 1 : 0;
  for (const c of h._c) { const rr = eout(k) * 150 * c.r * size; c.d.style.transform = `translate(${Math.cos(c.a) * rr - 60}px,${Math.sin(c.a) * rr * .8 - 60}px) scale(${lerp(.4, 1.25, eout(k)) * c.s * size})`; c.d.style.opacity = 1 - k * k; }
  for (const c of h._s) { const rr = eout(k) * 230 * c.r * size; c.d.style.transform = `translate(${Math.cos(c.a) * rr - 9}px,${Math.sin(c.a) * rr - 9}px) rotate(${k * 180}deg) scale(${(1 - k) * 1.4})`; }
}

// testo che entra parola per parola
function words(id) { const el = $(id); el.innerHTML = el.innerHTML.replace(/(^|>)([^<]+)(?=<|$)/g, (m, a, txt) => a + txt.split(/(\s+)/).map((w) => (/^\s+$/.test(w) || !w ? w : `<span class="w">${w}</span>`)).join('')); el._w = [...el.querySelectorAll('.w')]; }
function updWords(id, t, start, step = .09) { $(id)._w.forEach((w, i) => { const k = seg(t, start + i * step, start + i * step + .45); w.style.opacity = k; w.style.transform = `translateY(${lerp(40, 0, back(k))}px)`; }); }

// scia di scintille dietro a Zefiro in volo
function trail(id, n) { const h = $(id); h._d = []; for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'tr'; h.appendChild(d); h._d.push(d); } }
function updTrail(id, posAt, t, on) { $(id)._d.forEach((d, i) => { const [x, y] = posAt(t - (i + 1) * .045); d.style.transform = `translate(${x - 8}px,${y - 8}px) scale(${(1 - i / $(id)._d.length) * 1.3})`; d.style.opacity = on * (1 - i / $(id)._d.length) * .95; }); }

const counter = (v, k) => (v * k).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const typed = (html, k) => { const plain = html.replace(/<[^>]+>/g, ''); const n = Math.floor(plain.length * k); let out = '', c = 0; for (const part of html.split(/(<[^>]+>)/)) { if (part.startsWith('<')) { out += part; continue; } const take = Math.max(0, Math.min(part.length, n - c)); out += part.slice(0, take); c += part.length; } return out; };
const decodeAll = () => Promise.all([...document.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
