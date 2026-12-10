"use server";

import { createClient, getCachedUser } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { APPROX_MIN, matchScore, parseCommand, type ContactField, type EntityHint } from "@/lib/zefiroCommand";

// La barra di Zefiro, lato dati: cerca nelle anagrafiche e nei viaggi dell'agenzia.
// NESSUNA intelligenza artificiale: solo letture del database (con i permessi dell'utente), quindi costo AI zero.

export type PersonCard = {
  id: string;
  type: "client" | "supplier";
  name: string;
  href: string;
  values: Partial<Record<ContactField, string | null>>;
};
export type Choice = { type: "trip" | "client" | "supplier"; label: string; href: string; sub?: string; date?: string | null };
export type CommandResult =
  | { kind: "go"; href: string; label: string; day?: number }
  | { kind: "people"; field: ContactField | "all" | null; people: PersonCard[]; approx?: boolean }
  | { kind: "choices"; items: Choice[]; day?: number; approx?: boolean }
  | { kind: "none"; reason: "noTrip" | "noPerson" | "noMatch" | "dayOutOfRange" | "signedOut" | "error"; days?: number };

type TripRow = { id: string; title: string; destination: string | null; start_date: string | null; client_id: string | null };

const MAX_ITEMS = 6;

// Prima i risultati completi (tutte le parole trovate); se non ce ne sono, quelli «quasi» (metà delle parole)
function rank<T>(rows: T[], query: string, haystack: (row: T) => string, approx = false): { row: T; score: number }[] {
  return rows
    .map((row) => ({ row, ...matchScore(query, haystack(row)) }))
    .filter((r) => (approx ? !r.full && r.score >= APPROX_MIN : r.full))
    .sort((a, b) => b.score - a.score)
    .map(({ row, score }) => ({ row, score }));
}
const ALL_FIELDS: ContactField[] = ["phone", "email", "address", "birth", "fiscal", "passport", "idcard", "notes"];

async function loadTrips(supabase: Awaited<ReturnType<typeof createClient>>, companyId: string) {
  const [{ data: trips }, { data: clients }] = await Promise.all([
    supabase.from("trips").select("id, title, destination, start_date, client_id").eq("owner_id", companyId).order("created_at", { ascending: false }).limit(1500),
    supabase.from("clients").select("id, full_name").eq("owner_id", companyId).limit(5000),
  ]);
  const clientName = new Map(((clients as { id: string; full_name: string }[]) ?? []).map((c) => [c.id, c.full_name]));
  return { trips: ((trips as TripRow[]) ?? []).map((t) => ({ ...t, clientName: t.client_id ? clientName.get(t.client_id) ?? "" : "" })) };
}

