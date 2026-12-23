import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadMyAgencyRequests, loadShowcaseAgencies } from "@/lib/travelerAgencies";
import { countryNameIn, countryOptionsIn, flagOf, namesOf } from "@/lib/geo/countryCodes";
import MyAgencyRequests from "@/components/MyAgencyRequests";
import { ShowcaseAgencyCard } from "@/components/ShowcaseAgency";
import Bold from "@/lib/i18n/Bold";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(TRAVELER_TEXTS)).t("agenciesTitle") };
}

const norm = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Vetrina delle agenzie per chi viaggia da solo: si cerca per paese (anche senza aver creato un viaggio) e per città
export default async function TravelerAgenciesPage({ searchParams }: { searchParams: Promise<{ paese?: string; citta?: string }> }) {
  const { t, lang } = await getProTexts(TRAVELER_TEXTS);
  const sp = await searchParams;
  const country = sp.paese && /^[A-Za-z]{2}$/.test(sp.paese) && namesOf(sp.paese).length ? sp.paese.toUpperCase() : null;
  const city = String(sp.citta ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const [agencies, requests] = await Promise.all([loadShowcaseAgencies(supabase, country), loadMyAgencyRequests(supabase)]);
  const shown = (agencies ?? []).filter((a) => !city || norm(`${a.city ?? ""} ${a.address ?? ""}`).includes(norm(city)));
  const qs = (id: string) => `/viaggiatore/agenzie/${id}${country ? `?paese=${country}` : ""}`;
  const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("agenciesTitle")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          {t("agenciesIntro")}
        </p>
      </div>

      <form className="grid gap-2 rounded-2xl border border-gr-line bg-white p-3 sm:grid-cols-[1fr_1fr_auto]" action="/viaggiatore/agenzie">
        <select name="paese" defaultValue={country ?? ""} aria-label={t("country")} className={field}>
          <option value="">{t("allCountries")}</option>
          {countryOptionsIn(lang).map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="citta" defaultValue={city} placeholder={t("cityPh")} aria-label={t("city")} className={field} />
        <button type="submit" className="flex items-center justify-center gap-1.5 rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
          <Search size={15} /> {t("search")}
        </button>
      </form>

      <MyAgencyRequests requests={requests} />

      {agencies === null ? (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("showcaseNotReady")}</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-6 text-sm text-slate-600">
          {agencies.length === 0 ? t("agenciesSoon") : t("noCity")}
        </p>
      ) : (
        <>
          {country && (
            <p className="text-sm text-slate-600">
              {flagOf(country)} <Bold text={t("specialistsFirst", { country: countryNameIn(country, lang) })} />
            </p>
          )}
          <ul className="grid gap-4 sm:grid-cols-2">
            {shown.map((a) => (
              <li key={a.id}>
                <ShowcaseAgencyCard agency={a} href={qs(a.id)} country={country} />
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">{t("orderNote")}</p>
        </>
      )}
    </div>
  );
}
