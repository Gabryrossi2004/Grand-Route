"use client";

import { useState } from "react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { defineTexts, fill } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";
import { Ban, ChevronRight, Compass, Landmark, Mountain, Music, Palmtree, ShoppingBag, TreePine, Umbrella, Utensils } from "lucide-react";

// Percorso guidato (a domande, come nelle app di viaggio): ogni schermata una scelta semplice.
// Alla fine compone il testo della richiesta, senza usare l'AI: l'agente lo rilegge, lo corregge
// se vuole e solo allora lo manda a Zefiro.

type Option = { value: string; label: string; icon?: React.ReactNode };
// Ogni scelta: etichetta e testo che finisce nella richiesta, in italiano e in inglese.
type Bi = { it: [string, string]; en: [string, string]; icon?: React.ReactNode };

const STYLES: Bi[] = [
  { it: ["Relax", "relax"], en: ["Relaxation", "relaxation"], icon: <Umbrella size={20} /> },
  { it: ["Cultura", "cultura"], en: ["Culture", "culture"], icon: <Landmark size={20} /> },
  { it: ["Avventura", "avventura"], en: ["Adventure", "adventure"], icon: <Mountain size={20} /> },
  { it: ["Fuori dai sentieri battuti", "fuori dai sentieri battuti"], en: ["Off the beaten track", "off the beaten track"], icon: <Compass size={20} /> },
  { it: ["Natura", "natura"], en: ["Nature", "nature"], icon: <TreePine size={20} /> },
  { it: ["Mare e spiagge", "mare"], en: ["Sea and beaches", "sea and beaches"], icon: <Palmtree size={20} /> },
  { it: ["Gastronomia", "gastronomia"], en: ["Food and wine", "food and wine"], icon: <Utensils size={20} /> },
  { it: ["Vita notturna", "vita notturna"], en: ["Nightlife", "nightlife"], icon: <Music size={20} /> },
  { it: ["Città e shopping", "città e shopping"], en: ["Cities and shopping", "cities and shopping"], icon: <ShoppingBag size={20} /> },
];

const WHO: Bi[] = [
  { it: ["Da solo/a", "una persona sola"], en: ["Solo", "one person travelling alone"] },
  { it: ["In coppia", "una coppia"], en: ["A couple", "a couple"] },
  { it: ["Famiglia con bambini", "una famiglia con bambini"], en: ["Family with children", "a family with children"] },
  { it: ["Gruppo di amici", "un gruppo di amici"], en: ["Group of friends", "a group of friends"] },
  { it: ["Gruppo numeroso", "un gruppo organizzato"], en: ["Large group", "an organised group"] },
];

const STAYS: Bi[] = [
  { it: ["Hotel", "hotel"], en: ["Hotels", "hotels"] },
  { it: ["B&B / appartamenti", "bed & breakfast o appartamenti"], en: ["B&Bs / apartments", "B&Bs or apartments"] },
  { it: ["Resort", "resort"], en: ["Resorts", "resorts"] },
  { it: ["Misto", "alloggi misti, anche particolari"], en: ["Mixed", "a mix, including some unusual places"] },
];
const MOVES: Bi[] = [
  { it: ["Auto a noleggio", "auto a noleggio"], en: ["Hire car", "hire car"] },
  { it: ["Treni e mezzi pubblici", "treni e mezzi pubblici"], en: ["Trains and public transport", "trains and public transport"] },
  { it: ["Con autista", "con autista o transfer privati"], en: ["With a driver", "with a driver or private transfers"] },
  { it: ["Un mix", "un mix dei mezzi più adatti"], en: ["A mix", "a mix of whatever suits best"] },
];
const PACE: Bi[] = [
  { it: ["Tranquillo", "tranquillo, con tempo libero"], en: ["Relaxed", "relaxed, with free time"] },
  { it: ["Equilibrato", "equilibrato"], en: ["Balanced", "balanced"] },
  { it: ["Intenso", "intenso, per vedere il più possibile"], en: ["Packed", "packed, to see as much as possible"] },
];
const BUDGET: Bi[] = [
  { it: ["Economico", "economico"], en: ["Budget", "budget"] },
  { it: ["Medio", "medio"], en: ["Mid-range", "mid-range"] },
  { it: ["Alto", "alto"], en: ["High", "high"] },
  { it: ["Lusso", "di lusso"], en: ["Luxury", "luxury"] },
];

function pick(list: Bi[], lang: Lang): Option[] {
  return list.map((o) => ({ label: o[lang][0], value: o[lang][1], icon: o.icon }));
}

