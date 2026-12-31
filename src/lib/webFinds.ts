import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { createClient } from "@/lib/supabase/server";
import { askKey, type WebAsked, type WebFound } from "@/lib/webAsk";

// Zefiro impara dalle ricerche fatte: la stessa domanda, anche scritta in un altro modo, per 30 giorni non si paga più (0119).
// Vale per tutte le agenzie, perché sono informazioni pubbliche: della domanda si salva solo l'impronta, non il testo né chi l'ha
// fatta. Ogni ricerca è firmata dal sito: una riga scritta da altri non viene mai mostrata.
export type Db = Awaited<ReturnType<typeof createClient>>;
export const KEEP_DAYS = 30;

const key = () => process.env.CLIENT_DATA_ENCRYPTION_KEY || "";
export const sign = (what: string, text: string) => createHmac("sha256", key()).update(`${what}\n${text}`).digest("base64url");
export function isSigned(what: string, text: string, given: string): boolean {
  if (!key()) return false;
  const a = Buffer.from(sign(what, text));
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const print = (question: string, lang: string) => createHash("sha256").update(askKey(question, lang)).digest("hex");

const url = z.string().max(2000);
const FoundSchema = z.object({
  on: z.string(), hotels: z.boolean(), place: z.string(), answer: z.string(),
  items: z.array(z.object({ name: z.string(), area: z.string(), why: z.string(), score: z.string(), site: url.nullable(), booking: url.nullable(), page: url.nullable() })),
  sources: z.array(z.object({ title: z.string(), url })), what: z.string().optional(),
});

export const read = (what: string, text: string, given: string): WebFound | null => (isSigned(what, text, given) ? (FoundSchema.safeParse(JSON.parse(text)).data ?? null) : null);

export async function recallFind(db: Db, question: string, lang: string): Promise<(WebFound & { lasting: boolean }) | null> {
  const k = print(question, lang);
  const { data, error } = await db.rpc("web_find", { p_key: k });
  const row = (data as { result: string; sign: string; kept?: boolean }[] | null)?.[0];
  const found = error || !row ? null : read(`find ${k}`, row.result, row.sign);
  const lasting = Boolean(row?.kept);
  return found && (lasting || Date.now() - Date.parse(found.on) < KEEP_DAYS * 86_400_000) ? { ...found, lasting } : null;
}
export async function rememberFind(db: Db, question: string, lang: string, found: WebFound): Promise<void> {
  if (!key()) return;
  const k = print(question, lang);
  const text = JSON.stringify(found);
  const { error } = await db.rpc("web_find_save", { p_key: k, p_found: text, p_sign: sign(`find ${k}`, text) });
  if (error) console.error("[ricerca web] memoria:", error.code);
}
/** Approvata così com'è: nella memoria comune non scade più (0123). */
export async function lastingFind(db: Db, question: string, lang: string): Promise<void> {
  await db.rpc("web_find_keep", { p_key: print(question, lang) });
}

/** «Le tue ricerche» (0122): solo la domanda, e solo per chi l'ha fatta. Finché la tabella non c'è, la cronologia resta vuota. */
const MISSING = /^(?:42P01|PGRST205)$/;
export async function noteAsk(db: Db, question: string, lang: string, on: string): Promise<void> {
  const { error } = await db.from("web_asks").upsert({ ask_key: print(question, lang), lang, question, found_on: on, asked_at: new Date().toISOString() }, { onConflict: "user_id,ask_key" });
  if (error && !MISSING.test(error.code)) console.error("[ricerca web] cronologia:", error.code);
}
export async function listAsks(db: Db, lang: string): Promise<WebAsked[]> {
  // solo quelle ancora gratis: riaprirne una non deve mai far partire una ricerca a pagamento
  const last = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await db.from("web_asks").select("ask_key, question, found_on").eq("lang", lang).gt("found_on", last).order("asked_at", { ascending: false }).limit(50);
  if (error && !MISSING.test(error.code)) console.error("[ricerca web] cronologia:", error.code);
  return ((data as { ask_key: string; question: string; found_on: string }[] | null) ?? []).map((a) => ({ key: a.ask_key, q: a.question, on: a.found_on }));
}

/** La foto passa dal nostro sito, e solo per le pagine trovate da noi: la firma impedisce di usarlo per scaricare altro. */
export const photoHref = (page: string | null) => (page && key() ? `/dashboard/cerca/foto?u=${encodeURIComponent(page)}&s=${sign("photo", page)}` : null);
