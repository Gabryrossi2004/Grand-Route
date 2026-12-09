import Link from "next/link";
import { AlertTriangle, ChevronRight, ClipboardCheck } from "lucide-react";
import type { TodoItem } from "@/lib/clientTodo";

// «Da fare prima di partire»: pochi promemoria concreti, ciascuno con il collegamento a dove si risolve.
export default function ClientTodoCard({ items, title, hint }: { items: TodoItem[]; title: string; hint: string }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-6 rounded-2xl border border-gr-line bg-white p-4 shadow-sm" aria-label={title}>
      <h2 className="flex items-center gap-2 text-base font-semibold text-gr-primary">
        <ClipboardCheck size={18} className="text-gr-accent-strong" aria-hidden /> {title}
      </h2>
      <ul className="mt-2 space-y-2">
        {items.map((i) => (
          <li key={i.id}>
            <Link
              href={i.href}
              className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm leading-snug text-slate-800 transition active:scale-[0.99] ${
                i.tone === "alert" ? "bg-red-50 hover:bg-red-100" : i.tone === "warn" ? "bg-amber-50 hover:bg-amber-100" : "bg-gr-cream hover:bg-[#f4ead4]"
              }`}
            >
              {i.tone !== "info" && <AlertTriangle size={16} className={`mt-0.5 shrink-0 ${i.tone === "alert" ? "text-red-700" : "text-amber-700"}`} aria-hidden />}
              <span className="min-w-0 flex-1">{i.text}</span>
              <ChevronRight size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
    </section>
  );
}
