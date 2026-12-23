"use client";

import {
  AlertTriangle, Baby, Ban, CalendarCheck, Clock, Coins, Droplets, HandHeart, HeartPulse, Languages, Luggage, Phone, ShieldCheck, ShoppingBag, Wifi,
  type LucideIcon,
} from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { SHEET_TEXTS } from "@/components/atlas.texts";
import type { PracticalRow, PracticalTopic } from "@/data/practical";

const ICONS: Record<PracticalTopic, LucideIcon> = {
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

// «Guida pratica» della scheda paese: le stesse risposte che Zefiro dà gratis al cliente
export default function PracticalGuide({ rows }: { rows: PracticalRow[] }) {
  const t = useTexts(SHEET_TEXTS);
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
