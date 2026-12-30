import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { createClient } from "@/lib/supabase/server";
import { askKey, type WebFound } from "@/lib/webAsk";

// Zefiro impara dalle ricerche fatte: la stessa domanda, anche scritta in un altro modo, per 30 giorni non si paga più (0119).
// Vale per tutte le agenzie, perché sono informazioni pubbliche: della domanda si salva solo l'impronta, non il testo né chi l'ha
// fatta. Ogni ricerca è firmata dal sito: una riga scritta da altri non viene mai mostrata.
type Db = Awaited<ReturnType<typeof createClient>>;
export const KEEP_DAYS = 30;

const key = () => process.env.CLIENT_DATA_ENCRYPTION_KEY || "";
export const sign = (what: string, text: string) => createHmac("sha256", key()).update(`${what}\n${text}`).digest("base64url");
export function isSigned(what: string, text: string, given: string): boolean {
  if (!key()) return false;
  const a = Buffer.from(sign(what, text));
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
const print = (question: string, lang: string) => createHash("sha256").update(askKey(question, lang)).digest("hex");

const url = z.string().max(2000);
const FoundSchema = z.object({
  on: z.string(), hotels: z.boolean(), place: z.string(), answer: z.string(),
  items: z.array(z.object({ name: z.string(), area: z.string(), why: z.string(), score: z.string(), site: url.nullable(), booking: url.nullable(), page: url.nullable() })),
  sources: z.array(z.object({ title: z.string(), url })),
});

export async function recallFind(db: Db, question: string, lang: string): Promise<WebFound | null> {
  const k = print(question, lang);
  const { data, error } = await db.rpc("web_find", { p_key: k });
  const row = (data as { result: string; sign: string }[] | null)?.[0];
  if (error || !row || !isSigned(`find ${k}`, row.result, row.sign)) return null;
  const found = FoundSchema.safeParse(JSON.parse(row.result));
  return found.success && Date.now() - Date.parse(found.data.on) < KEEP_DAYS * 86_400_000 ? found.data : null;
}
export async function rememberFind(db: Db, question: string, lang: string, found: WebFound): Promise<void> {
  if (!key()) return;
  const k = print(question, lang);
  const text = JSON.stringify(found);
  const { error } = await db.rpc("web_find_save", { p_key: k, p_found: text, p_sign: sign(`find ${k}`, text) });
  if (error) console.error("[ricerca web] memoria:", error.code);
}

/** La foto passa dal nostro sito, e solo per le pagine trovate da noi: la firma impedisce di usarlo per scaricare altro. */
export const photoHref = (page: string | null) => (page && key() ? `/dashboard/cerca/foto?u=${encodeURIComponent(page)}&s=${sign("photo", page)}` : null);
