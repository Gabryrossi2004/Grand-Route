// Email di riconferma del fornitore all'agenzia (o tour operator): UNA sola email in blocco con tutti i servizi dei
// prossimi giorni, già scritta e modificabile. Qui c'è solo la parte di testo (usata sia dal sito sia dall'invio automatico).

export type ReminderService = {
  id: string;
  date: string;
  time: string | null;
  title: string;
  place: string | null;
  pax: number | null;
  lead_name: string | null;
  reference: string | null;
  quantity: number;
  unit: string;
  amount: number;
  currency: string;
};

export type ReminderTemplate = { subject?: string | null; intro?: string | null; outro?: string | null };
export type ReminderContext = { seller: string; buyer: string; today: string; lang?: "it" | "en" };

// Testi standard (il fornitore può personalizzarli). Segnaposto: {agenzia} {fornitore} {quando} {giorni}
export const DEFAULT_SUBJECT = "Riconferma servizi {giorni} – {fornitore}";
export const DEFAULT_INTRO = "Buonasera {agenzia},\nqui {fornitore}: questi sono i servizi che abbiamo in programma {quando}. Ci confermi che è tutto ancora valido?";
export const DEFAULT_OUTRO = "Per riconfermare basta rispondere a questa email (arriva direttamente a {fornitore}) oppure scrivere su Grand Route. Se qualcosa è cambiato, dicci subito.\n\nGrazie,\n{fornitore}";
export const PLACEHOLDERS = ["{agenzia}", "{fornitore}", "{quando}", "{giorni}"] as const;

// Gli stessi testi per chi usa il gestionale in inglese (segnaposto inglesi; valgono anche quelli italiani)
export const DEFAULT_SUBJECT_EN = "Service reconfirmation {days} – {supplier}";
export const DEFAULT_INTRO_EN = "Good evening {agency},\nthis is {supplier}: these are the services we have scheduled {when}. Could you confirm everything is still on?";
export const DEFAULT_OUTRO_EN = "To reconfirm, just reply to this email (it goes straight to {supplier}) or write on Grand Route. If anything has changed, please let us know straight away.\n\nThank you,\n{supplier}";
export const PLACEHOLDERS_EN = ["{agency}", "{supplier}", "{when}", "{days}"] as const;
export const reminderDefaults = (lang: "it" | "en" = "it") =>
  lang === "en"
    ? { subject: DEFAULT_SUBJECT_EN, intro: DEFAULT_INTRO_EN, outro: DEFAULT_OUTRO_EN, placeholders: PLACEHOLDERS_EN }
    : { subject: DEFAULT_SUBJECT, intro: DEFAULT_INTRO, outro: DEFAULT_OUTRO, placeholders: PLACEHOLDERS };

const addDay = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
type L = "it" | "en";
const loc = (lang: L) => (lang === "en" ? "en-GB" : "it-IT");
const dayName = (iso: string, lang: L = "it") => new Date(`${iso}T12:00:00Z`).toLocaleDateString(loc(lang), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dayShort = (iso: string, lang: L = "it") => new Date(`${iso}T12:00:00Z`).toLocaleDateString(loc(lang), { weekday: "long", day: "numeric", timeZone: "UTC" });
const money = (n: number, c: string, lang: L = "it") => {
  try {
    return new Intl.NumberFormat(loc(lang), { style: "currency", currency: c }).format(n);
  } catch {
    return `${n.toFixed(2)} ${c}`;
  }
};
const join = (parts: string[], lang: L = "it") => (parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} ${lang === "en" ? "and" : "e"} ${parts[parts.length - 1]}`);

export function fillTemplate(text: string, ctx: ReminderContext, services: Pick<ReminderService, "date">[]): string {
  const lang = ctx.lang ?? "it";
  const days = [...new Set(services.map((s) => s.date))].sort();
  const tomorrow = addDay(ctx.today, 1);
  const show = (d: string) => dayName(d, lang);
  const short = (d: string) => dayShort(d, lang);
  const quando =
    lang === "en"
      ? days.length === 1 ? (days[0] === tomorrow ? `for tomorrow, ${show(days[0])}` : `for ${show(days[0])}`) : `for ${join(days.map(short), lang)}`
      : days.length === 1 ? (days[0] === tomorrow ? `di domani, ${show(days[0])}` : `di ${show(days[0])}`) : `di ${join(days.map(short), lang)}`;
  const giorni =
    lang === "en"
      ? days.length === 1 && days[0] === tomorrow ? "for tomorrow" : days.length === 1 ? `for ${short(days[0])}` : "for the coming days"
      : days.length === 1 && days[0] === tomorrow ? "di domani" : days.length === 1 ? `del ${short(days[0])}` : "dei prossimi giorni";
  return text
    .replaceAll("{agenzia}", ctx.buyer).replaceAll("{agency}", ctx.buyer)
    .replaceAll("{fornitore}", ctx.seller).replaceAll("{supplier}", ctx.seller)
    .replaceAll("{quando}", quando).replaceAll("{when}", quando)
    .replaceAll("{giorni}", giorni).replaceAll("{days}", giorni);
}

// Elenco dei servizi, giorno per giorno e in ordine di orario
export function servicesBlock(services: ReminderService[], lang: L = "it"): string {
  const en = lang === "en";
  const days = [...new Set(services.map((s) => s.date))].sort();
  return days
    .map((d) => {
      const lines = services
        .filter((s) => s.date === d)
        .map((s) => {
          const head = [s.time ? (en ? `at ${s.time}` : `ore ${s.time}`) : en ? "time to be confirmed" : "orario da definire", s.title].join(" – ");
          const people = s.pax ? (en ? `${s.pax} ${s.pax === 1 ? "person" : "people"}` : `${s.pax} ${s.pax === 1 ? "persona" : "persone"}`) : null;
          const ref = s.lead_name || s.reference;
          const extra = [s.place, people, ref ? `${en ? "ref." : "rif."} ${ref}` : null].filter(Boolean).join(" · ");
          return `• ${head}${extra ? `\n  ${extra}` : ""}\n  ${money(s.amount, s.currency, lang)} + ${en ? "VAT" : "IVA"}`;
        })
        .join("\n");
      return `${dayName(d, lang).toUpperCase()}\n${lines}`;
    })
    .join("\n\n");
}

// Oggetto e testo completo (apertura + elenco + chiusura): è la bozza che il fornitore può modificare
export function buildReminder(ctx: ReminderContext, services: ReminderService[], tpl: ReminderTemplate = {}) {
  const f = (t: string) => fillTemplate(t, ctx, services);
  const def = reminderDefaults(ctx.lang);
  const subject = f(tpl.subject?.trim() || def.subject);
  const intro = f(tpl.intro?.trim() || def.intro);
  const outro = f(tpl.outro?.trim() || def.outro);
  const block = servicesBlock(services, ctx.lang);
  return { subject, intro, block, outro, body: `${intro}\n\n${block}\n\n${outro}` };
}

const esc = (t: string) => t.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] as string);

// Il testo (anche se modificato a mano) in una email semplice e leggibile
export function bodyToHtml(body: string, link?: { url: string; label: string }): string {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const button = link ? `<p style="margin:18px 0 0"><a href="${link.url}" style="display:inline-block;background:#233c5e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${esc(link.label)}</a></p>` : "";
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2937">${paragraphs}${button}</div>`;
}
