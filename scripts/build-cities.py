#!/usr/bin/env python3
"""Città del mappamondo: crea src/lib/geo/cities.json da Natural Earth (dati di pubblico dominio).

Uso: scaricare ne_10m_populated_places.geojson da github.com/nvkelso/natural-earth-vector (cartella geojson), poi
     python3 scripts/build-cities.py <file.geojson>

Ogni riga: [nome italiano, nome inglese (0 = uguale), latitudine, longitudine, zoom da cui compare × 10, 1 = capitale].
Le mete del nostro dizionario (src/data/placesGazetteer.ts) compaiono prima, anche se sono cittadine.
"""
import json
import re
import sys
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_ZOOM = 6.7
TRAVEL_ZOOM = 4.4


def key(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in s if unicodedata.category(c) != "Mn")).strip()


def like(a, b):
    return SequenceMatcher(None, key(a), key(b)).ratio()


# i nomi italiani arrivano da Wikidata: a volte sono quelli del comune o della provincia
FIX = json.loads((ROOT / "scripts/cities-names.json").read_text())

# città amate dai viaggiatori ma piccole per abitanti: compaiono prima
LOVED = """Kyoto Nara Kanazawa Hakodate Granada Toledo Salamanca Segovia Cadiz Malaga Cordoba Porto Faro Funchal Edinburgh Inverness Galway Cork Bath Oxford
Cambridge York Nice Cannes Avignon Strasbourg Salzburg Innsbruck Bruges Gent Dubrovnik Split Zadar Ljubljana Bratislava Krakow Mostar Kotor Corfu Rodos Iraklio
Santorini Mykonos Antalya Bodrum Petra Aqaba Aswan Luxor Hurghada Marrakesh Fez Essaouira Ouarzazate Tangier Chefchaouen Arusha Zanzibar Livingstone Maun Swakopmund Knysna Agra
Jodhpur Udaipur Jaisalmer Varanasi Kochi Kandy Galle Pokhara Paro Chiang~Mai Chiang~Rai Phuket Krabi Ayutthaya Siem~Reap Luang~Prabang Hue Da~Nang Hoi~An Nha~Trang Mandalay
Bagan George~Town Melaka Denpasar Yogyakarta Labuan~Bajo Kota~Kinabalu Queenstown Rotorua Cairns Hobart Papeete Noumea Nadi Cusco Arequipa Puno Ushuaia El~Calafate Bariloche Salta
San~Pedro~de~Atacama Cartagena Oaxaca Merida Cancun San~Cristobal~de~Las~Casas Antigua~Guatemala Granada Leon Liberia Key~West Savannah Charleston Santa~Fe Flagstaff Monterey Banff Jasper Québec
Kiruna Rovaniemi Bodø Ålesund Stavanger Akureyri Bergen Tallinn Vilnius Sevilla Palma Ibiza Valletta Nicosia Samarkand Bukhara Khiva Lhasa Guilin Lijiang Dali Suzhou Hangzhou Trieste Bari
Cagliari Olbia Catania Ragusa Trento Bolzano Perugia Aosta Como Rimini Ravenna Salerno Agrigento Trapani Alghero Assisi Tozeur Djerba Mendoza Colonia Trinidad Cienfuegos Varadero""".replace("\n", " ").split()
LOVED = {n.replace("~", " ") for n in LOVED}
LOVED_KEYS = {key(n) for n in LOVED}
# qui molte città hanno il nome di altre (Granada, Cambridge…): valgono solo quelle giuste
LOVED_US = {
    "US": {key(n) for n in ("Key West", "Savannah", "Charleston", "Santa Fe", "Flagstaff", "Monterey")},
    "GB": {key(n) for n in ("Edinburgh", "Inverness", "Bath", "Oxford", "Cambridge", "York")},
}
LOVED_ZOOM = 5.0
# mancano in Natural Earth: nome italiano, inglese, latitudine, longitudine (centro del paese)
MISSING = [
    ("Rimini", "Rimini", 44.06, 12.57), ("Trapani", "Trapani", 38.02, 12.51), ("Agrigento", "Agrigento", 37.31, 13.58), ("Alghero", "Alghero", 40.56, 8.32),
    ("Assisi", "Assisi", 43.07, 12.62), ("Padova", "Padua", 45.41, 11.88), ("Brescia", "Brescia", 45.54, 10.22), ("La Spezia", "La Spezia", 44.10, 9.82),
    ("Cortina d'Ampezzo", "Cortina d'Ampezzo", 46.54, 12.14), ("Avignone", "Avignon", 43.95, 4.81), ("Cannes", "Cannes", 43.55, 7.02), ("Ibiza", "Ibiza", 38.91, 1.43),
    ("Segovia", "Segovia", 40.95, -4.12), ("Cattaro", "Kotor", 42.42, 18.77), ("Santorini", "Santorini", 36.42, 25.43), ("Mykonos", "Mykonos", 37.45, 25.33),
    ("Bodrum", "Bodrum", 37.03, 27.43), ("Petra", "Petra", 30.33, 35.44), ("Essaouira", "Essaouira", 31.51, -9.77), ("Ouarzazate", "Ouarzazate", 30.92, -6.89),
    ("Chefchaouen", "Chefchaouen", 35.17, -5.27), ("Jaisalmer", "Jaisalmer", 26.92, 70.91), ("Bagan", "Bagan", 21.17, 94.86), ("Hoi An", "Hoi An", 15.88, 108.33),
    ("Malacca", "Malacca", 2.19, 102.25), ("Labuan Bajo", "Labuan Bajo", -8.49, 119.88), ("San Pedro de Atacama", "San Pedro de Atacama", -22.91, -68.20), ("Varadero", "Varadero", 23.15, -81.25),
]


