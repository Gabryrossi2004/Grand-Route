import type * as THREE_NS from "three";

// Segnaposto a goccia del mappamondo (lo stile dei Reel): cadono, rimbalzano appena e lasciano un'ombra a terra.
// Misure con il globo di raggio 1. Con «riduci movimento» compaiono già fermi.

const FALL = 0.45; // secondi di caduta
const DROP = 0.15; // altezza da cui cadono (con scala 1)
const TILT = Math.atan(0.95); // inclinati verso nord: la goccia si legge in piedi anche vista dall'alto
const HEAD_Z = 0.033;
/** Altezza e mezza larghezza della goccia in unità di scala, per calcolare quanto spazio occupa sullo schermo. */
export const PIN_HEIGHT = 0.0435;
export const PIN_HALF_WIDTH = 0.0105;

const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

export type GlobePin = {
  group: THREE_NS.Group; // a terra, sul punto esatto
  eye: THREE_NS.Object3D; // il tondo chiaro della testa (fermo anche durante la caduta)
  hit: THREE_NS.Mesh; // area di tocco, più grande della goccia
  size: number; // ingrandimento (viaggio scelto)
  fade: number; // 0 = dietro il bordo del globo, 1 = ben visibile
  play: (at: number) => void;
  landed: (now: number) => boolean;
  update: (now: number, scale: number) => void;
  remove: () => void;
};

/** Grandezza simile sullo schermo a ogni zoom, un po' più piccoli da lontano. */
export const pinScaleAt = (altitude: number) => {
  const a = altitude / 0.94;
  return 0.86 * (a < 1 ? a : Math.pow(a, 0.8));
};

