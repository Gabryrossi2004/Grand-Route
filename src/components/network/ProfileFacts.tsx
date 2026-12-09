import { ListChecks } from "lucide-react";
import { publicFacts } from "@/lib/network/kinds";
import { kx } from "@/lib/network/kinds.en";
import { makeT } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

// «In breve»: i dati descrittivi del servizio (capienza, periodo, difficoltà, cosa si assaggia…).
// Licenze, polizze e autorizzazioni non arrivano mai qui: le filtra il database.
export default function ProfileFacts({ kind, facts, lang = "it" }: { kind: string; facts: Record<string, unknown> | null | undefined; lang?: Lang }) {
  const tx = makeT(PARTNER_TEXTS, lang);
  const rows = publicFacts(kind, facts);
  if (rows.length === 0) return null;
  const link = (v: string) => {
    if (!/^https?:\/\//i.test(v)) return null;
    try {
      return new URL(v).toString();
    } catch {
      return null;
    }
  };
  return (
    <section aria-label={tx("inBrief")}>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <ListChecks size={14} aria-hidden /> {tx("inBrief")}
      </p>
      <dl className="grid gap-x-6 gap-y-2.5 rounded-2xl bg-gr-paper p-4 text-sm sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.key} className={r.values.join(", ").length > 60 ? "sm:col-span-2" : ""}>
            <dt className="text-xs font-medium text-slate-500">{kx(r.label, lang)}</dt>
            <dd className="mt-0.5 break-words text-slate-800">
              {r.key === "portfolio" && link(r.values[0]) ? (
                <a href={link(r.values[0])!} target="_blank" rel="noopener noreferrer nofollow" className="text-gr-primary underline underline-offset-2">
                  {r.values[0].replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              ) : (
                r.values.map((v) => kx(v, lang)).join(", ")
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