const TEXTS = defineTexts({
  persons: { it: "persone", en: "people" },
  briefTrip: { it: "Viaggio per {who}", en: "Trip for {who}" },
  briefPeople: { it: " ({n} persone)", en: " ({n} people)" },
  briefAges: { it: ", età: {ages}", en: ", ages: {ages}" },
  briefDest: { it: ", destinazione: {dest}", en: ", destination: {dest}" },
  briefDestSuggest: { it: ", destinazione da suggerire", en: ", destination to be suggested" },
  briefStyle: { it: "Tipo di viaggio: {styles}.", en: "Type of trip: {styles}." },
  briefDays: { it: "Durata: {n} giorni. ", en: "Length: {n} days. " },
  briefPeriod: { it: "Periodo: {period}.", en: "When: {period}." },
  briefStay: { it: "alloggio: {v}", en: "accommodation: {v}" },
  briefMoves: { it: "spostamenti: {v}", en: "getting around: {v}" },
  briefPace: { it: "ritmo {v}", en: "pace: {v}" },
  briefBudget: { it: "budget {v}", en: "budget: {v}" },
  briefPrefs: { it: "Preferenze — {list}.", en: "Preferences — {list}." },
  stepOf: { it: "Passo {n} di {total}", en: "Step {n} of {total}" },
  q0: { it: "Che tipo di viaggio cerchi?", en: "What kind of trip are you after?" },
  q0hint: { it: "Scegli fino a tre cose: relax totale, cultura o belle avventure.", en: "Choose up to three: total relaxation, culture or great adventures." },
  noPreference: { it: "Nessuna preferenza", en: "No preference" },
  q1: { it: "Dove vuoi andare?", en: "Where do you want to go?" },
  q1hint: {
    it: "Un paese, una regione o una città. Se non lo sai, lascia vuoto e ti propongo io qualcosa.",
    en: "A country, a region or a city. If you're not sure, leave it blank and I'll suggest something.",
  },
  destPh: { it: "Es. Messico, Sicilia, Giappone…", en: "E.g. Mexico, Sicily, Japan…" },
  q2: { it: "Chi parte?", en: "Who's travelling?" },
  peoplePh: { it: "Quante persone? (facoltativo)", en: "How many people? (optional)" },
  agesPh: { it: "Età (es. 25-30 anni)", en: "Ages (e.g. 25–30)" },
  q3: { it: "Quanto dura e quando?", en: "How long and when?" },
  days: { it: "Giorni", en: "Days" },
  other: { it: "altro", en: "other" },
  periodPh: { it: "Periodo (es. agosto, Pasqua, a ottobre)", en: "When (e.g. August, Easter, in October)" },
  q4: { it: "Come ti piace viaggiare?", en: "How do you like to travel?" },
  q4hint: { it: "Tutto facoltativo: se salti, Zefiro sceglie la soluzione più adatta.", en: "All optional: if you skip, Zefiro picks what suits best." },
  stay: { it: "Alloggio", en: "Accommodation" },
  moves: { it: "Spostamenti", en: "Getting around" },
  pace: { it: "Ritmo", en: "Pace" },
  q5: { it: "Budget e ultime richieste", en: "Budget and final requests" },
  budget: { it: "Budget", en: "Budget" },
  notesPh: {
    it: "Altro da sapere? Es. massimo 4 ore di guida, un compleanno da festeggiare, intolleranze, cose da evitare… (senza nomi o dati personali dei clienti)",
    en: "Anything else? E.g. no more than 4 hours' driving, a birthday to celebrate, food intolerances, things to avoid… (no client names or personal details)",
  },
  preferWriting: { it: "Preferisco scrivere a parole", en: "I'd rather write it myself" },
  back: { it: "Indietro", en: "Back" },
  skip: { it: "Salta", en: "Skip" },
  prepare: { it: "Prepara la richiesta", en: "Prepare the request" },
  next: { it: "Avanti", en: "Next" },
});

const DURATIONS = [3, 5, 7, 10, 14];

const STEPS = 6;
const rowClass = "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition";

