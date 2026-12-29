import type { SupabaseClient } from "@supabase/supabase-js";
import { repliesToRead } from "@/lib/reconfirm/unread";

// Zefiro sul computer: gli avvisi da mostrare accanto all'avatar. Solo numeri, niente nomi né testi: possono finire in una
// notifica di Windows, sullo schermo di chiunque passi.

export type DesktopAlertId = "replies" | "clients" | "partners" | "orders" | "help";
export type DesktopAlert = { id: DesktopAlertId; n: number };

export const ALERT_HREF: Record<DesktopAlertId, string> = {
  replies: "/dashboard/posta?cartella=riconferme",
  clients: "/dashboard/messages",
  partners: "/dashboard/posta",
  orders: "/dashboard/ordini",
  help: "/dashboard/domande",
};

export async function desktopAlerts(supabase: SupabaseClient, companyId: string, userId: string): Promise<DesktopAlert[]> {
  const [replies, clients, mail, orders, help] = await Promise.all([
    repliesToRead(supabase, companyId),
    supabase
      .from("trip_messages")
      .select("id, trips!inner(owner_id)", { count: "exact", head: true })
      .eq("trips.owner_id", companyId)
      .eq("author_role", "client")
      .is("read_at", null)
      .neq("author_id", userId),
    supabase.rpc("mail_unread_count"),
    supabase.rpc("network_todo_counts"),
    supabase.rpc("help_counts"),
  ]);
  const all: DesktopAlert[] = [
    { id: "replies", n: replies },
    { id: "clients", n: clients.count ?? 0 },
    { id: "partners", n: Number(mail.data) || 0 },
    { id: "orders", n: Number((orders.data as { buyer?: number } | null)?.buyer) || 0 },
    { id: "help", n: Number((help.data as { unseen?: number } | null)?.unseen) || 0 },
  ];
  return all.filter((a) => a.n > 0);
}

/** Avvisi cresciuti dall'ultima volta: solo per quelli parte una notifica. La prima volta nessuno. */
export function newAlerts(before: DesktopAlert[] | null, now: DesktopAlert[]): DesktopAlert[] {
  if (!before) return [];
  return now.filter((a) => a.n > (before.find((b) => b.id === a.id)?.n ?? 0));
}

/** «riepilogo di oggi», «cosa devo fare oggi?»: la risposta è il riepilogo della Home. */
export const isSummaryAsk = (text: string) =>
  /^\s*(?:(?:il |un |dammi (?:il |un )?|fammi (?:il |un )?)?(?:riepilogo|riassunto|briefing)(?: di oggi| del giorno| della giornata)?|cosa (?:devo|dobbiamo|c'è da|ho da) (?:fare|guardare) oggi|(?:today's |the |my )?(?:summary|briefing)(?: for today)?|what (?:do i have|should i|do i need) to do today)\s*[?!.]*\s*$/i.test(text.replace(/[’`]/g, "'"));

/** Versione del sito pubblicata: il programma resta aperto per giorni e si ricarica quando cambia. */
export const siteVersion = () => process.env.VERCEL_GIT_COMMIT_SHA ?? "locale";
