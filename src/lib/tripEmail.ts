import { defineTexts, makeT } from "@/lib/i18n/texts";
import { localeFor, type Lang } from "@/lib/i18n";

// Testo della mail con cui l'agenzia invia il viaggio al cliente, nella lingua che il cliente usa sul sito.
const TEXTS = defineTexts({
  subject: { it: "Il tuo viaggio \"{title}\" è pronto", en: "Your trip “{title}” is ready" },
  hello: { it: "Ciao {name},", en: "Hello {name}," },
  helloAnyone: { it: "Ciao,", en: "Hello," },
  prepared: { it: "{agency} ha preparato il tuo viaggio", en: "{agency} has prepared your trip" },
  see: { it: "Guarda l'itinerario qui", en: "See your itinerary here" },
  account: {
    it: "Se hai un account nell'area clienti, lo trovi anche lì, con la chat per scrivere all'agenzia",
    en: "If you have an account in the client area, you’ll find it there too, along with the chat to write to the agency",
  },
  bye: { it: "A presto,", en: "See you soon," },
  intro: { it: "abbiamo preparato il tuo viaggio. Eccolo:", en: "We’ve prepared your trip. Here it is:" },
  open: { it: "Apri il tuo viaggio", en: "Open your trip" },
  accountHtml: {
    it: "Se hai un account nell'{link}, trovi il viaggio anche lì, insieme alla chat per scrivere all'agenzia.",
    en: "If you have an account in the {link}, you’ll find the trip there too, along with the chat to write to the agency.",
  },
  area: { it: "area clienti", en: "client area" },
  sentWith: { it: "Inviato con Grand Route per conto di {agency}.", en: "Sent with Grand Route on behalf of {agency}." },
});

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const fmt = (value: string | null, lang: Lang) => (value ? new Date(`${value}T00:00:00`).toLocaleDateString(localeFor(lang), { day: "numeric", month: "long", year: "numeric" }) : null);

export function buildTripEmail(params: {
  clientName: string;
  agencyName: string;
  title: string;
  destination: string | null;
  startDate: string | null;
  endDate: string | null;
  link: string;
  clientAreaLink: string;
  lang?: Lang;
}) {
  const lang = params.lang ?? "it";
  const t = makeT(TEXTS, lang);
  const first = params.clientName.trim().split(/\s+/)[0] || "";
  const dates = params.startDate && params.endDate ? `${fmt(params.startDate, lang)} – ${fmt(params.endDate, lang)}` : fmt(params.startDate, lang);
  const subject = t("subject", { title: params.title });

  const text = [
    first ? t("hello", { name: first }) : t("helloAnyone"),
    "",
    `${t("prepared", { agency: params.agencyName })}: ${params.title}${params.destination ? ` (${params.destination})` : ""}${dates ? `, ${dates}` : ""}.`,
    "",
    `${t("see")}: ${params.link}`,
    "",
    `${t("account")}: ${params.clientAreaLink}`,
    "",
    t("bye"),
    params.agencyName,
  ].join("\n");

  const html = `<!doctype html><html lang="${lang}"><body style="margin:0;background:#f6efe0;font-family:Arial,Helvetica,sans-serif;color:#1d2b40">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe0;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#233c5e;padding:22px 26px;color:#faf3e6;font-size:15px;letter-spacing:.3px">${esc(params.agencyName)}</td></tr>
<tr><td style="padding:28px 26px 8px">
<p style="margin:0 0 14px;font-size:16px">${first ? t("hello", { name: esc(first) }) : t("helloAnyone")}</p>
<p style="margin:0 0 18px;font-size:16px;line-height:1.5">${t("intro")}</p>
<p style="margin:0;font-size:22px;line-height:1.25;font-weight:bold;color:#233c5e">${esc(params.title)}</p>
${params.destination ? `<p style="margin:6px 0 0;font-size:15px;color:#5c594b">${esc(params.destination)}</p>` : ""}
${dates ? `<p style="margin:4px 0 0;font-size:15px;color:#5c594b">${esc(dates)}</p>` : ""}
</td></tr>
<tr><td style="padding:22px 26px 6px"><a href="${esc(params.link)}" style="display:inline-block;background:#233c5e;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 26px;border-radius:10px">${t("open")}</a></td></tr>
<tr><td style="padding:14px 26px 28px;font-size:14px;line-height:1.5;color:#5c594b">
${t("accountHtml", { link: `<a href="${esc(params.clientAreaLink)}" style="color:#233c5e">${t("area")}</a>` })}<br><br>${t("bye")}<br>${esc(params.agencyName)}
</td></tr></table>
<p style="margin:14px 0 0;font-size:12px;color:#8a8672">${t("sentWith", { agency: esc(params.agencyName) })}</p>
</td></tr></table></body></html>`;

  return { subject, html, text };
}
