import { defineTexts, makeT } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";

// Testi delle notifiche automatiche, nella lingua di chi le riceve. Titoli dei viaggi, luoghi e offerte restano come li ha scritti l'agenzia.
const TEXTS = defineTexts({
  agencyDeparture: { it: "Partenza in arrivo", en: "Departure coming up" },
  agencyDepartureBody: { it: "Il viaggio \"{title}\" parte tra 3 giorni.", en: "The trip “{title}” leaves in 3 days." },
  partenza: { it: "Domani si parte! ✈️", en: "You leave tomorrow! ✈️" },
  partenzaBody: {
    it: "Il viaggio «{title}» inizia domani: nella tua area trovi programma, voli e documenti.",
    en: "Your trip “{title}” starts tomorrow: your programme, flights and documents are in your area.",
  },
  benvenuto: { it: "Buon viaggio!", en: "Have a great trip!" },
  benvenutoBody: {
    it: "Oggi inizia «{title}». Per qualsiasi cosa scrivici dalla tua area: siamo qui.",
    en: "“{title}” starts today. If you need anything, write to us from your area: we’re here.",
  },
  rientro: { it: "Bentornato!", en: "Welcome back!" },
  rientroBody: {
    it: "Speriamo che «{title}» sia stato indimenticabile. Ci racconti com'è andata?",
    en: "We hope “{title}” was unforgettable. Will you tell us how it went?",
  },
  compleanno: { it: "Buon compleanno! 🎂", en: "Happy birthday! 🎂" },
  compleannoBody: { it: "Tanti auguri da tutti noi: ti aspettiamo per il prossimo viaggio.", en: "Best wishes from all of us: we look forward to your next trip." },
  anniversario: { it: "Ti ricordi questo viaggio?", en: "Remember this trip?" },
  anniversarioBody: {
    it: "Oggi è l'anniversario del rientro da «{title}». Rivivi i ricordi nel tuo mappamondo.",
    en: "It’s the anniversary of your return from “{title}”. Relive the memories on your globe.",
  },
  dealsAt: { it: "Oggi a {place}", en: "Today in {place}" },
  deals: { it: "Un vantaggio per te oggi", en: "A benefit for you today" },
  dealOne: { it: "Ricorda la convenzione della tua agenzia: {deal}.", en: "Don’t forget your agency’s partner deal: {deal}." },
  dealMany: {
    it: "Hai {n} convenzioni della tua agenzia in questo viaggio, tra cui: {deal}.",
    en: "You have {n} partner deals from your agency on this trip, including: {deal}.",
  },
  diary: { it: "Com'è andata oggi?", en: "How was your day?" },
  diaryAt: { it: "Una giornata a {place}: ", en: "A day in {place}: " },
  diaryBody: {
    it: "scrivi due righe e aggiungi qualche foto al tuo diario di viaggio, prima di dimenticarle.",
    en: "write a few lines and add some photos to your travel diary while it’s all still fresh.",
  },
  newDeal: { it: "Nuova convenzione per i tuoi viaggi", en: "A new partner deal for your trips" },
  newOffer: { it: "Un'offerta riservata a te", en: "An offer just for you" },
});

type Msg = { title: string; body: string };
const signed = (body: string, agency: string | null) => (agency ? `${body} — ${agency}` : body);

export function agencyDeparturePush(lang: Lang, title: string): Msg {
  const t = makeT(TEXTS, lang);
  return { title: t("agencyDeparture"), body: t("agencyDepartureBody", { title }) };
}

/** Vigilia della partenza, primo giorno e rientro. */
export function tripMomentPush(lang: Lang, kind: string, title: string, agency: string | null): Msg {
  const t = makeT(TEXTS, lang);
  const k = kind === "partenza" || kind === "benvenuto" ? kind : "rientro";
  return { title: t(k), body: signed(t(`${k}Body`, { title }), agency) };
}

export function birthdayPush(lang: Lang, agency: string | null): Msg {
  const t = makeT(TEXTS, lang);
  return { title: t("compleanno"), body: signed(t("compleannoBody"), agency) };
}

export function anniversaryPush(lang: Lang, title: string, agency: string | null): Msg {
  const t = makeT(TEXTS, lang);
  return { title: t("anniversario"), body: signed(t("anniversarioBody", { title }), agency) };
}

export function dealsPush(lang: Lang, place: string | null, deals: string[]): Msg {
  const t = makeT(TEXTS, lang);
  return { title: place ? t("dealsAt", { place }) : t("deals"), body: deals.length === 1 ? t("dealOne", { deal: deals[0] }) : t("dealMany", { n: deals.length, deal: deals[0] }) };
}

export function diaryPush(lang: Lang, place: string | null): Msg {
  const t = makeT(TEXTS, lang);
  const body = `${place ? t("diaryAt", { place }) : ""}${t("diaryBody")}`;
  return { title: t("diary"), body: lang === "en" ? body[0].toUpperCase() + body.slice(1) : body };
}

export function newOfferPush(lang: Lang, kind: "convenzione" | "offerta", offer: string): Msg {
  return { title: makeT(TEXTS, lang)(kind === "convenzione" ? "newDeal" : "newOffer"), body: offer };
}
