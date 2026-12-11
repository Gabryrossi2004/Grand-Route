// Disegno della mappa del percorso con Leaflet. Si carica solo quando si apre la mappa (import dinamico),
// insieme al suo foglio di stile: le pagine non pesano di più per chi non la apre.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { RouteStop } from "@/lib/destinationInfo";

// Immagini satellitari della NASA (GIBS, pubblico dominio, senza chiave; già usate dal mappamondo) e, sopra,
// i nomi dei luoghi e i confini (GIBS Reference, dati © OpenStreetMap). Proiezione «Web Mercator» (EPSG:3857).
const GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";
const BASE = `${GIBS}/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg`;
const FEATURES = `${GIBS}/Reference_Features_15m/default/default/GoogleMapsCompatible_Level13/{z}/{y}/{x}.png`;
const LABELS = `${GIBS}/Reference_Labels_15m/default/default/GoogleMapsCompatible_Level13/{z}/{y}/{x}.png`;

export type DrawOptions = {
  color: string;
  credits: string;
  label: (stop: RouteStop) => string;
};

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// Se le immagini satellitari non arrivano (rete, servizio fermo), sotto si disegnano i contorni dei paesi
// dai dati del mappamondo, così la mappa resta leggibile.
async function drawCountriesFallback(map: L.Map) {
  const [{ decode }, data] = await Promise.all([import("@/lib/geo/countryData"), import("@/lib/geo/countries.json")]);
  const { rings } = decode((data as unknown as { default: Parameters<typeof decode>[0] }).default ?? (data as never));
  const layer = L.layerGroup();
  for (const c of rings)
    for (const p of c.polys)
      L.polygon([p.ring.map(([lo, la]) => [la, lo] as [number, number]), ...p.holes.map((h) => h.map(([lo, la]) => [la, lo] as [number, number]))], {
        color: "#94a3b8",
        weight: 0.6,
        fillColor: "#e2e8f0",
        fillOpacity: 1,
        interactive: false,
      }).addTo(layer);
  layer.addTo(map);
  layer.eachLayer((l) => (l as L.Path).bringToBack());
}

export function drawRouteMap(el: HTMLElement, stops: RouteStop[], opts: DrawOptions): () => void {
  const map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, zoomSnap: 0.5, preferCanvas: true });
  map.attributionControl.setPrefix(false);
  el.style.background = "#dbeafe";

  let failed = 0;
  let fallback = false;
  const base = L.tileLayer(BASE, { maxNativeZoom: 8, maxZoom: 12, attribution: escapeHtml(opts.credits), crossOrigin: false });
  base.on("tileerror", () => {
    failed += 1;
    if (failed >= 4 && !fallback) {
      fallback = true;
      map.removeLayer(base);
      void drawCountriesFallback(map).catch(() => {});
    }
  });
  base.addTo(map);
  L.tileLayer(FEATURES, { maxNativeZoom: 13, maxZoom: 12, opacity: 0.7 }).addTo(map);
  L.tileLayer(LABELS, { maxNativeZoom: 13, maxZoom: 12 }).addTo(map);

  const points = stops.map((s) => L.latLng(s.latitude, s.longitude));
  if (points.length > 1) {
    L.polyline(points, { color: "#ffffff", weight: 6, opacity: 0.85 }).addTo(map);
    L.polyline(points, { color: opts.color, weight: 3, opacity: 1, dashArray: "6 6" }).addTo(map);
  }
  stops.forEach((stop, i) => {
    const icon = L.divIcon({
      className: "",
      html: `<span style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${opts.color};color:#fff;font:600 13px system-ui,sans-serif;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)">${i + 1}</span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    L.marker(points[i], { icon, keyboard: true, title: stop.place })
      .bindPopup(`<strong>${escapeHtml(stop.place)}</strong><br>${escapeHtml(opts.label(stop))}`)
      .addTo(map);
  });

  if (points.length === 1) map.setView(points[0], 8);
  else map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 9 });
  // Rotellina attiva solo dopo un clic sulla mappa: scorrendo la pagina non si ingrandisce per sbaglio
  map.once("click", () => map.scrollWheelZoom.enable());

  return () => map.remove();
}
