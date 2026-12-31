"use server";

import { z } from "zod";
import { rememberHotel } from "@/lib/hotelLibrary";
import { getProLang } from "@/lib/i18n/server";
import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { MAX_ASK } from "@/lib/webAsk";
import { confirmKept, forgetKept, keepFind } from "@/lib/webKept";

const Hotel = z.object({ name: z.string().trim().min(1).max(160), area: z.string().max(200), why: z.string().max(400), rating: z.string().max(40), place: z.string().trim().min(1).max(160), bookingUrl: z.string().max(300).nullable() });

/** Un hotel trovato su internet entra nell'archivio dell'agenzia: lo stesso da cui «Suggerisci strutture ricettive» pesca per prima cosa. */
export async function keepHotel(input: z.input<typeof Hotel>): Promise<boolean> {
  const hotel = Hotel.safeParse(input);
  if (!hotel.success || !(await getCachedUser()) || (await getIsClientOnly())) return false;
  return rememberHotel(await createClient(), hotel.data, null);
}

const Approved = z.object({
  q: z.string().trim().min(3).max(MAX_ASK),
  lang: z.enum(["it", "en"]).optional(),
  from: z.enum(["kept", "found", "news"]),
  answer: z.string().trim().max(3000).optional(),
  without: z.array(z.string().max(300)).max(20).default([]),
});
/** «È giusta, ricordala»: la risposta resta per sempre nella memoria di Zefiro, con le correzioni dell'agente (0123). */
export async function keepAnswer(input: z.input<typeof Approved>): Promise<boolean> {
  const it = Approved.safeParse(input);
  const user = await getCachedUser();
  if (!it.success || !user || (await getIsClientOnly())) return false;
  return keepFind(await createClient(), await companyIdOf(user.id), it.data.q, it.data.lang ?? (await getProLang()), it.data);
}
/** Dopo un ricontrollo: «tengo la mia». */
export async function confirmAnswer(q: string): Promise<boolean> {
  const user = await getCachedUser();
  if (!user || typeof q !== "string" || q.length > MAX_ASK) return false;
  return confirmKept(await createClient(), await companyIdOf(user.id), q, await getProLang());
}
export async function forgetAnswer(key: string): Promise<boolean> {
  const user = await getCachedUser();
  if (!user || !/^[0-9a-f]{64}$/.test(key)) return false;
  return forgetKept(await createClient(), await companyIdOf(user.id), key);
}
