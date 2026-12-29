import type { ReconfirmMail, ReconfirmState } from "@/lib/reconfirm/inbox";
import { fill, type TFn } from "@/lib/i18n/texts";
import type { MAIL_TEXTS } from "./mail.texts";

type T = TFn<typeof MAIL_TEXTS>;

const CHIPS = {
  confermato: ["rcConfirmed", "bg-green-100 text-green-800"],
  da_leggere: ["rcToRead", "bg-amber-100 text-amber-900"],
  letta: ["rcRead", "bg-slate-200 text-slate-700"],
  automatica: ["rcAuto", "bg-slate-200 text-slate-700"],
  in_attesa: ["rcWaiting", "bg-[#dbeafe] text-[#1e3a8a]"],
} as const satisfies Record<ReconfirmState, readonly [keyof typeof MAIL_TEXTS, string]>;

export function ReconfirmChip({ state, t }: { state: ReconfirmState; t: T }) {
  const [label, tone] = CHIPS[state];
  return <span className={`shrink-0 rounded px-1.5 text-[11px] font-semibold ${tone}`}>{t(label)}</span>;
}

export const serviceDay = (iso: string, locale: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export const reconfirmSubject = (mail: ReconfirmMail, t: T, locale: string) => fill(t("rcSubject"), { days: mail.days.map((d) => serviceDay(d, locale)).join(", ") });
