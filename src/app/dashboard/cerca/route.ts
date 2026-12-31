import { NextResponse } from "next/server";
import { reserveAiCall } from "@/lib/aiQuota";
import { getProLang } from "@/lib/i18n/server";
import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { inQuestion, MAX_ASK, wantsHotels, type WebFound, type WebNews, type WebShown } from "@/lib/webAsk";
import { listAsks, noteAsk, photoHref, recallFind, rememberFind } from "@/lib/webFinds";
import { freeCheck, isStale, nearKept, recallKept, recheck } from "@/lib/webKept";
import { searchWeb } from "@/lib/webSearchAi";

// Le ricerche su internet di Zefiro. Un indirizzo e non una «server action»: può durare quasi un minuto e le azioni si mettono in
// fila. Prima guarda se la risposta c'è già (gratis), poi cerca. Regole: docs/RICERCA-WEB.md
export const maxDuration = 120;
const NO_STORE = { headers: { "Cache-Control": "no-store" } };
const fail = (why: "signedOut" | "nothing" | "limit" | "off" | "error", status = 200, message?: string) => NextResponse.json({ why, message }, { status, ...NO_STORE });

type Kept = WebShown["kept"];
/** Gli hotel che l'agenzia ha già scelto in quel posto. */
async function keptHotels(db: Awaited<ReturnType<typeof createClient>>, question: string): Promise<Kept> {
  if (!wantsHotels(question)) return [];
  const { data } = await db.from("hotel_library").select("name, area, why, rating, booking_url, place").order("times_chosen", { ascending: false }).order("last_chosen_at", { ascending: false }).limit(500);
  return ((data as { name: string; area: string; why: string; rating: string; booking_url: string | null; place: string }[] | null) ?? [])
    .filter((h) => inQuestion(question, [h.place, h.area]))
    .slice(0, 5)
    .map((h) => ({ name: h.name, area: h.area, why: h.why, score: h.rating, booking: h.booking_url }));
}
const newer = (n: WebFound): WebNews => ({ what: n.what ?? "", answer: n.answer, names: n.items.map((i) => i.name), sources: n.sources });
const show = (found: WebFound & { lasting?: boolean }, kept: Kept, free: boolean, approved?: string): WebShown => ({ ...found, kept, free, approved, items: found.items.map(({ page, ...item }) => ({ ...item, photo: photoHref(page) })) });

export async function POST(request: Request) {
  const user = await getCachedUser();
  if (!user) return fail("signedOut", 401);
  if (await getIsClientOnly()) return fail("error", 403);
  const body = (await request.json().catch(() => null)) as { q?: unknown; again?: unknown; exact?: unknown; check?: unknown } | null;
  const q = typeof body?.q === "string" ? body.q.replace(/\s+/g, " ").trim().slice(0, MAX_ASK) : "";
  if (q.length < 3) return fail("nothing");
  const lang = await getProLang();
  const db = await createClient();
  try {
    const again = body?.again === true;
    const owner = await companyIdOf(user.id);
    // ricontrollo di una risposta approvata con più di 30 giorni: parte mentre l'agente legge già quella che c'è
    if (body?.check === true) {
      const old = await recallKept(db, owner, q, lang);
      const go = old?.due && process.env.ANTHROPIC_API_KEY && (await reserveAiCall("web_check")).ok;
      const done = go ? await recheck(db, owner, q, lang, old) : null;
      return NextResponse.json(!done ? { check: "no" } : "same" in done ? { check: "same" } : { check: "news", news: newer(done.news) }, NO_STORE);
    }
    const [kept, before, approved] = await Promise.all([keptHotels(db, q), again ? null : recallFind(db, q, lang), again ? null : recallKept(db, owner, q, lang)]);
    // prima quella approvata dall'agenzia, poi la memoria comune, poi una domanda simile già approvata; solo alla fine si paga
    if (approved) {
      const now = await freeCheck(db, owner, q, lang, approved);
      await noteAsk(db, q, lang, now.found.on);
      return NextResponse.json({ ...show(now.found, kept, true, now.on), due: now.due, stale: isStale(now.found) && !now.news, news: now.news ? newer(now.news) : undefined }, NO_STORE);
    }
    if (before) {
      await noteAsk(db, q, lang, before.on);
      return NextResponse.json({ ...show(before, kept, true), stale: isStale(before) }, NO_STORE);
    }
    const near = again || body?.exact === true ? null : await nearKept(db, owner, q, lang);
    if (near) return NextResponse.json({ near }, NO_STORE);
    if (!process.env.ANTHROPIC_API_KEY) return fail("off");
    const reserved = await reserveAiCall("web");
    if (!reserved.ok) return fail("limit", 200, reserved.error);
    const today = new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" });
    const found = await searchWeb(q, lang, today);
    if (!found) return fail("nothing");
    await rememberFind(db, q, lang, found);
    await noteAsk(db, q, lang, found.on);
    return NextResponse.json(show(found, kept, false), NO_STORE);
  } catch (error) {
    console.error("[ricerca web]", (error as Error)?.message);
    return fail("error");
  }
}

/** «Le tue ricerche»: ognuno vede e cancella solo le sue (regola del database, 0122). */
export async function GET() {
  if (!(await getCachedUser())) return fail("signedOut", 401);
  return NextResponse.json({ asked: await listAsks(await createClient(), await getProLang()) }, NO_STORE);
}
export async function DELETE(request: Request) {
  const user = await getCachedUser();
  if (!user) return fail("signedOut", 401);
  const key = new URL(request.url).searchParams.get("k");
  const mine = (await createClient()).from("web_asks").delete().eq("user_id", user.id);
  const { error } = await (key ? mine.eq("ask_key", key) : mine);
  return error ? fail("error", 500) : NextResponse.json({}, NO_STORE);
}
