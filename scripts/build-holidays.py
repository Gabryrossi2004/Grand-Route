#!/usr/bin/env python3
"""Genera src/data/holidays.json: festività nazionali dei paesi della Libreria e periodi di Ramadan.

Fonti (gratis, licenza MIT): libreria Python «holidays» (regole ufficiali dei calendari nazionali;
le feste islamiche sono stimate) e «hijridate» (calendario Umm al-Qura per il Ramadan).
Rigenerare ogni anno o quando servono anni nuovi:
    python3 -m venv /tmp/hv && /tmp/hv/bin/pip install holidays hijridate
    /tmp/hv/bin/python scripts/build-holidays.py
"""
import glob, json, re, sys
from datetime import date

import holidays
from hijridate import Gregorian, Hijri

YEARS = list(range(2026, 2030))
ROOT = sys.path[0] + "/.."

codes = []
for f in sorted(glob.glob(f"{ROOT}/src/data/countrySheets/*.json")):
    if f.endswith("photos.json"):
        continue
    codes += list(json.load(open(f)).keys())

# Paesi a maggioranza musulmana dove il Ramadan cambia la vita di tutti i giorni (orari, ristoranti).
RAMADAN = ["AE", "SA", "QA", "OM", "BH", "KW", "JO", "EG", "MA", "TN", "DZ", "LY", "TR", "ID", "MY", "MV", "BN", "PK",
           "BD", "IR", "IQ", "UZ", "TJ", "TM", "AZ", "SN", "ML", "NE", "MR", "GM", "SO", "DJ", "SD", "AF", "YE", "SY"]

names: list[str] = []
index: dict[str, int] = {}
def name_id(n: str) -> int:
    if n not in index:
        index[n] = len(names)
        names.append(n)
    return index[n]

out: dict[str, list] = {}
supported = holidays.list_supported_countries()
for code in codes:
    if code not in supported:
        continue
    h = holidays.country_holidays(code, years=YEARS, language="en_US")
    out[code] = [[d.isoformat(), name_id(n)] for d, n in sorted(h.items())]

ramadan = []
for hy in range(Gregorian(YEARS[0], 1, 1).to_hijri().year, Gregorian(YEARS[-1], 12, 31).to_hijri().year + 1):
    start = Hijri(hy, 9, 1).to_gregorian()
    end = Hijri(hy, 10, 1).to_gregorian()  # 1 Shawwal = Eid al-Fitr: il Ramadan finisce il giorno prima
    last = date.fromordinal(end.toordinal() - 1)
    ramadan.append([start.isoformat(), last.isoformat()])

data = {"years": [YEARS[0], YEARS[-1]], "names": names, "countries": out, "ramadan": {"countries": RAMADAN, "periods": ramadan}}
with open(f"{ROOT}/src/data/holidays.json", "w") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(out)} paesi, {sum(len(v) for v in out.values())} giorni, {len(names)} nomi, Ramadan {ramadan}")
