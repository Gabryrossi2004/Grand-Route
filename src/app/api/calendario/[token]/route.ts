import { createClient } from "@supabase/supabase-js";
import { buildIcs, type IcsOrder } from "@/lib/network/ics";
import { areaHosts, siteOrigin } from "@/lib/areas";

// Calendario dei servizi per il telefono: il fornitore si iscrive a questo indirizzo (webcal://…) da Google Calendar,
// Apple Calendario o Outlook, che lo rileggono da soli. Non c'è login: lo protegge l'indirizzo segreto (64 caratteri
// casuali, creato in Agenda → «Calendario sul telefono» e sostituibile quando si vuole). Serve la migrazione 0082.
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "private, max-age=300", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token: raw } = await ctx.params;
  const token = raw.replace(/\.ics$/i, "");
  if (!/^[a-f0-9]{48,128}$/.test(token)) return new Response("Calendario non trovato", { status: 404, headers: HEADERS });

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data, error } = await supabase.rpc("network_calendar_feed", { p_token: token });
  if (error) return new Response("Calendario non disponibile, riprova tra poco", { status: 503, headers: HEADERS });
  const orders = (data ?? []) as IcsOrder[];
  // un indirizzo valido ma senza servizi è un calendario vuoto; uno sbagliato (o sostituito) ha lo stesso aspetto, ma
  // non dà nessuna informazione: nessuno può capire se esiste
  const origin = areaHosts() || process.env.NEXT_PUBLIC_SITE_URL ? siteOrigin("pro") : new URL(request.url).origin;
  const body = buildIcs(orders, origin.replace(/\/$/, ""), "Grand Route · i miei servizi");
  return new Response(body, {
    status: 200,
    headers: { ...HEADERS, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="grand-route.ics"' },
  });
}
