import type { SupabaseClient } from "@supabase/supabase-js";
import { parseLogoShape, type LogoShape } from "@/lib/logoShape";

// Carta intestata delle stampe: logo (o mongolfiera), nome e contatti dell'agenzia. I contatti sono un testo libero che il titolare
// scrive in Impostazioni (ai_preferences.print_contacts): sulla carta va solo quello che ha deciso lui.

export type Letterhead = { name: string; logoUrl: string | null; logoShape: LogoShape; contacts: string };

export const MAX_CONTACTS = 300;
export const MAX_CONTACT_LINES = 4;

/** Righe pulite, senza vuoti: al massimo quattro, così l'intestazione resta bassa. */
export function cleanContacts(text: unknown): string {
  if (typeof text !== "string") return "";
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, MAX_CONTACT_LINES)
    .join("\n")
    .slice(0, MAX_CONTACTS);
}

export type NetworkContacts = { address: string | null; postal_code: string | null; city: string | null; province: string | null; phone: string | null; vat_number: string | null };
export const NETWORK_CONTACT_COLUMNS = "address, postal_code, city, province, phone, vat_number";

/** I contatti scritti nel profilo della Rete, già in forma di intestazione. */
export function networkContacts(p: NetworkContacts | null | undefined, vatLabel: string): string {
  if (!p) return "";
  const city = [p.postal_code, p.city, p.province && p.province !== p.city ? `(${p.province})` : null].filter(Boolean).join(" ");
  return cleanContacts([[p.address, city].filter(Boolean).join(", "), p.phone, p.vat_number ? `${vatLabel} ${p.vat_number}` : null].filter(Boolean).join("\n"));
}

type ProfileRow = { agency_name: string | null; full_name: string | null; logo_url: string | null; logo_shape: string | null; ai_preferences: Record<string, unknown> | null };

/** La carta intestata di chi stampa dal gestionale (titolare o collega). */
export async function fetchLetterhead(supabase: SupabaseClient, companyId: string): Promise<Letterhead> {
  const { data, error } = await supabase.from("profiles").select("agency_name, full_name, logo_url, logo_shape, ai_preferences").eq("id", companyId).maybeSingle();
  if (error) console.error("[carta intestata]", error.code, error.message);
  const p = data as ProfileRow | null;
  return {
    name: p?.agency_name?.trim() || p?.full_name?.trim() || "",
    logoUrl: p?.logo_url || null,
    logoShape: parseLogoShape(p?.logo_shape),
    contacts: cleanContacts(p?.ai_preferences?.print_contacts),
  };
}

/** I contatti per le pagine viste dal cliente, che il profilo dell'agenzia non lo legge (migrazione 0115; prima restano vuoti). */
export async function fetchPrintContacts(supabase: SupabaseClient, ownerId: string): Promise<string> {
  const { data, error } = await supabase.rpc("agency_print_contacts", { p_owner: ownerId });
  return error ? "" : cleanContacts(data);
}