export function pinFactory(T: typeof THREE_NS, parent: THREE_NS.Object3D, toVector: (lat: number, lon: number, r?: number) => THREE_NS.Vector3, still: boolean) {
  const ball = new T.SphereGeometry(0.0105, 24, 18);
  const cone = new T.ConeGeometry(0.0092, 0.029, 24);
  const dot = new T.SphereGeometry(0.005, 16, 12);
  const touch = new T.SphereGeometry(0.045, 8, 8);
  const flat = new T.PlaneGeometry(1, 1);
  const cream = new T.MeshPhongMaterial({ color: 0xfffaf0, shininess: 30, specular: 0x222222 });
  const invisible = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const bodies = new Map<number, THREE_NS.MeshPhongMaterial>();
  const bodyOf = (color: number) => {
    let m = bodies.get(color);
    if (!m) bodies.set(color, (m = new T.MeshPhongMaterial({ color, shininess: 70, specular: 0x553333 })));
    return m;
  };
  const spot = document.createElement("canvas");
  spot.width = spot.height = 64;
  const ctx = spot.getContext("2d")!;
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(8,18,36,1)");
  fade.addColorStop(0.45, "rgba(8,18,36,.55)");
  fade.addColorStop(1, "rgba(8,18,36,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const shadowTex = new T.CanvasTexture(spot);
  const up = new T.Vector3(0, 1, 0);

  const add = (lat: number, lon: number, color = 0xc8322f): GlobePin => {
    const group = new T.Group();
    const normal = toVector(lat, lon, 1).normalize();
    group.position.copy(normal).multiplyScalar(1.0006);
    // assi locali: x = est, y = nord, z = verso l'alto
    const east = new T.Vector3().crossVectors(up, normal);
    if (east.lengthSq() < 1e-6) east.set(1, 0, 0);
    east.normalize();
    group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(east, new T.Vector3().crossVectors(normal, east), normal));

    const lean = new T.Group();
    lean.rotation.x = -TILT;
    const drop = new T.Group();
    const body = bodyOf(color);
    const top = new T.Mesh(ball, body);
    top.position.z = HEAD_Z;
    const tip = new T.Mesh(cone, body);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = 0.0155;
    const pupil = new T.Mesh(dot, cream);
    pupil.position.set(0, -0.0088, 0.0345);
    for (const m of [top, tip, pupil]) m.renderOrder = 8; // sopra la rotta
    drop.add(top, tip, pupil);
    const eye = new T.Object3D();
    eye.position.copy(pupil.position);
    const hit = new T.Mesh(touch, invisible);
    hit.position.z = HEAD_Z * 0.7;
    lean.add(drop, eye, hit);
    const shadowMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false });
    const shadow = new T.Mesh(flat, shadowMat);
    shadow.position.set(0.012, 0.0035, 0.0006);
    shadow.scale.set(0.05, 0.018, 1);
    shadow.rotation.z = 0.3;
    shadow.renderOrder = 7;
    group.add(shadow, lean);
    parent.add(group);

    let start = still ? -1e9 : 1e9;
    const pin: GlobePin = {
      group,
      eye,
      hit,
      size: 1,
      fade: 1,
      play: (at) => {
        if (!still) start = at;
      },
      landed: (now) => now >= start + FALL,
      update: (now, scale) => {
        const since = now - start;
        // anche da nascosto deve restare al suo posto, per sapere quando torna visibile
        group.visible = since >= 0 && pin.fade > 0;
        if (since < 0) return;
        group.scale.setScalar(Math.max(1e-5, scale * pin.size * pin.fade));
        if (since > FALL + 1.2) {
          drop.position.z = 0;
          drop.scale.setScalar(1);
          shadowMat.opacity = 0.55;
          return;
        }
        const k = smooth(since / FALL);
        const after = since - FALL;
        const bounce = after > 0 ? Math.exp(-after * 6) * Math.sin(after * 16) * 0.16 : 0;
        const grow = Math.max(0.001, smooth(k * 2.2));
        drop.position.z = (1 - k) * DROP;
        drop.scale.set((1 + bounce) * grow, (1 + bounce) * grow, (1 - bounce) * grow);
        shadowMat.opacity = 0.55 * k;
      },
      remove: () => {
        parent.remove(group);
        shadowMat.dispose();
      },
    };
    pin.update(0, 1);
    return pin;
  };

  return {
    add,
    dispose: () => {
      for (const x of [ball, cone, dot, touch, flat, cream, invisible, shadowTex, ...bodies.values()]) x.dispose();
    },
  };
}

// ── Etichette ───────────────────────────────────────────────────────────────

export type Box = [number, number, number, number]; // sinistra, alto, destra, basso
export type TagState = { el: HTMLElement; w: number; h: number; side: number };

/**
 * Mette un'etichetta accanto al segnaposto, dove non copre altre etichette né altri segnaposto:
 * a destra, a sinistra, sotto o sopra. Si parte dal lato già usato, così girando il globo non salta.
 */
export function placeTag(tag: TagState, tipX: number, tipY: number, pinW: number, pinH: number, taken: Box[], w: number, h: number): boolean {
  const gap = 5;
  const midY = tipY - pinH * 0.45;
  const spots: [number, number][] = [
    [tipX + pinW + gap, midY - tag.h / 2],
    [tipX - pinW - gap - tag.w, midY - tag.h / 2],
    [tipX - tag.w / 2, tipY + gap],
    [tipX - tag.w / 2, tipY - pinH - gap - tag.h],
  ];
  for (let i = 0; i < spots.length; i++) {
    const side = (tag.side + i) % spots.length;
    const [x, y] = spots[side];
    const box: Box = [x - 2, y - 2, x + tag.w + 2, y + tag.h + 2];
    if (box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h) continue;
    if (taken.some((t) => box[2] > t[0] && box[0] < t[2] && box[3] > t[1] && box[1] < t[3])) continue;
    tag.side = side;
    taken.push(box);
    tag.el.style.opacity = "1";
    tag.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    return true;
  }
  tag.el.style.opacity = "0";
  return false;
}
