import { askKey, nearAsk, type WebFound, type WebKept } from "@/lib/webAsk";
import { type Db, isSigned, KEEP_DAYS, lastingFind, print, read, recallFind, rememberFind, sign } from "@/lib/webFinds";
import { checkWeb } from "@/lib/webSearchAi";

// Le risposte trovate su internet e approvate dall'agente (0123, Gabriele 31/12/2026): non scadono, e l'agenzia le può correggere.
// Orari e trasporti però cambiano: dopo 30 giorni, la prima volta che qualcuno la chiede, Zefiro la ricontrolla. Se è cambiata non la
// sostituisce: propone quella nuova e sceglie l'agente. «on» è il giorno dell'ultima verifica. Regole: docs/RICERCA-WEB.md
// Finché la tabella non c'è, non se ne trovano.
type Row = { ask_key: string; lang: string; question: string; result: string; sign: string; edited: boolean; kept_at: string; news: string | null; news_sign: string | null; checked_on: string | null };
/** «due»: è ora di ricontrollarla. */
export type Kept = { found: WebFound; edited: boolean; on: string; news: WebFound | null; due: boolean };
const seal = (owner: string, k: string) => `kept ${owner} ${k}`;
const newsSeal = (owner: string, k: string) => `news ${owner} ${k}`;
const today = () => new Date().toISOString().slice(0, 10);
const old30 = (day: string) => Date.now() - Date.parse(day) >= KEEP_DAYS * 86_400_000;
export const isStale = (found: WebFound) => old30(found.on);
const sameText = (a: WebFound, b: WebFound) => a.answer === b.answer && a.items.map((i) => i.name).join() === b.items.map((i) => i.name).join();
const mine = (db: Db, owner: string, k: string) => db.from("web_kept").select("*").eq("owner_id", owner).eq("ask_key", k).maybeSingle();

/** Quella approvata dall'agenzia per questa domanda, anche se scritta in un altro modo. */
export async function recallKept(db: Db, owner: string, question: string, lang: string): Promise<Kept | null> {
  const k = print(question, lang);
  const row = (await mine(db, owner, k)).data as Row | null;
  const found = row && read(seal(owner, k), row.result, row.sign);
  if (!found) return null;
  const news = row.news && row.news_sign ? read(newsSeal(owner, k), row.news, row.news_sign) : null;
  return { found, edited: row.edited, on: row.kept_at.slice(0, 10), news, due: !news && isStale(found) && (!row.checked_on || old30(row.checked_on)) };
}
export async function isKept(db: Db, owner: string, question: string, lang: string): Promise<boolean> {
  const { data } = await db.from("web_kept").select("ask_key").eq("owner_id", owner).eq("ask_key", print(question, lang)).maybeSingle();
  return Boolean(data);
}
/** Una domanda quasi uguale già approvata: si propone prima di pagare una ricerca nuova. */
export async function nearKept(db: Db, owner: string, question: string, lang: string): Promise<string | null> {
  const { data } = await db.from("web_kept").select("question").eq("owner_id", owner).eq("lang", lang).order("kept_at", { ascending: false }).limit(1000);
  const asked = askKey(question, lang);
  return (data as { question: string }[] | null)?.find((a) => nearAsk(askKey(a.question, lang), asked))?.question ?? null;
}

async function patch(db: Db, owner: string, k: string, found: WebFound | null, news: WebFound | null): Promise<boolean> {
  const text = found && JSON.stringify(found);
  const next = news && JSON.stringify(news);
  const { error } = await db
    .from("web_kept")
    .update({ ...(text ? { result: text, sign: sign(seal(owner, k), text) } : {}), news: next, news_sign: next && sign(newsSeal(owner, k), next) })
    .eq("owner_id", owner)
    .eq("ask_key", k);
  if (error) console.error("[ricerca web] ricontrollo:", error.code);
  return !error;
}

