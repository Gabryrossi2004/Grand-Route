#!/usr/bin/env python3
"""Controllo degli itinerari della libreria (src/data/countryGuides, src/data/italia e le versioni inglesi).

Segnala: programmi con un numero di giorni diverso dalla durata, notti del percorso
(i numeri tra parentesi) che non tornano con i giorni, tipi di attività sconosciuti.
Se il primo giorno è il volo notturno («Partenza dall'Italia»), le notti sono giorni - 2;
se il secondo è ancora in volo («In volo», es. Oceania), giorni - 3.
Uso: python3 scripts/check-library-itineraries.py
"""
import glob, json, re

TYPES = {"volo", "alloggio", "transfer", "treno", "traghetto", "crociera", "ristorante", "attivita", "info", "altro"}
OVERNIGHT = {"Partenza dall'Italia", "Departure from Italy"}
IN_FLIGHT = {"In volo", "In flight"}
problems = 0
for path in sorted(glob.glob("src/data/countryGuides/*.json") + glob.glob("src/data/en/countryGuides/*.json")
                   + glob.glob("src/data/italia/*.json") + glob.glob("src/data/en/italia/*.json")):
    data = json.load(open(path))
    for code, country in data.items():
        if not isinstance(country, dict):
            continue
        for it in country.get("itineraries", []):
            plan = it.get("plan") or []
            if not plan:
                continue
            where = f"{path.split('/')[-1]} {code} «{it['title']}»"
            if len(plan) != it["days"]:
                print(f"GIORNI  {where}: programma {len(plan)}, durata {it['days']}")
                problems += 1
            nights = sum(int(n) for n in re.findall(r"\((\d+)\)", it["route"]))
            lead = 0
            if plan[0]["t"] in OVERNIGHT:
                lead = 1 + (1 if len(plan) > 1 and plan[1]["t"] in IN_FLIGHT else 0)
            expected = it["days"] - 1 - lead
            if nights and nights != expected:
                print(f"NOTTI   {where}: percorso {nights}, attese {expected}")
                problems += 1
            for day in plan:
                for line in day["a"]:
                    if line.count("|") != 3 or line.split("|")[0] not in TYPES:
                        print(f"RIGA    {where}: {line}")
                        problems += 1
print(f"Problemi trovati: {problems}")