def clean(p):
    p = {k: re.sub(r"[\u200b-\u200f\ufeff]", "", v) if isinstance(v, str) else v for k, v in p.items()}
    name = re.sub(r"\s+", " ", p["NAME"]).strip()
    name = {"St. Petersburg": "Saint Petersburg", "Washington, D.C.": "Washington", "Ft. Worth": "Fort Worth", "Ōsaka": "Osaka", "Kyōto": "Kyoto"}.get(name, name)
    en = (p["NAME_EN"] or name).split(",")[0].strip()
    if en.endswith(" City") and en[:-5] and like(en[:-5], name) > 0.8:
        en = en[:-5]
    if like(en, name) < 0.55 or len(en) > len(name) + 8:
        en = name
    it = (p["NAME_IT"] or name).split(",")[0].split("(")[0].strip()
    it = re.sub(r"^(comune|prefettura|municipalità|distretto|provincia|contea|contea autonoma)( rurale| urbana)? (di|del|della|dell') ?", "", it, flags=re.I).strip()
    if len(it) > max(len(name), len(en)) + 8:
        it = name
    it, en = FIX["it"].get(name, it), FIX["en"].get(name, en)
    return it[:1].upper() + it[1:], en


def main(path):
    src = (ROOT / "src/data/placesGazetteer.ts").read_text()
    travel = {}
    for m in re.finditer(r"\{ key: \"[^\"]+\", (.+?) \},?\n", src):
        row = m.group(1)
        get = lambda f: (re.search(rf'\b{f}: "([^"]*)"', row) or [None, ""])[1]
        num = lambda f: float(re.search(rf"\b{f}: (-?[\d.]+)", row)[1]) if re.search(rf"\b{f}: (-?[\d.]+)", row) else None
        if "area: true" in row or num("lat") is None or re.search(r"\b(Terme|Grotta)\b", get("it")):
            continue
        travel[(key(get("it")), get("country"))] = {"it": get("it"), "en": get("en"), "lat": num("lat"), "lon": num("lon"), "used": False}

    out = []
    for f in json.load(open(path))["features"]:
        p = f["properties"]
        if "station" in p["FEATURECLA"].lower() or p["ISO_A2"] == "AQ":
            continue
        it, en = clean(p)
        lat, lon = p["LATITUDE"], p["LONGITUDE"]
        zoom = p["MIN_ZOOM"]
        near = next((t for t in travel.values() if abs(t["lat"] - lat) < 0.35 and abs(t["lon"] - lon) < 0.45 and max(like(t["it"], it), like(t["en"], en)) > 0.75), None)
        if near:
            near["used"] = True
            it, en, zoom = near["it"], near["en"], min(zoom, TRAVEL_ZOOM)
        elif (key(p["NAME"]) in LOVED_KEYS or key(en) in LOVED_KEYS) and p["ISO_A2"] not in ("US", "GB") or key(p["NAME"]) in LOVED_US.get(p["ISO_A2"], ()):
            zoom = min(zoom, LOVED_ZOOM)
        capital = p["ADM0CAP"] == 1
        if zoom > MAX_ZOOM and p["ISO_A2"] != "IT" and not capital:
            continue
        out.append((min(zoom, 6 if capital else 9), -(p["POP_MAX"] or 0), it, en, round(lat, 2), round(lon, 2), 1 if capital else 0))
    for t in travel.values():
        if not t["used"]:
            out.append((5.4, 0, t["it"], t["en"], round(t["lat"], 2), round(t["lon"], 2), 0))
    have = {key(r[2]) for r in out}
    out += [(5.4, 0, it, en, lat, lon, 0) for it, en, lat, lon in MISSING if key(it) not in have]
    out.sort()
    rows = [[it, 0 if en == it else en, lat, lon, round(z * 10), cap] for z, _, it, en, lat, lon, cap in out]
    dest = ROOT / "src/lib/geo/cities.json"
    dest.write_text("[" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "]\n")
    print(len(rows), "città,", dest.stat().st_size // 1024, "KB; mete aggiunte:", [t["it"] for t in travel.values() if not t["used"]])


if __name__ == "__main__":
    main(sys.argv[1])
