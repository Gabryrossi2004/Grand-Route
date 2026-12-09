"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { namesOf } from "@/lib/geo/countryCodes";
import { companyIdOf, getTeamContext } from "@/lib/team";
import { MEDIA_BUCKET } from "@/lib/network/media";

// Vetrina per i viaggiatori: l'agenzia sceglie se comparire nell'elenco e come presentarsi
export async function saveTravelerListing(formData: FormData) {
  const user = await getCachedUser();
  if (!user) return;
  const companyId = await companyIdOf(user.id);
  // impostazioni dell'agenzia: solo i titolari
  if (!(await getTeamContext())?.isTitolare) redirect("/dashboard/settings/viaggiatori?error=titolare");
  const listing = formData.get("listing") === "on";
  const blurb = String(formData.get("blurb") ?? "").trim().slice(0, 600) || null;
  const countries = [...new Set(formData.getAll("countries").map((c) => String(c).toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c) && namesOf(c).length))].slice(0, 30);
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("agency_name").eq("id", companyId).maybeSingle();
  // Senza il nome dell'agenzia i viaggiatori non saprebbero chi è
  if (listing && !String(profile?.agency_name ?? "").trim()) redirect("/dashboard/settings/viaggiatori?error=nome");
  const city = String(formData.get("city") ?? "").trim().slice(0, 80) || null;
  const address = String(formData.get("address") ?? "").trim().slice(0, 200) || null;
  const base = { traveler_listing: listing, traveler_blurb: blurb, traveler_countries: countries };
  // città e indirizzo arrivano con la migrazione 0093: senza, si salva il resto
  let { error } = await supabase.from("profiles").update({ ...base, traveler_city: city, traveler_address: address }).eq("id", companyId);
  if (error && /traveler_(city|address)/.test(error.message ?? "")) ({ error } = await supabase.from("profiles").update(base).eq("id", companyId));
  if (error) redirect("/dashboard/settings/viaggiatori?error=db");
  revalidatePath("/dashboard/settings/viaggiatori");
  redirect("/dashboard/settings/viaggiatori?saved=1");
}

// ── Foto della vetrina per i viaggiatori (copertina e fino a 6 foto) ─────────────────
type PhotoResult = { ok: true } | { ok: false; error: string };
const MAX_TRAVELER_PHOTOS = 6;

async function photoContext() {
  const user = await getCachedUser();
  if (!user) return null;
  if (!(await getTeamContext())?.isTitolare) return { error: await serverErr("La vetrina dell'agenzia la cambia il titolare.") } as const;
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("traveler_cover, traveler_gallery").eq("id", user.id).maybeSingle();
  if (error || !data) return { error: await serverErr("Per le foto serve l'aggiornamento del database (migrazione 0093).") } as const;
  return { user, supabase, row: data as { traveler_cover: string | null; traveler_gallery: string[] | null } } as const;
}
const ownPath = (userId: string, path: string) => path.startsWith(`${userId}/`) && !path.includes("..") && path.length < 300;

// Toglie il file solo se non è usato anche nella vetrina della Rete
async function dropPhoto(ctx: NonNullable<Exclude<Awaited<ReturnType<typeof photoContext>>, { error: string }>>, path: string | null) {
  if (!path || !ownPath(ctx.user.id, path)) return;
  const { data: np } = await ctx.supabase.from("network_profiles").select("cover_path, gallery").eq("user_id", ctx.user.id).maybeSingle();
  const used = np && (np.cover_path === path || ((np.gallery as string[] | null) ?? []).includes(path));
  if (!used) await ctx.supabase.storage.from(MEDIA_BUCKET).remove([path]);
}

export async function setTravelerCover(path: string | null): Promise<PhotoResult> {
  const ctx = await photoContext();
  if (!ctx) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if ("error" in ctx) return { ok: false, error: await serverErr(ctx.error as string) };
  if (path !== null && !ownPath(ctx.user.id, path)) return { ok: false, error: await serverErr("Dati non validi.") };
  const { error } = await ctx.supabase.from("profiles").update({ traveler_cover: path }).eq("id", ctx.user.id);
  if (error) return { ok: false, error: await serverErr("Non sono riuscito a salvare. Riprova.") };
  if (ctx.row.traveler_cover && ctx.row.traveler_cover !== path) await dropPhoto(ctx, ctx.row.traveler_cover);
  revalidatePath("/dashboard/settings/viaggiatori");
  return { ok: true };
}

export async function addTravelerPhoto(path: string): Promise<PhotoResult> {
  const ctx = await photoContext();
  if (!ctx) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if ("error" in ctx) return { ok: false, error: await serverErr(ctx.error as string) };
  if (!ownPath(ctx.user.id, path)) return { ok: false, error: await serverErr("Dati non validi.") };
  const gallery = ctx.row.traveler_gallery ?? [];
  if (gallery.length >= MAX_TRAVELER_PHOTOS) return { ok: false, error: `Puoi mettere al massimo ${MAX_TRAVELER_PHOTOS} foto.` };
  const { error } = await ctx.supabase.from("profiles").update({ traveler_gallery: [...gallery, path] }).eq("id", ctx.user.id);
  if (error) return { ok: false, error: await serverErr("Non sono riuscito a salvare. Riprova.") };
  revalidatePath("/dashboard/settings/viaggiatori");
  return { ok: true };
}

export async function removeTravelerPhoto(path: string): Promise<PhotoResult> {
  const ctx = await photoContext();
  if (!ctx) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if ("error" in ctx) return { ok: false, error: await serverErr(ctx.error as string) };
  const gallery = ctx.row.traveler_gallery ?? [];
  if (!gallery.includes(path)) return { ok: true };
  const { error } = await ctx.supabase.from("profiles").update({ traveler_gallery: gallery.filter((p) => p !== path) }).eq("id", ctx.user.id);
  if (error) return { ok: false, error: await serverErr("Non sono riuscito a salvare. Riprova.") };
  await dropPhoto(ctx, path);
  revalidatePath("/dashboard/settings/viaggiatori");
  return { ok: true };
}
