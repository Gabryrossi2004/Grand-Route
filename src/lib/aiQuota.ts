import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";
import { companyIdOf, getTeamPeople } from "@/lib/team";
import { costInEuro, formatEuro, parseAiPlan, planById, type AiPlanId, type AiUsageTokens, type PricedModel } from "@/lib/aiPricing";
import { effectivePlan, welcomeBonus, type WelcomeBonus } from "@/lib/welcomeBonus";

// Limiti d'uso delle funzioni AI (generazione itinerario, lettura listini,
// lettura richieste dei clienti). Ogni chiamata costa denaro: questi tetti
// evitano che un uso eccessivo o un abuso faccia salire la bolletta.
// Contano insieme tutte e tre le funzioni, per ogni singolo utente.
// Per cambiare i limiti basta modificare i numeri qui sotto.
const MAX_CALLS_PER_HOUR = 12;
const MAX_CALLS_PER_DAY = 40;

// Lunghezza massima del testo che si può dare in pasto all'AI.
export const MAX_DRAFT_CHARS = 60_000;
export const MAX_PRICE_LIST_CHARS = 150_000;

export type AiKind = "itinerary" | "client_request" | "price_list" | "review" | "rules_test" | "message_draft" | "translation" | "reconfirm" | "mail" | "command" | "web" | "web_check";

export function tooLongMessage(maxChars: number) {
  return `Il testo è troppo lungo (massimo circa ${Math.round(maxChars / 1000)}.000 caratteri). Dividilo in più parti.`;
}


// Inizio della giornata e del mese in Italia (il budget si rinnova a mezzanotte).
export function romeBoundaries(now = new Date()) {
  const wall = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Rome" }) + " UTC");
  const offset = wall.getTime() - Math.floor(now.getTime() / 1000) * 1000;
  const day = new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) - offset);
  const month = new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), 1) - offset);
  return { day, month };
}

// Registra il costo di una chiamata all'AI già eseguita (token → euro).
// Non lancia mai errori: un contatore che non funziona non deve rompere Zefiro.
export async function recordAiCost(kind: AiKind, usage: AiUsageTokens | null | undefined, priced: PricedModel = "sonnet") {
  if (!usage) return;
  try {
    const user = await getCachedUser();
    if (!user) return;
    const supabase = await createClient();
    const { error } = await supabase.from("ai_usage").insert({
      user_id: user.id,
      kind: `cost:${kind}`,
      input_tokens: (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0),
      output_tokens: usage.output_tokens ?? 0,
      cost_eur: Number(costInEuro(usage, priced).toFixed(5)),
    });
    if (error) console.error("[aiQuota] costo non registrato:", error.message);
  } catch (error) {
    console.error("[aiQuota] errore nel registrare il costo:", error);
  }
}

export type AiUsageSummary = {
  plan: AiPlanId; // il pacchetto scelto
  dailyBudgetEur: number; // quello che vale oggi (con il bonus di benvenuto, se c'è)
  bonus: { daysLeft: number; until: string; plan: AiPlanId } | null;
  spentTodayEur: number;
  spentMonthEur: number;
  callsToday: number;
  callsMonth: number;
  byFeature: { kind: string; calls: number; costEur: number }[];
  // chi nell'agenzia ha usato Zefiro (il budget è dell'agenzia: lo condividono tutti); vuoto senza colleghi
  byPerson: { userId: string; name: string; todayEur: number; monthEur: number }[];
  available: boolean; // false se la migrazione 0035 non è stata eseguita
};

// Pacchetto scelto e bonus di benvenuto (30 giorni di Plus in regalo ai professionisti appena registrati).
// Il pacchetto e il budget sono dell'agenzia: un collaboratore usa quello del suo titolare e i consumi di tutti si sommano
// (migrazione 0080: prima di quella ognuno vede solo i propri).
async function readPlan(userId: string): Promise<{ plan: AiPlanId; bonus: WelcomeBonus | null }> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("ai_plan, created_at, is_professional, is_traveler").eq("id", userId).maybeSingle();
  const row = data as { ai_plan?: string; created_at?: string; is_professional?: boolean | null; is_traveler?: boolean | null } | null;
  const plan = parseAiPlan(row?.ai_plan);
  const eligible = row?.is_professional !== false && !row?.is_traveler;
  return { plan, bonus: eligible ? welcomeBonus(row?.created_at) : null };
}

