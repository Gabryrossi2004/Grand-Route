"use server";

import { createClient, getCachedUser } from "@/lib/supabase/server";
import type { SupplierCategory } from "@/lib/types";
import { companyIdOf } from "@/lib/team";

export type PlaceSupplier = { id: string; full_name: string; category: SupplierCategory; email: string | null; phone: string | null; notes: string | null };
export type PlaceSuppliers = { ready: boolean; tagged: PlaceSupplier[]; used: PlaceSupplier[] };

const COLS = "id, full_name, category, email, phone, notes";
const MISSING = /column|does not exist|schema cache/i;

// I fornitori dell'agenzia legati a un paese (o a una regione italiana): quelli segnati a mano nella
// rubrica e quelli già usati nei servizi dei viaggi che toccano quel paese.
export async function getSuppliersForPlace(country: string, region?: string): Promise<PlaceSuppliers> {
  const empty: PlaceSuppliers = { ready: false, tagged: [], used: [] };
  const code = String(country ?? "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return empty;
  const user = await getCachedUser();
  if (!user) return empty;
  const companyId = await companyIdOf(user.id);
  const supabase = await createClient();

  const tagged = await supabase.from("suppliers").select(`${COLS}, regions`).eq("owner_id", companyId).contains("countries", [code]).order("full_name");
  if (tagged.error) return MISSING.test(tagged.error.message) ? empty : { ...empty, ready: true };
  let taggedRows = (tagged.data as (PlaceSupplier & { regions: string[] })[]) ?? [];
  if (region) taggedRows = taggedRows.filter((s) => s.regions.length === 0 || s.regions.includes(region));

  let usedRows: PlaceSupplier[] = [];
  if (!region) {
    const { data: trips } = await supabase
      .from("trips")
      .select("id")
      .eq("owner_id", companyId)
      .or(`countries.cs.{${code}},auto_countries.cs.{${code}}`)
      .limit(500);
    const tripIds = ((trips as { id: string }[] | null) ?? []).map((t) => t.id);
    if (tripIds.length) {
      // a gruppi: con centinaia di viaggi l'indirizzo della richiesta diventerebbe troppo lungo
      const parts: string[][] = [];
      for (let i = 0; i < tripIds.length; i += 100) parts.push(tripIds.slice(i, i + 100));
      const found = await Promise.all(parts.map((part) => supabase.from("trip_services").select("supplier_id").in("trip_id", part).not("supplier_id", "is", null).limit(1000)));
      const services = found.flatMap((f) => (f.data as { supplier_id: string }[] | null) ?? []);
      const ids = [...new Set(services.map((s) => s.supplier_id))].filter((id) => !taggedRows.some((t) => t.id === id));
      if (ids.length) {
        const { data } = await supabase.from("suppliers").select(COLS).eq("owner_id", companyId).in("id", ids).order("full_name");
        usedRows = (data as PlaceSupplier[] | null) ?? [];
      }
    }
  }
  const strip = ({ id, full_name, category, email, phone, notes }: PlaceSupplier): PlaceSupplier => ({ id, full_name, category, email, phone, notes });
  return { ready: true, tagged: taggedRows.map(strip), used: usedRows };
}
