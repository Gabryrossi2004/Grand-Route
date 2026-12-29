import type { SupabaseClient } from "@supabase/supabase-js";
import { buildAccountingBriefing, buildBriefing, buildSetupBriefing, type AccountingBriefingData, type BriefingItem, type SetupData } from "@/lib/agencyBriefing";
import { preflightBriefing } from "@/lib/briefingPreflight";
import { quotesBriefing } from "@/lib/quotesBriefing";
import { agencyIncome, fetchAll } from "@/lib/fetchAll";
import { isModuleOn } from "@/lib/modules";
import { riconfermaDays } from "@/lib/opsSheet";
import { romeToday } from "@/lib/destinationInfo";
import { agencyMoney } from "@/lib/tripMoneyData";
import { agencyCallbacks, agencySales } from "@/lib/salesData";
import { repliesToRead } from "@/lib/reconfirm/unread";
import { buildQuotes } from "@/lib/salesPhase";
import type { Trip } from "@/lib/types";

// Il riepilogo di Zefiro: cosa merita attenzione oggi. Lo usano la Home e Zefiro sul computer. Nessuna AI.
export async function loadBriefing({
  supabase,
  companyId,
  isMember,
  prefs,
  allTrips,
  focusTrips,
  lang,
  locale,
}: {
  supabase: SupabaseClient;
  companyId: string;
  isMember: boolean;
  /** ai_preferences dell'agenzia: le funzioni spente non compaiono */
  prefs: unknown;
  allTrips: Trip[];
  /** i viaggi da guardare: tutti, o solo quelli seguiti da chi legge */
  focusTrips: Trip[];
  lang: "it" | "en";
  locale: string;
}) {
  const opsOn = isModuleOn(prefs, "operativo");
  const partnerOn = isModuleOn(prefs, "partner");
  const focusIds = new Set(focusTrips.map((trip) => trip.id));

  // Riconferme ai fornitori ancora aperte (scheda operativa; niente se la tabella non c'è ancora):
  // parte insieme alle altre richieste, non dopo, per non allungare l'attesa.
  const reconfirmDays = riconfermaDays(romeToday());
  const [{ data: paidIncome }, { data: dueIncome }, { data: briefingClients }, { data: openReconfirm }, { data: accounting }, { data: setup }, sales, supplierReplies, money, callbacks] = await Promise.all([
    allTrips.length
      ? agencyIncome(supabase, companyId)
      : Promise.resolve({ data: [] }),
    // Pagamenti da incassare, per il briefing di Zefiro
    allTrips.length
      ? supabase
          .from("trip_payments")
          .select("trip_id, amount, due_date, paid_date, direction, trips!inner(owner_id)")
          .eq("trips.owner_id", companyId)
          .is("paid_date", null)
          .not("due_date", "is", null)
      : Promise.resolve({ data: [] }),
    // Clienti dei viaggi (per sapere se mancano i documenti d'identità)
    allTrips.some((trip) => trip.client_id)
      ? fetchAll((from, to) =>
          supabase
            .from("clients")
            .select("id, full_name, id_card_number, passport_number, passport_expiry, date_of_birth")
            .eq("owner_id", companyId)
            .order("id")
            .range(from, to),
        ).then((data) => ({ data }), () => ({ data: [] }))
      : Promise.resolve({ data: [] }),
    opsOn
      ? supabase
          .from("ops_rows")
          .select("supplier, status")
          .eq("owner_id", companyId)
          .in("service_date", reconfirmDays)
          .neq("supplier", "")
          .not("status", "in", "(riconfermato,cancellato)")
          .limit(2000)
      : Promise.resolve({ data: [] }),
    // Fatture e ordini tra partner per la colonna «Contabilità» (vuoto se la migrazione 0068 non c'è ancora)
    // (rete Partner: per ora solo del fondatore)
    isMember || !partnerOn ? Promise.resolve({ data: null }) : supabase.rpc("network_accounting_briefing"),
    // Impostazioni dell'agenzia ancora da completare (logo, termini, numero SOS): le ricorda il briefing al titolare
    isMember ? Promise.resolve({ data: null }) : supabase.from("profiles").select("logo_url, terms_and_conditions, emergency_phone").eq("id", companyId).maybeSingle(),
    // Fasi dei preventivi scelte a mano (vuoto se la migrazione 0108 non c'è ancora)
    agencySales(supabase, companyId),
    // Risposte dei fornitori alle riconferme che Zefiro ha lasciato da leggere
    opsOn ? repliesToRead(supabase, companyId) : Promise.resolve(0),
    // Totali interni delle pratiche (vuoto se la migrazione 0114 non c'è ancora)
    agencyMoney(supabase, companyId),
    // Giorni scelti per richiamare i clienti (vuoto se la migrazione 0116 non c'è ancora)
    agencyCallbacks(supabase, companyId),
  ]);
  const reconfirmRows = (openReconfirm as { supplier: string; status: string }[] | null) ?? [];

  const items: BriefingItem[] = buildBriefing({
    reconfirm: {
      services: reconfirmRows.length,
      suppliers: new Set(reconfirmRows.map((r) => r.supplier.trim().toLowerCase())).size,
      label:
        reconfirmDays.length > 1
          ? reconfirmDays
              .map((d) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { weekday: "long" }))
              .join(", ")
              .replace(/, (?=[^,]*$)/, lang === "en" ? " and " : " e ")
          : lang === "en"
            ? "tomorrow"
            : "domani",
    },
    supplierReplies,
    today: romeToday(),
    lang,
    trips: focusTrips,
    payments: ((dueIncome as { trip_id: string; amount: number; due_date: string | null; paid_date: string | null; direction: string }[] | null) ?? []).filter((p) => focusIds.has(p.trip_id)),
    clients:
      (briefingClients as {
        id: string;
        full_name: string;
        id_card_number: string | null;
        passport_number: string | null;
        passport_expiry: string | null;
        date_of_birth: string | null;
      }[] | null) ?? [],
  });
  items.push(...buildAccountingBriefing(accounting as AccountingBriefingData | null, romeToday(), lang));
  // Controlli automatici (gratis) sui viaggi che partono nelle prossime 3 settimane
  items.push(...(await preflightBriefing(supabase, focusTrips, romeToday(), lang).catch(() => [])));
  // Preventivi inviati o in trattativa, fermi da qualche giorno
  items.push(
    ...quotesBriefing(
      buildQuotes({ trips: focusTrips, sales, income: (paidIncome as { trip_id: string; paid_date: string }[] | null) ?? [], clients: new Map(((briefingClients as { id: string; full_name: string }[] | null) ?? []).map((c) => [c.id, c.full_name])), money, callbacks, today: romeToday() }).quotes,
      lang,
      romeToday(),
    ),
  );
  items.push(...buildSetupBriefing(setup as SetupData | null, lang));
  return { items, paidIncome, money };
}
