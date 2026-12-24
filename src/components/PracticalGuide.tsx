"use client";

import {
  AlertTriangle, Baby, Ban, CalendarCheck, Clock, Coins, Droplets, HandHeart, HeartPulse, Languages, Luggage, Phone, ShieldAlert, ShieldCheck, ShoppingBag, Wifi,
  type LucideIcon,
} from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { SHEET_TEXTS } from "@/components/atlas.texts";
import type { PracticalRow, PracticalTopic } from "@/data/practical";

const ICONS: Record<PracticalTopic, LucideIcon> = {
  avviso: ShieldAlert,
  zone: ShieldAlert,
  valigia: Luggage,
  usanze: HandHeart,
  divieti: Ban,
  acqua: Droplets,
  salute: HeartPulse,
  sicurezza: ShieldCheck,
  emergenze: Phone,
  internet: Wifi,
  mance: Coins,
  acquisti: ShoppingBag,
  orari: Clock,
  bambini: Baby,
  frasi: Languages,
  prenotare: CalendarCheck,
  errori: AlertTriangle,
};

// Avviso dei paesi sconsigliati: rosso se riguarda tutto il paese o quasi, giallo se riguarda solo alcune zone. Apre la scheda, prima di foto e luoghi da visitare
export function SafetyWarning({ rows }: { rows: PracticalRow[] }) {
  const t = useTexts(SHEET_TEXTS);
  const warning = rows.find((r) => r.topic === "avviso" || r.topic === "zone");
  if (!warning) return null;
  const color = warning.topic === "avviso" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900";
  return (
    <section className="px-5 pt-5 sm:px-6">
      <div role="note" className={`flex gap-3 rounded-2xl border px-4 py-3 text-sm [break-inside:avoid] ${color}`}>
        <ShieldAlert size={22} className="mt-0.5 shrink-0" aria-hidden />
        <div>
          <h3 className="font-semibold">{t(`pr_${warning.topic}`)}</h3>
          <p>{warning.text}</p>
          <a href="https://www.viaggiaresicuri.it" target="_blank" rel="noreferrer" className="mt-1 inline-block font-semibold underline">
            {t("warningCheck")}
          </a>
        </div>
      </div>
    </section>
  );
}

// «Guida pratica» della scheda paese: le stesse risposte che Zefiro dà gratis al cliente
export default function PracticalGuide({ rows: all }: { rows: PracticalRow[] }) {
  const t = useTexts(SHEET_TEXTS);
  const rows = all.filter((r) => r.topic !== "avviso" && r.topic !== "zone"); // sta in cima alla scheda: SafetyWarning
  if (rows.length === 0) return null;
  return (
    <section className="border-t border-gr-line px-5 pb-6 pt-6 sm:px-6">
      <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-gr-primary">{t("practical")}</h3>
      <p className="mb-3 text-xs text-slate-500">{t("practicalHint")}</p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ topic, text }) => {
          const Icon = ICONS[topic];
          return (
            <li key={topic} className="rounded-xl border border-gr-line bg-white px-3 py-2.5 text-sm [break-inside:avoid]">
              <span className="mb-0.5 flex items-center gap-1.5 font-semibold text-gr-primary-ink">
                <Icon size={15} className="shrink-0 text-gr-accent-strong" aria-hidden /> {t(`pr_${topic}`)}
              </span>
              <span className="text-slate-600">{text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
