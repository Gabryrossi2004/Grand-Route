import AgencyLogo from "@/components/AgencyLogo";
import type { LogoShape } from "@/lib/logoShape";
import type { Activity, ActivityPhoto, Trip, TripDay, TripPayment } from "@/lib/types";
import { activityTypes, detailFieldLabel, labelIn, visibleDetailEntries } from "@/lib/activityTypes";
import { richTextClassName, toSafeHtml } from "@/lib/richText";
import { sanitizeHtml } from "@/lib/sanitize";
import { formatEuro, getDisplayPrice } from "@/lib/price";
import { themeFontVariables } from "@/lib/themeFonts";
import PhotoGallery from "@/components/PhotoGallery";
import { darkenForWhiteText, sanitizeHex } from "@/lib/brandColor";
import Image from "next/image";
import ChatText from "@/components/ChatText";
import PlaceButtons from "@/components/PlaceButtons";
import PrintButton from "@/components/PrintButton";
import PrintLetterhead, { SHEET_KIND, SHEET_TITLE } from "@/components/print/PrintLetterhead";
import { fetchPrintContacts } from "@/lib/letterhead";
import { createClient } from "@/lib/supabase/server";
import TripRouteMap from "@/components/routeMap/TripRouteMap";
import { getLang } from "@/lib/i18n/server";
import { tripPlaces } from "@/lib/placeLinks";
import { activityLabel, detailLabel, localeFor, translate, type Lang, type TKey, type Vars } from "@/lib/i18n";

type ActivityWithPhotos = Activity & { activity_photos: ActivityPhoto[] };
type DayWithActivities = TripDay & { activities: ActivityWithPhotos[] };

function formatDate(value: string | null, locale: string) {
  if (!value) return null;
  return new Date(`${value}T00:00:00`).toLocaleDateString(locale);
}