// Consumi dell'utente: oggi e nel mese, con il dettaglio per funzione.
export async function getAiUsageSummary(): Promise<AiUsageSummary | null> {
  const user = await getCachedUser();
  if (!user) return null;
  const supabase = await createClient();
  const { plan: chosenPlan, bonus } = await readPlan(await companyIdOf(user.id));
  const plan = chosenPlan;
  const { day, month } = romeBoundaries();

  // Il budget è dell'agenzia: si sommano i consumi di tutte le persone del team
  const people = await getTeamPeople();
  const ids = [...new Set([user.id, ...people.map((p) => p.id)])];
  const { data, error } = await supabase
    .from("ai_usage")
    .select("user_id, kind, cost_eur, created_at")
    .in("user_id", ids)
    .or("kind.like.cost:%,kind.eq.client:zefiro")
    .gte("created_at", month.toISOString())
    .limit(5000);

  const base = {
    plan,
    dailyBudgetEur: planById(effectivePlan(plan, bonus)).dailyBudgetEur,
    bonus: bonus ? { daysLeft: bonus.daysLeft, until: bonus.until.toISOString(), plan: bonus.plan } : null,
  };
  if (error) {
    return { ...base, spentTodayEur: 0, spentMonthEur: 0, callsToday: 0, callsMonth: 0, byFeature: [], byPerson: [], available: false };
  }

  let spentToday = 0;
  let spentMonth = 0;
  let callsToday = 0;
  const perFeature = new Map<string, { calls: number; costEur: number }>();
  const perPerson = new Map<string, { todayEur: number; monthEur: number }>();
  for (const row of data ?? []) {
    const cost = Number(row.cost_eur) || 0;
    spentMonth += cost;
    const who = perPerson.get(String(row.user_id)) ?? { todayEur: 0, monthEur: 0 };
    who.monthEur += cost;
    const isToday = new Date(row.created_at as string) >= day;
    if (isToday) {
      spentToday += cost;
      callsToday++;
      who.todayEur += cost;
    }
    perPerson.set(String(row.user_id), who);
    const kind = String(row.kind).replace("cost:", "");
    const entry = perFeature.get(kind) ?? { calls: 0, costEur: 0 };
    entry.calls++;
    entry.costEur += cost;
    perFeature.set(kind, entry);
  }
  return {
    ...base,
    spentTodayEur: spentToday,
    spentMonthEur: spentMonth,
    callsToday,
    callsMonth: data?.length ?? 0,
    byFeature: [...perFeature.entries()].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => b.costEur - a.costEur),
    byPerson:
      people.length > 1
        ? people
            .map((p) => ({ userId: p.id, name: p.name, ...(perPerson.get(p.id) ?? { todayEur: 0, monthEur: 0 }) }))
            .filter((p) => p.monthEur > 0)
            .sort((a, b) => b.monthEur - a.monthEur)
        : [],
    available: true,
  };
}

// Da chiamare subito prima di una chiamata all'AI. Richiede un utente
// autenticato, controlla i limiti e, se tutto è in regola, registra l'uso.
// Se la tabella dei contatori non esiste ancora (migrazione 0030 non
// eseguita) o il database non risponde, la funzione AI resta disponibile:
// meglio un servizio attivo che bloccato per un problema del contatore.
// record = false: controlla limiti e budget senza contare una nuova richiesta (per i passaggi
// successivi di una stessa generazione, che conta come una sola).
export async function reserveAiCall(
  kind: AiKind,
  options: { record?: boolean } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCachedUser();
  if (!user) return { ok: false, error: "Sessione scaduta: accedi di nuovo." };
  if (await getIsClientOnly()) return { ok: false, error: "Questa funzione è riservata ai professionisti." };

  try {
    const supabase = await createClient();
    const now = Date.now();
    const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();

    const [hourly, daily] = await Promise.all([
      supabase
        .from("ai_usage")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .not("kind", "like", "cost:%")
        .not("kind", "like", "client:%")
        .not("kind", "like", "free:%")
        .not("kind", "like", "traveler:%")
        .gte("created_at", hourAgo),
      supabase
        .from("ai_usage")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .not("kind", "like", "cost:%")
        .not("kind", "like", "client:%")
        .not("kind", "like", "free:%")
        .not("kind", "like", "traveler:%")
        .gte("created_at", dayAgo),
    ]);

    if (hourly.error || daily.error) {
      console.error("[aiQuota] contatore non disponibile:", hourly.error?.message ?? daily.error?.message);
      return { ok: true };
    }

    if ((hourly.count ?? 0) >= MAX_CALLS_PER_HOUR) {
      return {
        ok: false,
        error: "Hai fatto molte richieste nell'ultima ora. Riprova tra un po', oppure continua a mano.",
      };
    }
    if ((daily.count ?? 0) >= MAX_CALLS_PER_DAY) {
      return {
        ok: false,
        error: "Hai raggiunto il limite giornaliero di richieste. Riprova domani, oppure continua a mano.",
      };
    }

    // Budget giornaliero del pacchetto (in euro, si azzera a mezzanotte)
    const summary = await getAiUsageSummary();
    if (summary?.available && summary.spentTodayEur >= summary.dailyBudgetEur) {
      return {
        ok: false,
        error: `Hai usato tutto il budget di Zefiro di oggi (${formatEuro(summary.dailyBudgetEur)}). Si rinnova a mezzanotte: nel frattempo puoi continuare a mano, oppure passare a un pacchetto più ampio nelle Impostazioni.`,
      };
    }

    if (options.record === false) return { ok: true };
    const { error: insertError } = await supabase.from("ai_usage").insert({ user_id: user.id, kind });
    if (insertError) console.error("[aiQuota] registrazione non riuscita:", insertError.message);
    return { ok: true };
  } catch (error) {
    console.error("[aiQuota] errore inatteso:", error);
    return { ok: true };
  }
}
