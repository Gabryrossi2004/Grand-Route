import { auditChangeLines, auditHeadline, type AuditEntry } from "@/lib/audit";
import { getProTexts } from "@/lib/i18n/server";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

const time = (iso: string, locale: string) => new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });
const day = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Rome" });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });

// Elenco delle modifiche, un giorno per volta: usato dal registro dell'agenzia e dalla cronologia di un viaggio
export default async function AuditList({ entries, showTrip = true }: { entries: AuditEntry[]; showTrip?: boolean }) {
  const { t, locale, lang } = await getProTexts(TRIP_FORMS_TEXTS);
  const groups: { key: string; label: string; items: AuditEntry[] }[] = [];
  for (const e of entries) {
    const key = dayKey(e.updated_at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(e);
    else groups.push({ key, label: day(e.updated_at, locale), items: [e] });
  }
  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => (
        <section key={g.key}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 first-letter:uppercase">{g.label}</h3>
          <ul className="divide-y divide-gr-sand-2 overflow-hidden rounded-xl border border-gr-line bg-white">
            {g.items.map((e) => {
              const lines = auditChangeLines(e, lang);
              const names = e.cnt > 1 ? e.items.filter(Boolean) : [];
              const head = auditHeadline(e, lang);
              return (
                <li key={e.id} className="flex gap-3 px-4 py-3 text-sm">
                  <span className="mt-0.5 w-11 shrink-0 text-xs tabular-nums text-slate-500">{time(e.updated_at, locale)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-slate-800">
                      <strong className="font-semibold text-slate-900">{head.actor}</strong> {head.text}
                      {showTrip && e.trip_title && e.entity !== "viaggio" && <span className="text-slate-500">{t("tripSuffix", { trip: e.trip_title })}</span>}
                    </span>
                    {names.length > 0 && (
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {names.join(", ")}
                        {e.cnt > names.length ? t("andOthers", { n: e.cnt - names.length }) : ""}
                      </span>
                    )}
                    {lines.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                        {lines.map((l) => (
                          <li key={l} className="break-words">
                            {l}
                          </li>
                        ))}
                      </ul>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