function dayDateLabel(day: TripDay, index: number, locale: string, t: (key: TKey, vars?: Vars) => string) {
  return day.day_date
    ? new Date(day.day_date).toLocaleDateString(locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : t("trip.day", { n: index + 1 });
}

// Presentazione dell'itinerario di un viaggio, brandizzata con il tema
// scelto dall'agenzia: usata sia dalla pagina pubblica (/t/[slug], accesso
// tramite link e viaggio pubblicato) sia dall'area clienti autenticata
// (/client/trips/[id], accesso tramite login e proprietà del viaggio).
export default async function TripItineraryView({
  trip,
  days,
  agencyName,
  logoUrl,
  logoShape,
  agencyTerms,
  brandColor,
  headerExtra,
  payments,
  activityAction,
  contentTop,
  showPdfButton,
}: {
  trip: Trip;
  days: DayWithActivities[];
  agencyName?: string | null;
  logoUrl?: string | null;
  logoShape?: LogoShape;
  agencyTerms?: string | null;
  // Colore del brand dell'agenzia: colora l'intestazione (se non c'è la foto) e la fascia sotto di essa.
  brandColor?: string | null;
  headerExtra?: React.ReactNode;
  payments?: TripPayment[];
  // Pulsante opzionale su ogni attività (usato dall'area clienti per chiedere modifiche)
  activityAction?: (activityId: string) => React.ReactNode;
  // Contenuto in cima alla pagina, sotto l'intestazione (conto alla rovescia, documenti...)
  contentTop?: React.ReactNode;
  // Pulsante "Salva in PDF" per chi guarda l'itinerario (cliente o visitatore)
  showPdfButton?: boolean;
}) {
  const lang = await getLang();
  const locale = localeFor(lang);
  const t = (key: TKey, vars?: Vars) => translate(lang, key, vars);
  const theme = trip.theme || "elegante";
  // Itinerario "per giornata intera": ogni giorno è un solo blocco di testo
  const daysMode = trip.itinerary_mode === "days";
  const price = getDisplayPrice(trip);
  // Google Maps e Google Earth: solo i luoghi scritti dall'agenzia
  const places = daysMode ? null : tripPlaces(days, trip);

  const dateRange =
    trip.start_date && trip.end_date
      ? `${new Date(trip.start_date).toLocaleDateString(locale)} – ${new Date(trip.end_date).toLocaleDateString(locale)}`
      : null;

  const contacts = await fetchPrintContacts(await createClient(), trip.owner_id);
  const brand = sanitizeHex(brandColor);
  const headerBackground = brand ? darkenForWhiteText(brand) : null;

  return (
    <div data-theme={theme} className={`themed-page ${themeFontVariables} min-h-screen print:min-h-0 print:!bg-white`}>
      {headerExtra}
      <PrintLetterhead head={{ name: agencyName ?? "", logoUrl: logoUrl ?? null, logoShape: logoShape ?? "smussato", contacts }} lang={lang} />
      {/* in stampa: sotto la carta intestata resta solo la foto, bassa, e il titolo va fuori in blu */}
      <header
        className={`theme-accent-bg relative flex min-h-[18rem] items-end overflow-hidden px-4 py-10 text-white print:h-[45mm] print:min-h-0 print:rounded-lg print:p-0 ${trip.cover_image_url ? "" : "print:hidden"}`}
        style={headerBackground && !trip.cover_image_url ? { backgroundColor: headerBackground } : undefined}
      >
        {trip.cover_image_url && (
          <>
            <Image src={trip.cover_image_url} alt="" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-black/25 print:hidden" />
          </>
        )}
        <div className="relative mx-auto w-full max-w-3xl print:hidden">
          {(logoUrl || agencyName) && (
            <div className="mb-3 flex items-center gap-2">
              {logoUrl && (
                <AgencyLogo src={logoUrl} shape={logoShape ?? "smussato"} size={44} />
              )}
              {agencyName && <span className="text-sm font-medium opacity-90">{agencyName}</span>}
            </div>
          )}
          <h1 className="theme-heading-font text-3xl font-semibold" style={{ color: trip.title_color || "#ffffff" }}>
            {trip.title}
          </h1>
          {trip.destination && <p className="mt-1 text-white/90">{trip.destination}</p>}
          {dateRange && <p className="mt-1 text-sm text-white/80">{dateRange}</p>}
        </div>
        {brand && <div className="absolute inset-x-0 bottom-0 h-1.5 print:hidden" style={{ backgroundColor: brand }} aria-hidden />}
      </header>

      <div className="hidden pt-6 font-[family-name:var(--font-ui)] print:block">
        <p className={SHEET_KIND}>{t("trip.sheetKind")}{dateRange ? ` · ${dateRange}` : ""}</p>
        <p role="heading" aria-level={1} className={`mt-1 ${SHEET_TITLE}`}>{trip.title}</p>
        {trip.destination && trip.destination.trim() !== trip.title.trim() && <p className="mt-1 text-sm text-[#4d5a6d]">{trip.destination}</p>}
      </div>

      <main className="mx-auto max-w-3xl px-4 py-10 print:max-w-none print:px-0 print:py-6">
        {showPdfButton && (
          <div className="mb-4 flex justify-end print:hidden">
            <PrintButton label={t("trip.savePdf")} />
          </div>
        )}
        {/* conto alla rovescia, documenti da scaricare…: servono sullo schermo, non sul foglio */}
        {contentTop && <div className="print:hidden">{contentTop}</div>}
        {trip.itinerary_stage === "preliminare" && (
          <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <strong>{t("trip.preliminaryTitle")}</strong> {t("trip.preliminaryText")}
          </div>
        )}

        {trip.itinerary_stage !== "preliminare" && days.length > 0 && agencyName && (
          <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <span aria-hidden className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">✓</span>
            <span>
              <strong>{t("trip.verifiedTitle", { agency: agencyName })}</strong> {t("trip.verifiedText")}
            </span>
          </div>
        )}

        {days.length === 0 && <p className="theme-muted">{t("trip.soon")}</p>}

        {days.length > 0 && (
          <div className="mb-6">
            <TripRouteMap tripId={trip.id} destination={trip.destination} color={brand ?? undefined} />
          </div>
        )}

        {days.length > 0 && (
          <section className="theme-card mb-10 p-5">
            <h2 className="theme-heading-font mb-3 text-lg font-semibold">{t("trip.summary")}</h2>
            <div className="flex flex-col gap-3">
              {days.map((day, index) => (
                <div key={day.id} className="theme-border break-inside-avoid border-t pt-3 first:border-t-0 first:pt-0">
                  <p className="theme-heading-font text-sm font-semibold">
                    <span className="capitalize">{dayDateLabel(day, index, locale, t)}</span>
                    {day.title && <span className="font-normal"> — {day.title}</span>}
                  </p>
                  <ul className="mt-1 flex flex-col gap-0.5">
                    {!daysMode && day.activities.map((activity) => (
                      <li key={activity.id} className="flex items-baseline gap-2 text-sm">
                        {activity.start_time && (
                          <span className="theme-muted shrink-0 text-xs">{activity.start_time.slice(0, 5)}</span>
                        )}
                        <span>{activity.title}</span>
                      </li>
                    ))}
                    {!daysMode && day.activities.length === 0 && <li className="theme-muted text-sm">{t("trip.freeDay")}</li>}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col gap-8">
          {days.map((day, index) => {
            const dateLabel = dayDateLabel(day, index, locale, t);

            return (
              <section key={day.id}>
                <h2 className="theme-heading-font mb-3 break-after-avoid text-lg font-semibold">
                  <span className="capitalize">{dateLabel}</span>
                  {day.title && <span className="font-normal"> — {day.title}</span>}
                </h2>
                {daysMode ? (
                  <div className="theme-card p-5">
                    {day.activities.filter((activity) => activity.description).length === 0 ? (
                      <p className="theme-muted text-sm">{t("trip.noActivities")}</p>
                    ) : (
                      day.activities
                        .filter((activity) => activity.description)
                        .map((activity) => (
                          <div key={activity.id}>
                            <div
                              className={richTextClassName}
                              dangerouslySetInnerHTML={{ __html: sanitizeHtml(toSafeHtml(activity.description ?? "")) }}
                            />
                            {activityAction && <div className="pt-2">{activityAction(activity.id)}</div>}
                          </div>
                        ))
                    )}
                  </div>
                ) : (
                <ol className="flex flex-col gap-3">
                  {day.activities.map((activity) => {
                    const meta = activityTypes[activity.activity_type];
                    const Icon = meta.icon;
                    const detailEntries = visibleDetailEntries(activity.details);
                    const spots = places?.get(activity.id);
                    const hasBody =
                      activity.location ||
                      !!spots?.places.length ||
                      activity.description ||
                      detailEntries.length > 0 ||
                      (activity.activity_photos && activity.activity_photos.length > 0);
                    return (
                      <li
                        key={activity.id}
                        style={{ borderLeftColor: meta.color }}
                        className="theme-card break-inside-avoid overflow-hidden border-l-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <div
                          style={{ backgroundColor: meta.bg }}
                          className="flex items-start gap-2.5 px-4 py-2.5"
                        >
                          <span
                            style={{ backgroundColor: meta.color }}
                            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                          >
                            <Icon size={15} strokeWidth={1.75} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-lg font-medium leading-snug">
                              {activity.start_time && (
                                <span className="mr-2 text-base font-medium" style={{ color: meta.color }}>
                                  {activity.start_time.slice(0, 5)}
                                </span>
                              )}
                              {activity.title}
                            </p>
                            <span
                              style={{ color: meta.color, borderColor: meta.color }}
                              className="mt-1 inline-block rounded-full border px-1.5 py-0.5 text-xs font-medium sm:hidden"
                            >
                              {activityLabel(lang, activity.activity_type, meta.label)}
                            </span>
                          </div>
                          <span
                            style={{ color: meta.color, borderColor: meta.color }}
                            className="mt-1 hidden shrink-0 rounded-full border px-1.5 py-0.5 text-xs font-medium sm:inline-block"
                          >
                            {activityLabel(lang, activity.activity_type, meta.label)}
                          </span>
                        </div>
                        {hasBody && (
                          <div className="px-4 py-3">
                            {activity.location && <p className="theme-muted text-sm">{activity.location}</p>}
                            {activity.description && (
                              <div
                                className={richTextClassName}
                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(toSafeHtml(activity.description)) }}
                              />
                            )}
                            {detailEntries.length > 0 && (
                              <dl className="theme-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                {detailEntries.map(([key, value]) => (
                                  <div key={key} className="flex gap-1">
                                    <dt className="font-medium">{detailLabel(lang, activity.activity_type, key, detailFieldLabel(activity.activity_type, key))}:</dt>
                                    <dd className="min-w-0 break-words"><ChatText text={labelIn(value, lang)} t={t} linkClassName="font-medium underline underline-offset-2" /></dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                            {spots && (
                              <PlaceButtons
                                {...spots}
                                t={t}
                                className="mt-3"
                                shownText={[activity.title, activity.location, ...detailEntries.map(([, value]) => value)].join("\n")}
                              />
                            )}
                            {activity.activity_photos && activity.activity_photos.length > 0 && (
                              <PhotoGallery photos={activity.activity_photos} />
                            )}
                          </div>
                        )}
                        {activityAction && <div className="px-4 pb-3 pt-1">{activityAction(activity.id)}</div>}
                      </li>
                    );
                  })}
                  {day.activities.length === 0 && <li className="theme-muted text-sm">{t("trip.noActivities")}</li>}
                </ol>
                )}
              </section>
            );
          })}
        </div>

        {price && (
          <section className="theme-card mt-10 p-5">
            <h2 className="theme-muted mb-2 text-sm font-semibold uppercase tracking-wide">{t("trip.price")}</h2>
            {price.breakdown ? (
              <div className="theme-muted flex flex-col gap-1 text-sm">
                <div className="flex justify-between">
                  <span>{t("trip.priceNet")}</span>
                  <span>{formatEuro(price.breakdown.net, locale)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t("trip.priceService")}</span>
                  <span>{formatEuro(price.breakdown.commission, locale)}</span>
                </div>
                <div className="theme-border theme-accent mt-1 flex justify-between border-t pt-1 text-base font-semibold">
                  <span>{t("trip.total")}</span>
                  <span>{formatEuro(price.total, locale)}</span>
                </div>
              </div>
            ) : (
              <div className="theme-accent text-2xl font-bold">{formatEuro(price.total, locale)}</div>
            )}
          </section>
        )}

        {trip.show_rate_block && (trip.rate_includes || trip.rate_excludes || agencyTerms) && (
          <section className="theme-card mt-10 p-5">
            <h2 className="theme-heading-font mb-3 text-lg font-semibold">{t("trip.rateTitle")}</h2>
            {(trip.rate_includes || trip.rate_excludes) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {trip.rate_includes && (
                  <div>
                    <h3 className="theme-muted mb-1 text-xs font-semibold uppercase tracking-wide">
                      {t("trip.rateIncludes")}
                    </h3>
                    <ul className="list-inside list-disc text-sm">
                      {trip.rate_includes.split("\n").filter(Boolean).map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {trip.rate_excludes && (
                  <div>
                    <h3 className="theme-muted mb-1 text-xs font-semibold uppercase tracking-wide">
                      {t("trip.rateExcludes")}
                    </h3>
                    <ul className="list-inside list-disc text-sm">
                      {trip.rate_excludes.split("\n").filter(Boolean).map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {agencyTerms && (
              <div className="theme-border mt-4 border-t pt-4">
                <h3 className="theme-muted mb-1 text-xs font-semibold uppercase tracking-wide">
                  {t("trip.terms")}
                </h3>
                <p className="theme-muted whitespace-pre-line text-sm">{agencyTerms}</p>
              </div>
            )}
          </section>
        )}

        {payments && payments.length > 0 && (
          <section className="theme-card mt-10 p-5">
            <h2 className="theme-heading-font mb-3 text-lg font-semibold">{t("trip.payments")}</h2>
            <ul className="flex flex-col gap-2">
              {payments.map((payment) => (
                <li
                  key={payment.id}
                  className="theme-border flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium">{payment.notes || t("trip.paymentDefault")}</p>
                    {payment.due_date && <p className="theme-muted text-xs">{t("trip.dueDate", { date: formatDate(payment.due_date, locale) })}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{formatEuro(payment.amount, locale)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        payment.paid_date ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {payment.paid_date ? t("trip.paid") : t("trip.toPay")}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