export async function runZefiroCommand(text: string, currentTripId: string | null): Promise<CommandResult> {
  try {
    const user = await getCachedUser();
    if (!user) return { kind: "none", reason: "signedOut" };
    const supabase = await createClient();
    const companyId = await companyIdOf(user.id);
    const intent = parseCommand(text);

    // ——— Un giorno di un viaggio ———
    if (intent.kind === "trip") {
      let candidates: { id: string; title: string; start_date: string | null; ambiguous?: boolean }[] = [];
      if (!intent.tripQuery) {
        if (!currentTripId) return { kind: "none", reason: "noTrip" };
        const { data } = await supabase.from("trips").select("id, title, start_date").eq("id", currentTripId).eq("owner_id", companyId).maybeSingle();
        if (data) candidates = [data as { id: string; title: string; start_date: string | null }];
      } else {
        const { trips } = await loadTrips(supabase, companyId);
        const ranked = rank(trips, intent.tripQuery, (t) => `${t.title} ${t.destination ?? ""} ${t.clientName}`);
        candidates = ranked.slice(0, MAX_ITEMS).map((r) => r.row);
        // più viaggi ugualmente adatti: si chiede quale
        if (ranked.length > 1 && ranked[1].score >= ranked[0].score - 0.001) candidates = candidates.map((c) => ({ ...c, ambiguous: true }));
      }
      if (!candidates.length) return { kind: "none", reason: "noTrip" };

      const dayHref = (tripId: string, n: number) => `/dashboard/trips/${tripId}?giorno=${n}#itinerario`;
      const dayOf = async (tripId: string): Promise<{ n: number | null; total: number }> => {
        const { data } = await supabase.from("trip_days").select("id, day_date, day_order").eq("trip_id", tripId).order("day_order", { ascending: true });
        const days = (data as { id: string; day_date: string | null; day_order: number }[]) ?? [];
        const ref = intent.day!;
        if ("n" in ref) return { n: ref.n >= 1 && ref.n <= days.length ? ref.n : null, total: days.length };
        if ("last" in ref) return { n: days.length ? days.length : null, total: days.length };
        const index = days.findIndex((d) => d.day_date && Number(d.day_date.slice(5, 7)) === ref.month && Number(d.day_date.slice(8, 10)) === ref.day);
        return { n: index >= 0 ? index + 1 : null, total: days.length };
      };

      if (candidates.length === 1 || !candidates[0].ambiguous) {
        const pick = candidates[0];
        const { n, total } = await dayOf(pick.id);
        if (n === null) return { kind: "none", reason: "dayOutOfRange", days: total };
        return { kind: "go", href: dayHref(pick.id, n), label: pick.title, day: n };
      }
      // più viaggi: li elenco, ognuno porta già al giorno chiesto
      const items: Choice[] = [];
      for (const c of candidates) {
        const { n } = await dayOf(c.id);
        if (n !== null) items.push({ type: "trip", label: c.title, href: dayHref(c.id, n), date: c.start_date });
      }
      if (!items.length) return { kind: "none", reason: "dayOutOfRange" };
      return { kind: "choices", items, day: "n" in intent.day! ? intent.day.n : undefined };
    }

    // ——— Un dato (o tutta l'anagrafica) di una persona ———
    if (intent.kind === "contact") {
      const wanted: ContactField[] = intent.field === "all" ? ALL_FIELDS : intent.field ? [intent.field] : ["phone", "email"];
      const [{ data: clientRows }, { data: supplierRows }] = await Promise.all([
        intent.hint !== "supplier"
          ? supabase
              .from("clients")
              .select("id, full_name, phone, email, residence_address, date_of_birth, fiscal_code, passport_number, id_card_number, notes")
              .eq("owner_id", companyId)
              .limit(5000)
          : Promise.resolve({ data: [] }),
        intent.hint !== "client" ? supabase.from("suppliers").select("id, full_name, phone, email, notes").eq("owner_id", companyId).limit(3000) : Promise.resolve({ data: [] }),
      ]);
      const collect = (approx: boolean) => {
        const people: { score: number; card: PersonCard }[] = [];
        for (const { row, score } of rank((clientRows as Record<string, string | null>[]) ?? [], intent.who, (c) => c.full_name ?? "", approx)) {
          const all: Record<ContactField, string | null> = {
            phone: row.phone, email: row.email, address: row.residence_address, birth: row.date_of_birth,
            fiscal: row.fiscal_code, passport: row.passport_number, idcard: row.id_card_number, notes: row.notes,
          };
          // tutta l'anagrafica: si mostrano i dati presenti (telefono ed email sempre)
          const fields = wanted.filter((f) => intent.field !== "all" || all[f] || f === "phone" || f === "email");
          people.push({ score, card: { id: row.id as string, type: "client", name: row.full_name as string, href: `/dashboard/clients/${row.id}`, values: Object.fromEntries(fields.map((f) => [f, all[f]])) } });
        }
        for (const { row, score } of rank((supplierRows as Record<string, string | null>[]) ?? [], intent.who, (s) => s.full_name ?? "", approx)) {
          const all: Partial<Record<ContactField, string | null>> = { phone: row.phone, email: row.email, notes: row.notes };
          const fields = wanted.filter((f) => intent.field !== "all" || all[f] || f === "phone" || f === "email");
          people.push({ score, card: { id: row.id as string, type: "supplier", name: row.full_name as string, href: "/dashboard/suppliers", values: Object.fromEntries(fields.map((f) => [f, all[f] ?? null])) } });
        }
        return people.sort((a, b) => b.score - a.score);
      };
      let people = collect(false);
      let approx = false;
      if (!people.length) {
        people = collect(true);
        approx = people.length > 0;
      }
      if (!people.length) return { kind: "none", reason: "noPerson" };
      return { kind: "people", field: intent.field, people: people.slice(0, 4).map((p) => p.card), approx };
    }

    // ——— Ricerca per nome ———
    if (intent.kind === "search") {
      const hint: EntityHint = intent.hint;
      const tripData = hint !== "client" && hint !== "supplier" ? (await loadTrips(supabase, companyId)).trips : [];
      const [{ data: clientRows }, { data: supplierRows }] = await Promise.all([
        hint !== "trip" && hint !== "supplier" ? supabase.from("clients").select("id, full_name, phone, email").eq("owner_id", companyId).limit(5000) : Promise.resolve({ data: [] }),
        hint !== "trip" && hint !== "client" ? supabase.from("suppliers").select("id, full_name, phone, email").eq("owner_id", companyId).limit(3000) : Promise.resolve({ data: [] }),
      ]);
      const collect = (approx: boolean) => {
        const found: { score: number; item: Choice }[] = [];
        for (const { row, score } of rank(tripData, intent.query, (t) => `${t.title} ${t.destination ?? ""} ${t.clientName}`, approx)) {
          found.push({ score, item: { type: "trip", label: row.title, href: `/dashboard/trips/${row.id}`, sub: row.clientName || row.destination || undefined, date: row.start_date } });
        }
        for (const { row, score } of rank((clientRows as Record<string, string | null>[]) ?? [], intent.query, (c) => c.full_name ?? "", approx)) {
          found.push({ score, item: { type: "client", label: row.full_name as string, href: `/dashboard/clients/${row.id}`, sub: row.phone || row.email || undefined } });
        }
        for (const { row, score } of rank((supplierRows as Record<string, string | null>[]) ?? [], intent.query, (s) => s.full_name ?? "", approx)) {
          found.push({ score, item: { type: "supplier", label: row.full_name as string, href: "/dashboard/suppliers", sub: row.phone || row.email || undefined } });
        }
        return found.sort((a, b) => b.score - a.score).slice(0, MAX_ITEMS).map((f) => f.item);
      };
      let items = collect(false);
      let approx = false;
      if (!items.length) {
        items = collect(true);
        approx = items.length > 0;
      }
      if (!items.length) return { kind: "none", reason: "noMatch" };
      // un solo risultato e un «vai a…» esplicito: ci si porta subito
      if (items.length === 1 && intent.go && !approx) return { kind: "go", href: items[0].href, label: items[0].label };
      return { kind: "choices", items, approx };
    }

    return { kind: "none", reason: "noMatch" };
  } catch {
    return { kind: "none", reason: "error" };
  }
}