function Choice({ option, active, onClick }: { option: Option; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${rowClass} ${active ? "border-gr-primary bg-gr-primary/5 text-gr-primary" : "border-gr-line bg-white text-slate-700 hover:bg-gr-cream"}`}
    >
      <span className="flex items-center gap-3">
        {option.icon && <span className="text-gr-accent">{option.icon}</span>}
        {option.label}
      </span>
      <ChevronRight size={16} className="text-slate-300" />
    </button>
  );
}

function Chips({ options, value, onChange }: { options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(value === o.value ? "" : o.value)}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${value === o.value ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-muted-2 hover:bg-gr-sand"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function GuidedBrief({ onDone, onSkip }: { onDone: (brief: string) => void; onSkip: () => void }) {
  const t = useTexts(TEXTS);
  const { lang } = useI18n();
  const styleOptions = pick(STYLES, lang);
  const [step, setStep] = useState(0);
  const [styles, setStyles] = useState<string[]>([]);
  const [anyStyle, setAnyStyle] = useState(false);
  const [destination, setDestination] = useState("");
  const [who, setWho] = useState("");
  const [people, setPeople] = useState("");
  const [ages, setAges] = useState("");
  const [days, setDays] = useState("");
  const [period, setPeriod] = useState("");
  const [stay, setStay] = useState("");
  const [moves, setMoves] = useState("");
  const [pace, setPace] = useState("");
  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");

  const next = () => setStep((s) => Math.min(STEPS - 1, s + 1));

  function toggleStyle(v: string) {
    setAnyStyle(false);
    setStyles((prev) => (prev.includes(v) ? prev.filter((s) => s !== v) : prev.length >= 3 ? prev : [...prev, v]));
  }

  function finish() {
    const parts: string[] = [];
    const subject = who || t("persons");
    parts.push(
      fill(t("briefTrip"), { who: subject }) +
        (people ? fill(t("briefPeople"), { n: people }) : "") +
        (ages ? fill(t("briefAges"), { ages }) : "") +
        (destination ? fill(t("briefDest"), { dest: destination }) : t("briefDestSuggest")) +
        ".",
    );
    if (styles.length) parts.push(fill(t("briefStyle"), { styles: styles.join(", ") }));
    if (days || period)
      parts.push(`${days ? fill(t("briefDays"), { n: days }) : ""}${period ? fill(t("briefPeriod"), { period }) : ""}`.trim());
    const prefs = [
      stay && fill(t("briefStay"), { v: stay }),
      moves && fill(t("briefMoves"), { v: moves }),
      pace && fill(t("briefPace"), { v: pace }),
      budget && fill(t("briefBudget"), { v: budget }),
    ].filter(Boolean);
    if (prefs.length) parts.push(fill(t("briefPrefs"), { list: prefs.join("; ") }));
    if (notes.trim()) parts.push(notes.trim());
    onDone(parts.join("\n"));
  }

  const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-gr-accent";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1.5" aria-label={fill(t("stepOf"), { n: step + 1, total: STEPS })}>
        {Array.from({ length: STEPS }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-gr-primary" : "bg-gr-line"}`} />
        ))}
      </div>

      {step === 0 && (
        <>
          <div>
            <h3 className="text-lg font-semibold text-gr-primary">{t("q0")}</h3>
            <p className="text-sm text-slate-500">{t("q0hint")}</p>
          </div>
          <div className="flex flex-col gap-2">
            {styleOptions.map((o) => (
              <Choice key={o.value} option={o} active={styles.includes(o.value)} onClick={() => toggleStyle(o.value)} />
            ))}
            <Choice
              option={{ value: "", label: t("noPreference"), icon: <Ban size={20} /> }}
              active={anyStyle}
              onClick={() => {
                setStyles([]);
                setAnyStyle(true);
              }}
            />
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <div>
            <h3 className="text-lg font-semibold text-gr-primary">{t("q1")}</h3>
            <p className="text-sm text-slate-500">{t("q1hint")}</p>
          </div>
          <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder={t("destPh")} className={inputClass} autoFocus />
        </>
      )}

      {step === 2 && (
        <>
          <div>
            <h3 className="text-lg font-semibold text-gr-primary">{t("q2")}</h3>
          </div>
          <div className="flex flex-col gap-2">
            {pick(WHO, lang).map((o) => (
              <Choice key={o.value} option={o} active={who === o.value} onClick={() => setWho(o.value)} />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={people} onChange={(e) => setPeople(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))} inputMode="numeric" placeholder={t("peoplePh")} className={inputClass} />
            <input value={ages} onChange={(e) => setAges(e.target.value.slice(0, 80))} placeholder={t("agesPh")} className={inputClass} />
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div>
            <h3 className="text-lg font-semibold text-gr-primary">{t("q3")}</h3>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("days")}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(days === String(d) ? "" : String(d))}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${days === String(d) ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-muted-2 hover:bg-gr-sand"}`}
                >
                  {d}
                </button>
              ))}
              <input value={days} onChange={(e) => setDays(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))} inputMode="numeric" placeholder={t("other")} className="w-20 rounded-full border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-gr-accent" />
            </div>
          </div>
          <input value={period} onChange={(e) => setPeriod(e.target.value.slice(0, 80))} placeholder={t("periodPh")} className={inputClass} />
        </>
      )}

      {step === 4 && (
        <>
          <div>
            <h3 className="text-lg font-semibold text-gr-primary">{t("q4")}</h3>
            <p className="text-sm text-slate-500">{t("q4hint")}</p>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("stay")}</p>
              <Chips options={pick(STAYS, lang)} value={stay} onChange={setStay} />
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("moves")}</p>
              <Chips options={pick(MOVES, lang)} value={moves} onChange={setMoves} />
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("pace")}</p>
              <Chips options={pick(PACE, lang)} value={pace} onChange={setPace} />
            </div>
          </div>
        </>
      )}

      {step === 5 && (
        <>
          <div>
            <h3 className="text-lg font-semibold text-gr-primary">{t("q5")}</h3>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("budget")}</p>
            <Chips options={pick(BUDGET, lang)} value={budget} onChange={setBudget} />
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 600))}
            rows={4}
            placeholder={t("notesPh")}
            className={inputClass}
          />
        </>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <button type="button" onClick={step === 0 ? onSkip : () => setStep((s) => s - 1)} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
          {step === 0 ? t("preferWriting") : t("back")}
        </button>
        <div className="flex items-center gap-2">
          {step > 0 && step < STEPS - 1 && (
            <button type="button" onClick={next} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
              {t("skip")}
            </button>
          )}
          <button
            type="button"
            onClick={step === STEPS - 1 ? finish : next}
            className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark"
          >
            {step === STEPS - 1 ? t("prepare") : t("next")}
          </button>
        </div>
      </div>
    </div>
  );
}