/** Approva la risposta che si sta guardando, magari corretta: quella già approvata, quella trovata o la nuova proposta. Dallo schermo arriva solo la correzione. */
export type KeepChange = { from: "kept" | "found" | "news"; answer?: string; without: string[] };
export async function keepFind(db: Db, owner: string, question: string, lang: string, change: KeepChange): Promise<boolean> {
  const k = print(question, lang);
  const old = change.from === "found" ? null : await recallKept(db, owner, question, lang);
  const base = change.from === "found" ? await recallFind(db, question, lang) : change.from === "news" ? old?.news : old?.found;
  if (!base) return false;
  const answer = change.answer ?? base.answer;
  const items = base.items.filter((i) => !change.without.includes(i.name));
  if (!answer && !items.length) return false;
  const corrected = answer !== base.answer || items.length !== base.items.length;
  const edited = corrected || (change.from !== "found" && Boolean(old?.edited));
  // chi la corregge la sta verificando adesso
  const found: WebFound = { on: corrected ? today() : base.on, hotels: base.hotels, place: base.place, answer, items, sources: base.sources };
  const text = JSON.stringify(found);
  const { error } = await db.from("web_kept").upsert(
    { owner_id: owner, ask_key: k, lang, question, result: text, sign: sign(seal(owner, k), text), edited, kept_at: new Date().toISOString(), news: null, news_sign: null },
    { onConflict: "owner_id,ask_key" },
  );
  if (error) {
    console.error("[ricerca web] approvata:", error.code);
    return false;
  }
  // la memoria comune tiene solo il testo trovato dal sito: una correzione resta dell'agenzia
  if (!edited) await lastingFind(db, question, lang);
  return true;
}
/** «La mia va ancora bene»: vale come verificata oggi. */
export async function confirmKept(db: Db, owner: string, question: string, lang: string): Promise<boolean> {
  const old = await recallKept(db, owner, question, lang);
  return old ? patch(db, owner, print(question, lang), { ...old.found, on: today() }, null) : false;
}
export async function forgetKept(db: Db, owner: string, k: string): Promise<boolean> {
  const { error } = await db.from("web_kept").delete().eq("owner_id", owner).eq("ask_key", k);
  return !error;
}
export async function listKept(db: Db, owner: string): Promise<WebKept[]> {
  const { data } = await db.from("web_kept").select("*").eq("owner_id", owner).order("kept_at", { ascending: false }).limit(500);
  return ((data as Row[] | null) ?? []).flatMap((r) => {
    if (!isSigned(seal(owner, r.ask_key), r.result, r.sign)) return [];
    const found = read(seal(owner, r.ask_key), r.result, r.sign);
    return found ? [{ key: r.ask_key, lang: r.lang, q: r.question, on: r.kept_at.slice(0, 10), checked: found.on, edited: r.edited, answer: found.answer, names: found.items.map((i) => i.name) }] : [];
  });
}

/** Un'altra agenzia l'ha già rifatta o ricontrollata: si usa quella, gratis. */
export async function freeCheck(db: Db, owner: string, question: string, lang: string, old: Kept): Promise<Kept> {
  if (old.edited || !old.due) return old;
  const fresh = await recallFind(db, question, lang);
  if (!fresh || isStale(fresh)) return old;
  const { lasting: _, ...news } = fresh;
  void _;
  const next: Kept = sameText(news, old.found) ? { ...old, found: { ...old.found, on: news.on }, due: false } : { ...old, news, due: false };
  await patch(db, owner, print(question, lang), next.found, next.news);
  return next;
}

/** Il ricontrollo su internet, con l'AI: al massimo uno ogni 30 giorni, e solo se qualcuno fa la domanda. Null = non si è potuto verificare. */
export async function recheck(db: Db, owner: string, question: string, lang: "it" | "en", old: Kept): Promise<{ same: WebFound } | { news: WebFound } | null> {
  const k = print(question, lang);
  // segnato prima di partire: anche un controllo non riuscito si paga
  const { data } = await db.from("web_kept").update({ checked_on: today() }).eq("owner_id", owner).eq("ask_key", k).select("ask_key");
  if (!data?.length) return null;
  const { found: base, edited } = old;
  const now = await checkWeb(question, base, lang, new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" }));
  if (!now) return null;
  // la correzione di un'agenzia non deve finire, nemmeno riscritta, nella memoria comune
  if (now.same) {
    const same = { ...base, on: today() };
    await patch(db, owner, k, same, null);
    if (!edited) {
      await rememberFind(db, question, lang, same);
      await lastingFind(db, question, lang);
    }
    return { same };
  }
  const news: WebFound = { on: today(), hotels: base.hotels, place: base.place, answer: now.answer, items: base.items.filter((i) => !now.gone.includes(i.name)), sources: now.sources };
  await patch(db, owner, k, null, { ...news, what: now.what });
  if (!edited) await rememberFind(db, question, lang, news);
  return { news: { ...news, what: now.what } };
}
