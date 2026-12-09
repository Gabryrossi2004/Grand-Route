import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { getProTexts } from "@/lib/i18n/server";
import { defineTexts } from "@/lib/i18n/texts";
import type { TripMessage } from "@/lib/types";

type TripRow = { id: string; title: string; clients: { full_name: string } | { full_name: string }[] | null };

// Ora italiana anche se il server lavora con l'ora di Londra
function when(iso: string, locale: string) {
  const tz = { timeZone: "Europe/Rome" } as const;
  const day = (d: Date) => d.toLocaleDateString("en-CA", tz);
  const d = new Date(iso);
  return day(d) === day(new Date())
    ? d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", ...tz })
    : d.toLocaleDateString(locale, { day: "numeric", month: "short", ...tz });
}

// Tutte le chat con i clienti, dalla più recente: un solo posto dove vedere
// chi ha scritto, senza aprire i viaggi uno per uno.
const TEXTS = defineTexts({
  chat: { it: "Chat", en: "Chat" },
  title: { it: "Messaggi dei clienti", en: "Client messages" },
  empty: {
    it: "Nessuna conversazione ancora. Quando un cliente ti scrive dal suo viaggio, la trovi qui.",
    en: "No conversations yet. When a client writes to you from their trip, you'll find it here.",
  },
  client: { it: "Cliente", en: "Client" },
  you: { it: "Tu: ", en: "You: " },
});

export default async function MessagesPage() {
  const { t: tx, locale } = await getProTexts(TEXTS);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";

  const { data: trips } = await supabase
    .from("trips")
    .select("id, title, clients(full_name)")
    .eq("owner_id", companyId)
    .not("client_id", "is", null);
  const tripRows = (trips as TripRow[] | null) ?? [];
  const ids = tripRows.map((t) => t.id);

  const { data: messages } = ids.length
    ? await supabase
        .from("trip_messages")
        .select("*")
        .in("trip_id", ids)
        .order("created_at", { ascending: false })
        .limit(400)
    : { data: [] as TripMessage[] };

  const byTrip = new Map<string, { last: TripMessage; unread: number }>();
  for (const m of (messages as TripMessage[] | null) ?? []) {
    const entry = byTrip.get(m.trip_id) ?? { last: m, unread: 0 };
    if (m.author_role === "client" && !m.read_at) entry.unread++;
    byTrip.set(m.trip_id, entry);
  }

  const conversations = tripRows
    .filter((t) => byTrip.has(t.id))
    .map((t) => ({ trip: t, ...byTrip.get(t.id)! }))
    .sort((a, b) => (a.last.created_at < b.last.created_at ? 1 : -1));

  const clientName = (trip: TripRow) => (Array.isArray(trip.clients) ? trip.clients[0]?.full_name : trip.clients?.full_name);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">{tx("chat")}</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">{tx("title")}</h1>
      </div>

      {conversations.length === 0 ? (
        <div className="rounded-2xl border border-gr-line bg-white p-8 text-center text-sm text-slate-500">
          <MessageCircle className="mx-auto mb-2 text-gr-accent" />
          {tx("empty")}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {conversations.map(({ trip, last, unread }) => (
            <li key={trip.id}>
              <Link
                href={`/dashboard/trips/${trip.id}?chat=1`}
                className="flex items-center gap-3 rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper px-4 py-3 shadow-sm transition hover:border-gr-accent"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`truncate ${unread > 0 ? "font-semibold" : "font-medium"} text-gr-primary`}>
                      {clientName(trip) || tx("client")} · {trip.title}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">{when(last.created_at, locale)}</span>
                  </span>
                  <span className={`mt-0.5 block truncate text-sm ${unread > 0 ? "text-slate-800" : "text-slate-500"}`}>
                    {last.author_role === "agency" ? tx("you") : ""}
                    {last.body}
                  </span>
                </span>
                {unread > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-gr-accent px-1.5 text-xs font-bold text-gr-primary-dark">
                    {unread}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
