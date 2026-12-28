// Fusi orari di Zefiro: crea src/data/timeZones.json, da rifare ogni anno (o se un paese cambia le sue regole).
//
// Uso (Node aggiornato: le regole dei fusi arrivano da lì, `node -p process.versions.tz`):
//   npm i --prefix /tmp/tz @photostructure/tz-lookup
//   curl -L -o /tmp/tz/airports.csv https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv
//   npx tsx scripts/build-time-zones.ts /tmp/tz/node_modules/@photostructure/tz-lookup /tmp/tz/airports.csv
//
// Fonti, tutte di pubblico dominio: database dei fusi IANA (regole, zone.tab), tz-lookup (CC0: dalle coordinate al fuso),
// OurAirports (aeroporti) e le città del mappamondo (Natural Earth). Le regole si salvano già calcolate, così il
// risultato non dipende dalla versione del server.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { GAZETTEER } from "../src/data/placesGazetteer";
import cities from "../src/lib/geo/cities.json";

const [tzPath, airportsPath] = process.argv.slice(2);
if (!tzPath || !airportsPath) throw new Error("Servono la cartella di tz-lookup e airports.csv");
const tz = createRequire(import.meta.url)(tzPath) as ((lat: number, lon: number) => string) & { default?: (lat: number, lon: number) => string };
const lookup = tz.default ?? tz;
const FROM = 2026;
const TO = 2030;

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// ── zone → paese, dall'elenco ufficiale ──
const zoneCountry = new Map<string, string>();
const countryZones = new Map<string, string[]>();
for (const line of readFileSync("/usr/share/zoneinfo/zone.tab", "utf8").split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const [code, , zone] = line.split("\t");
  zoneCountry.set(zone, code);
  countryZones.set(code, [...(countryZones.get(code) ?? []), zone]);
}

// ── regole: scarto da UTC in minuti all'inizio e a ogni cambio dell'ora ──
const offsetAt = (zone: string, ms: number) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
      .formatToParts(ms)
      .map((x) => [x.type, Number(x.value)]),
  );
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms) / 60_000);
};
const DAY = 86_400_000;
const start = Date.UTC(FROM, 0, 1);
const end = Date.UTC(TO + 1, 0, 1);
function rule(zone: string): number[] {
  const out = [offsetAt(zone, start)];
  let last = out[0];
  for (let t = start; t < end; t += 7 * DAY) {
    const next = offsetAt(zone, Math.min(t + 7 * DAY, end));
    if (next === last) continue;
    let lo = t;
    let hi = Math.min(t + 7 * DAY, end);
    while (hi - lo > 60_000) {
      const mid = lo + Math.floor((hi - lo) / 120_000) * 60_000;
      if (offsetAt(zone, mid) === last) lo = mid;
      else hi = mid;
    }
    out.push(hi / 60_000, next);
    last = next;
  }
  return out;
}
const rules: number[][] = [];
const ruleOf = new Map<string, number>();
const zones: Record<string, number> = {};
for (const zone of [...zoneCountry.keys()].sort()) {
  const r = rule(zone);
  const key = JSON.stringify(r);
  if (!ruleOf.has(key)) {
    ruleOf.set(key, rules.length);
    rules.push(r);
  }
  zones[zone] = ruleOf.get(key)!;
}

// ── città e aeroporti ──
const names = new Map<string, Map<string, string>>(); // paese → nome → zona (a parità di nome vince la città più grande)
const add = (code: string, zone: string, raw: string) => {
  const name = normalize(raw);
  if (name.length < 4) return;
  const list = names.get(code) ?? new Map<string, string>();
  if (!list.has(name)) list.set(name, zone);
  names.set(code, list);
};
for (const p of GAZETTEER) if (p.lat !== undefined && p.lon !== undefined) {
  const zone = lookup(p.lat, p.lon);
  if (zoneCountry.get(zone) !== p.country) continue;
  for (const n of [p.it, p.en, ...p.aliases]) add(p.country, zone, n);
}
for (const [it, en, lat, lon] of cities as [string, string | 0, number, number][]) {
  const zone = lookup(lat, lon);
  const code = zoneCountry.get(zone);
  if (!code) continue;
  add(code, zone, it);
  if (en) add(code, zone, en);
}
const iata = new Map<string, Set<string>>();
const parseCsv = (line: string) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1] ?? m[2] ?? "");
const [head, ...lines] = readFileSync(airportsPath, "utf8").split("\n");
const col = Object.fromEntries(parseCsv(head).map((h, i) => [h, i]));
for (const line of lines) {
  const c = parseCsv(line);
  const code = c[col.iata_code];
  if (!/^[A-Z]{3}$/.test(code ?? "") || c[col.scheduled_service] !== "yes") continue;
  const zone = lookup(Number(c[col.latitude_deg]), Number(c[col.longitude_deg]));
  if (!zoneCountry.has(zone)) continue;
  iata.set(zone, (iata.get(zone) ?? new Set()).add(code));
}

const byZone = (list: Map<string, string>) => {
  const out: Record<string, string> = {};
  for (const [name, zone] of list) out[zone] = out[zone] ? `${out[zone]}|${name}` : name;
  return out;
};
const data = {
  years: [FROM, TO],
  rules,
  zones,
  countries: Object.fromEntries([...countryZones].sort().map(([c, z]) => [c, z])),
  names: Object.fromEntries([...names].sort().map(([c, list]) => [c, byZone(list)])),
  iata: Object.fromEntries([...iata].sort().map(([z, set]) => [z, [...set].sort().join("")])),
};
writeFileSync("src/data/timeZones.json", JSON.stringify(data) + "\n");
console.log(`fusi ${Object.keys(zones).length}, regole diverse ${rules.length}, nomi ${[...names.values()].reduce((n, l) => n + l.size, 0)}, aeroporti ${[...iata.values()].reduce((n, l) => n + l.size, 0)}, versione ${process.versions.tz}`);
