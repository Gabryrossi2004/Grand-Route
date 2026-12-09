import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { DEFAULT_LEVELS, DEFAULT_LEVELS_EN, parseLevels } from "@/lib/benefits";
import { countryNameIn, countryOptionsIn, flagOf } from "@/lib/geo/countryCodes";
import { getProTexts } from "@/lib/i18n/server";
import { BENEFITS_TEXTS } from "../settings.texts";
import SubmitButton from "@/components/SubmitButton";
import ConfirmDeleteButton from "@/components/community/ConfirmDeleteButton";
import { addOffer, deleteOffer, saveLoyalty, toggleOffer } from "./actions";

export async function generateMetadata() {
  const { t } = await getProTexts(BENEFITS_TEXTS);
  return { title: t("title") };
}

type Offer = { id: string; title: string; body: string | null; valid_until: string | null; active: boolean; kind?: string; country_code?: string | null; place?: string | null };

const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent";
const dateIn = (iso: string, locale: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

export default async function BenefitsSettingsPage() {
  const { t, lang, locale } = await getProTexts(BENEFITS_TEXTS);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";
  const [{ data: loyalty, error }, { data: offerRows }] = await Promise.all([
    supabase.from("agency_loyalty").select("*").eq("owner_id", companyId).maybeSingle(),
    supabase.from("agency_offers").select("*").eq("owner_id", companyId).order("created_at", { ascending: false }),
  ]);
  const notReady = Boolean(error);
  const levels = loyalty ? parseLevels(loyalty.levels) : lang === "en" ? DEFAULT_LEVELS_EN : DEFAULT_LEVELS;
  const rows = [...levels, ...Array.from({ length: Math.max(0, 5 - levels.length) }, () => ({ name: "", min: 0, perks: "" }))].slice(0, 5);
  const offers = (offerRows as Offer[] | null) ?? [];
  const countries = countryOptionsIn(lang);
  const phase2 = loyalty ? "referral_bonus" in loyalty : true;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Link href="/dashboard/settings" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={14} /> {t("back")}
        </Link>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {t("intro")}{" "}
          <Link href="/dashboard/statistiche/vantaggi" className="font-medium text-gr-primary underline decoration-dotted">
            {t("seeStats")}
          </Link>
        </p>
      </div>

      {notReady && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("needs0053")}
        </p>
      )}

      <form action={saveLoyalty} className="flex flex-col gap-4 rounded-2xl border border-gr-line bg-white p-5">
        <h2 className="text-lg font-semibold text-gr-primary">{t("loyaltyTitle")}</h2>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <input type="checkbox" name="enabled" defaultChecked={Boolean(loyalty?.enabled)} className="h-4 w-4" />
          {t("enable")}
        </label>
        <label className="text-sm text-slate-700">
          {t("perPoint")}
          <span className="mt-1 flex items-center gap-2">
            <input name="euros_per_point" type="number" min="1" step="1" defaultValue={Number(loyalty?.euros_per_point ?? 10)} className={`${input} w-28`} />
            <span className="text-slate-500">{t("perPointUnit")}</span>
          </span>
          <span className="mt-1 block text-xs text-slate-500">{t("perPointHint")}</span>
        </label>
        <label className="text-sm text-slate-700">
          {t("welcome")}
          <textarea name="intro" rows={2} maxLength={1000} defaultValue={loyalty?.intro ?? ""} placeholder={t("welcomePh")} className={`${input} mt-1`} />
        </label>
        <div className="grid gap-3 rounded-xl border border-gr-line p-3 sm:grid-cols-2">
          <label className="text-sm text-slate-700">
            {t("referral")}
            <input name="referral_bonus" type="number" min="0" defaultValue={Number(loyalty?.referral_bonus ?? 100)} className={`${input} mt-1`} />
            <span className="mt-1 block text-xs text-slate-500">{t("referralHint")}</span>
          </label>
          <label className="text-sm text-slate-700">
            {t("birthday")}
            <input name="birthday_bonus" type="number" min="0" defaultValue={Number(loyalty?.birthday_bonus ?? 0)} className={`${input} mt-1`} />
            <span className="mt-1 block text-xs text-slate-500">{t("birthdayHint")}</span>
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-800 sm:col-span-2">
            <input type="checkbox" name="greetings" defaultChecked={Boolean(loyalty?.greetings)} className="mt-0.5 h-4 w-4" />
            <span>{t("greetings")}</span>
          </label>
          {!phase2 && <p className="text-xs text-amber-700 sm:col-span-2">{t("needs0054")}</p>}
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-slate-800">{t("levels")}</p>
          <div className="flex flex-col gap-3">
            {rows.map((l, i) => (
              <div key={i} className="grid gap-2 rounded-xl bg-gr-cream p-3 sm:grid-cols-[1fr_110px]">
                <input name={`level_name_${i}`} defaultValue={l.name} placeholder={t("levelName", { n: i + 1 })} maxLength={40} className={input} />
                <input name={`level_min_${i}`} type="number" min="0" defaultValue={l.name ? l.min : ""} placeholder={t("levelMin")} className={input} />
                <input name={`level_perks_${i}`} defaultValue={l.perks} placeholder={t("levelPerks")} maxLength={300} className={`${input} sm:col-span-2`} />
              </div>
            ))}
          </div>
        </div>
        <SubmitButton pendingLabel={t("saving")} className="w-fit rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
          {t("saveProgramme")}
        </SubmitButton>
      </form>

      <section className="flex flex-col gap-4 rounded-2xl border border-gr-line bg-white p-5">
        <h2 className="text-lg font-semibold text-gr-primary">{t("offersTitle")}</h2>
        <p className="-mt-2 text-sm text-slate-600">{t("offersIntro")}</p>
        <form action={addOffer} className="flex flex-col gap-2 rounded-xl bg-gr-cream p-3">
          <select name="kind" defaultValue="offerta" className={input} aria-label={t("type")}>
            <option value="offerta">{t("kindOffer")}</option>
            <option value="convenzione">{t("kindDeal")}</option>
          </select>
          <input name="title" required minLength={3} maxLength={120} placeholder={t("offerTitle")} className={input} />
          <div className="grid gap-2 sm:grid-cols-2">
            <select name="country_code" defaultValue="" className={input} aria-label={t("country")}>
              <option value="">{t("allCountries")}</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            <input name="place" maxLength={80} placeholder={t("place")} className={input} />
          </div>
          <textarea name="body" rows={3} maxLength={2000} placeholder={t("details")} className={input} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="notify" defaultChecked className="h-4 w-4" />
            {t("notify")}
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            {t("validUntil")}
            <input name="valid_until" type="date" className={`${input} w-auto`} />
          </label>
          <SubmitButton pendingLabel={t("publishing")} className="w-fit rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
            {t("publish")}
          </SubmitButton>
        </form>
        {offers.length === 0 ? (
          <p className="text-sm text-slate-500">{t("none")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {offers.map((o) => (
              <li key={o.id} className="rounded-xl border border-gr-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {o.title} {!o.active && <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{t("hidden")}</span>}
                    </p>
                    <p className="text-xs text-slate-500">
                      {o.kind === "convenzione" ? t("deal") : t("offer")}
                      {o.country_code ? ` · ${flagOf(o.country_code)} ${countryNameIn(o.country_code, lang)}` : ""}
                      {o.place ? ` · ${o.place}` : ""}
                      {o.valid_until ? t("validUntilDate", { date: dateIn(o.valid_until, locale) }) : ""}
                    </p>
                    {o.body && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{o.body}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <form action={toggleOffer.bind(null, o.id, !o.active)}>
                      <button type="submit" className="text-xs font-medium text-gr-primary hover:underline">
                        {o.active ? t("hide") : t("show")}
                      </button>
                    </form>
                    <ConfirmDeleteButton action={deleteOffer.bind(null, o.id)} confirmText={t("confirmDelete")} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
