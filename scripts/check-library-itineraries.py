#!/usr/bin/env python3
"""Controllo degli itinerari della libreria (src/data/countryGuides e la versione inglese).

Segnala: programmi con un numero di giorni diverso dalla durata, notti del percorso
(i numeri tra parentesi) che non tornano con i giorni, tipi di attività sconosciuti.
Se il primo giorno è il volo notturno («Partenza dall'Italia»), le notti sono giorni - 2.
Uso: python3 scripts/check-library-itineraries.py
"""
import glob, json, re

TYPES = {"volo", "alloggio", "transfer", "treno", "traghetto", "crociera", "ristorante", "attivita", "info", "altro"}
OVERNIGHT = {"Partenza dall'Italia", "Departure from Italy"}
problems = 0
for path in sorted(glob.glob("src/data/countryGuides/*.json") + glob.glob("src/data/en/countryGuides/*.json")):
    data = json.load(open(path))
    for code, country in data.items():
        for it in country.get("itineraries", []):
            plan = it.get("plan") or []
            if not plan:
                continue
            where = f"{path.split('/')[-1]} {code} «{it['title']}»"
            if len(plan) != it["days"]:
                print(f"GIORNI  {where}: programma {len(plan)}, durata {it['days']}")
                problems += 1
            nights = sum(int(n) for n in re.findall(r"\((\d+)\)", it["route"]))
            expected = it["days"] - (2 if plan[0]["t"] in OVERNIGHT else 1)
            if nights and nights != expected:
                print(f"NOTTI   {where}: percorso {nights}, attese {expected}")
                problems += 1
            for day in plan:
                for line in day["a"]:
                    if line.count("|") != 3 or line.split("|")[0] not in TYPES:
                        print(f"RIGA    {where}: {line}")
                        problems += 1
print(f"Problemi trovati: {problems}")
