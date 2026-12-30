// «Invia una mail a esempio@esempio.it chiedendo quando verranno inviati i cataloghi»: dalla frase a destinatario, oggetto e
// testo, con regole fisse e senza AI. Il risultato si vede e si corregge prima di inviarlo. Prove: scripts/check-mail.ts

export type MailAsk = {
  lang: "it" | "en";
  /** gli indirizzi scritti nella frase */
  to: string[];
  /** oppure il nome di un cliente o di un fornitore, da cercare in rubrica */
  who: string | null;
  subject: string;
  /** il messaggio, senza saluti; vuoto se la frase non lo dice */
  body: string;
};

const ADDRESS = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
export const isAddress = (raw: string) => raw.length <= 254 && ADDRESS.test(raw);
/** Uno o più indirizzi separati da virgola o punto e virgola; null se anche uno solo è sbagliato. */
export function addresses(raw: string): string[] | null {
  const list = raw.split(/[,;]/).map((a) => a.trim()).filter(Boolean);
  return list.length > 0 && list.length <= 10 && list.every(isAddress) ? list : null;
}

const START = /^(?:(?:ehi|ciao|hey|hi)\s+)?(?:zefiro[\s,:]+)?(?:(?:per favore|per piacere|please|puoi|potresti|mi puoi|vorrei|devo|can you|could you)[\s,]+)*/i;
const MAIL_IT = /^(?:invia|inviare|inviami|manda|mandami|mandare|scrivi|scrivimi|scrivere|spedisci|spedire|prepara|preparare|fai)\s+(?:subito\s+)?(?:(?:un['’\s]\s*|una\s+|la\s+|l['’]\s*)?(?:nuova\s+)?(?:e-?mail|mail|posta elettronica|messaggio\s+(?:di\s+posta|email|e-mail|mail))\s+)(?:per\s+(?=["“«]?[^\s@]+@)|all['’]\s*|(?:allo|alla|alle|agli|al|ai|ad|a)\s+)(?=\S)|^(?:e-?mail|mail)\s+(?:a|ad|per)\s+(?=["“«]?[^\s@]+@)/i;
const MAIL_EN = /^(?:send|write|prepare|draft)\s+(?:(?:an?\s+|the\s+)?(?:new\s+)?(?:e-?mail|mail)\s+)to\s+(?=\S)|^e-?mail\s+(?=\S+@)/i;
// «scrivi a mario@example.com che…»: senza la parola mail vale solo con un indirizzo
const DIRECT_IT = /^(?:invia|manda|scrivi|scrivere|rispondi|rispondere)\s+(?:a|ad)\s+(?=["“«]?[^\s@]+@)/i;
const DIRECT_EN = /^(?:write|send)\s+(?:to\s+)?(?=["“«]?[^\s@]+@)/i;

// Dove finisce il nome e comincia il messaggio
const TURN_IT = /\s*(?:[,:;]\s*|\s)(?=(?:e\s+)?(?:chied\w+|domand\w+|per\s|dicend\w+|digli|dille|di['’]\s|con\s+(?:scritto|testo|il testo|oggetto|l['’]oggetto)|oggetto\b|inform\w+|avvis\w+|avvert\w+|comunic\w+|ringrazi\w+|ricord(?:ando|a)\w*|conferm(?:ando|a)\w*|scusand\w+|che\s))|\s*[:;]\s*/i;
const TURN_EN = /\s*(?:[,:;]\s*|\s)(?=(?:and\s+)?(?:ask\w*|say\w*|tell\w*|inform\w*|thank\w*|remind\w*|confirm\w*|about\s|to\s+\w+|with\s+(?:the\s+)?subject|subject\b|that\s))|\s*[:;]\s*/i;

const clean = (s: string) => s.trim().replace(/^["“«]+|["”»]+$/g, "").replace(/[\s.!?;,]+$/, "").trim();
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cut = (s: string, max = 60) => (s.length <= max ? s : s.slice(0, max + 1).replace(/\s+\S*$/, ""));
/** Un testo da lasciare com'è scritto. */
const literal = (s: string) => {
  const text = s.trim().replace(/^["“«]+|["”»]+$/g, "").trim();
  return !text ? "" : /[.!?…]$/.test(text) ? capital(text) : `${capital(text)}.`;
};

type Said = { body: string; subject: string };
const said = (body: string, subject: string): Said => ({ body: `${body}.`, subject: capital(cut(subject)) });

/** L'argomento di una domanda: «quando verranno inviati i cataloghi invernali» → «cataloghi invernali». */
function topic(text: string, lang: "it" | "en"): string {
  const found =
    lang === "it"
      ? text.match(/(?:^|\s)(?:(?:il|lo|la|i|gli|le|un|uno|una|del|dello|della|dei|degli|delle|al|alla|ai|alle|nel|nella|sul|sulla|sui|sulle)\s+|(?:un|l|dell|all|nell|sull)['’]\s*)(.+)$/i)
      : text.match(/(?:^|\s)(?:the|an?|your|our|my|their)\s+(.+)$/i);
  if (!found) return "";
  const words = found[1].split(/\s+/);
  const stop = lang === "it" ? /^(?:e|ed|o|per|che|se|quando|è|sono|sarà|saranno|verrà|verranno|ha|hanno|può|possono|entro|appena)$/i : /^(?:and|or|will|is|are|be|that|if|when|has|have|can|could|by|was|were|to)$/i;
  const end = words.findIndex((w) => stop.test(w.replace(/[,;:.?!]+$/, "")) || false);
  return clean((end > 0 ? words.slice(0, end) : words).slice(0, 7).join(" ").split(/[,;:?]/)[0]);
}

const QUESTION_IT = /^(?:se|quando|come|dove|quant[oiae]|qual[ei]?|chi|cosa|che\s+(?:cosa|giorno|ora|data|tipo|prezzo|orari|documenti)|perch[eé]|(?:da|per|entro|a|in|con|di)\s+(?:quando|quanto|quant[ie]|qual[ei]|che|chi|cosa))\b/i;
function askIt(raw: string): Said {
  const x = clean(raw).replace(/^(?:gentilmente|cortesemente|per favore)\s+/i, "");
  const about = topic(x, "it") || "Richiesta di informazioni";
  if (QUESTION_IT.test(x)) return said(`vorrei sapere ${x}`, about);
  if (/^(?:di|che)\s/i.test(x)) return said(`chiedo cortesemente ${x}`, about);
  if (/^(?:informazioni|info|notizie|dettagli|chiarimenti|conferma|aggiornamenti|un riscontro)\b/i.test(x)) return said(`vorrei ricevere ${x}`, x);
  return said(`vorrei chiedere ${x}`, topic(x, "it") || x);
}
function tellIt(raw: string): Said {
  const x = clean(raw);
  if (/^di\s/i.test(x)) return askIt(x);
  const that = x.match(/^che\s+(.+)$/i);
  return that ? said(`comunico che ${that[1]}`, that[1]) : { body: literal(raw), subject: capital(cut(x)) };
}
function messageIt(raw: string): Said {
  const x = raw.trim().replace(/^(?:e|ed)\s+/i, "");
  const m = (re: RegExp) => x.match(re)?.[1];
  let r: string | undefined;
  if ((r = m(/^(?:per\s+)?(?:chiedendo|chieder|chiedi|domandando|domandar|domanda)(?:e|gli|le|loro|\s+loro)?\s+(.+)$/i))) return askIt(r);
  if ((r = m(/^per\s+saper(?:e|ne)\s+(.+)$/i))) return askIt(QUESTION_IT.test(r) ? r : `informazioni su ${r}`);
  if ((r = m(/^(?:per\s+)?(?:dicendo|dir|di|informando|informar|informa|avvisando|avvisar|avvisa|avvertendo|avvertir|avverti|comunicando|comunicar|comunica)(?:['’]|e|gli|le|li|lo|la|loro|\s+loro)?\s+(.+)$/i))) return tellIt(r);
  if ((r = m(/^(?:per\s+)?ringrazia(?:ndo|r)?(?:e|li|le|la|lo)?\s+(?:per\s+)?(.+)$/i))) return said(`grazie per ${clean(r)}`, "Grazie");
  if (/^(?:per\s+)?ringrazia/i.test(x)) return said("grazie di tutto", "Grazie");
  if ((r = m(/^(?:per\s+)?conferma(?:ndo|r)?(?:e|gli|le|loro)?\s+(.+)$/i))) return said(`confermo ${clean(r)}`, topic(r, "it") ? `Conferma: ${topic(r, "it")}` : "Conferma");
  if ((r = m(/^(?:per\s+)?ricorda(?:ndo|r)?(?:e|gli|le|loro)?\s+(.+)$/i))) return said(`ricordo cortesemente ${clean(r)}`, topic(r, "it") ? `Promemoria: ${topic(r, "it")}` : "Promemoria");
  if ((r = m(/^scusando(?:mi|ci|si)\s+(.+)$/i))) return said(`mi scuso ${clean(r)}`, topic(r, "it") || "Scuse");
  if ((r = m(/^per\s+(\S+(?:are|ere|ire|rre|arci|erci|irci|armi|ermi|irmi)\s.+)$/i))) return said(`vorrei ${clean(r)}`, topic(r, "it") || clean(r));
  if ((r = m(/^per\s+(.+)$/i))) return said(`scrivo per ${clean(r)}`, topic(r, "it") || clean(r));
  if (/^che\s/i.test(x)) return tellIt(x);
  r = x.replace(/^con\s+(?:scritto|(?:il\s+)?testo)[\s:]*/i, "");
  return { body: literal(r), subject: capital(cut(clean(r))) };
}

function messageEn(raw: string): Said {
  const x = raw.trim().replace(/^and\s+/i, "");
  const m = (re: RegExp) => x.match(re)?.[1];
  const them = "(?:\\s+(?:them|him|her))?";
  let r: string | undefined;
  if ((r = m(new RegExp(`^(?:to\\s+)?ask(?:ing)?${them}\\s+(.+)$`, "i")))) {
    const c = clean(r);
    if (/^to\s/i.test(c)) return { body: `Could you please ${c.slice(3)}?`, subject: capital(topic(c, "en") || "Request") };
    if (/^(?:for|about)\s/i.test(c)) return said(`I would like to ask ${c}`, topic(c, "en") || c.replace(/^\w+\s+/, ""));
    return said(`I would like to know ${c}`, topic(c, "en") || "Information request");
  }
  r = m(new RegExp(`^(?:to\\s+)?(?:say(?:ing)?|tell(?:ing)?|inform(?:ing)?|let(?:ting)?)${them}(?:\\s+know)?\\s+(.+)$`, "i")) ?? m(/^(that\s.+)$/i);
  if (r) {
    const that = clean(r).match(/^that\s+(.+)$/i);
    return that ? said(`I would like to let you know that ${that[1]}`, that[1]) : { body: literal(r), subject: capital(cut(clean(r))) };
  }
  if ((r = m(new RegExp(`^(?:to\\s+)?thank(?:ing)?${them}\\s+for\\s+(.+)$`, "i")))) return said(`Thank you for ${clean(r)}`, "Thank you");
  if ((r = m(/^(?:to\s+)?confirm(?:ing)?\s+(.+)$/i))) return said(`I confirm ${clean(r)}`, topic(r, "en") ? `Confirmation: ${topic(r, "en")}` : "Confirmation");
  if ((r = m(new RegExp(`^(?:to\\s+)?remind(?:ing)?${them}\\s+(.+)$`, "i")))) return said(`This is a reminder ${clean(r)}`, topic(r, "en") ? `Reminder: ${topic(r, "en")}` : "Reminder");
  if ((r = m(/^about\s+(.+)$/i))) return said(`I am writing about ${clean(r)}`, topic(r, "en") || clean(r));
  if ((r = m(/^to\s+(.+)$/i))) return said(`I would like to ${clean(r)}`, topic(r, "en") || clean(r));
  return { body: literal(x), subject: capital(cut(clean(x))) };
}

export function parseMail(text: string): MailAsk | null {
  const raw = text.replace(/\s+/g, " ").trim().slice(0, 4000).replace(START, "");
  const lang = MAIL_IT.test(raw) || DIRECT_IT.test(raw) ? "it" : MAIL_EN.test(raw) || DIRECT_EN.test(raw) ? "en" : null;
  if (!lang) return null;
  let rest = raw.replace(lang === "it" ? (MAIL_IT.test(raw) ? MAIL_IT : DIRECT_IT) : MAIL_EN.test(raw) ? MAIL_EN : DIRECT_EN, "");

  const to: string[] = [];
  for (let found; (found = rest.match(/^(?:(?:,|e|ed|and|a|ad)\s+)*["“«']?([^\s"“”«»,;:]+@[^\s"“”«»,;:]+)["”»']?\s*/i)); rest = rest.slice(found[0].length)) {
    const a = found[1].replace(/[.'’]+$/, "");
    if (!isAddress(a) || to.length >= 10) break;
    if (!to.includes(a)) to.push(a);
  }
  let who: string | null = null;
  if (!to.length) {
    const turn = (lang === "it" ? TURN_IT : TURN_EN).exec(rest);
    who = clean(turn ? rest.slice(0, turn.index) : rest) || null;
    if (!who) return null;
    rest = turn ? rest.slice(turn.index + turn[0].length) : "";
  }
  rest = rest.replace(/^[\s,:;]+/, "");

  // «con oggetto "Listino 2027"»: fra virgolette, oppure fino ai due punti o alla virgola
  let subject = "";
  const own = rest.match(lang === "it" ? /(?:^|\s)(?:con\s+)?(?:l['’])?oggetto\s*:?\s*(?:["“«]([^"”»]+)["”»]|([^,:;]+?))(?=\s*(?:[,:;]|$)|["”»]|\s+(?:e\s+)?(?:chiedendo|dicendo|testo|con\s)|\s*$)/i : /(?:^|\s)(?:with\s+)?(?:the\s+)?subject\s*:?\s*(?:["“«]([^"”»]+)["”»]|([^,:;]+?))(?=\s*(?:[,:;]|$)|["”»]|\s+(?:and\s+)?(?:asking|saying|telling)|\s*$)/i);
  if (own) {
    subject = clean(own[1] ?? own[2] ?? "");
    rest = `${rest.slice(0, own.index)} ${rest.slice(own.index! + own[0].length)}`.replace(/^[\s"”»,:;]+/, "").replace(/^(?:(?:e\s+)?(?:il\s+)?testo|(?:and\s+)?(?:the\s+)?text)\s*:?\s*/i, "").trim();
  }
  if (!rest) return { lang, to, who, subject, body: "" };
  const message = lang === "it" ? messageIt(rest) : messageEn(rest);
  return { lang, to, who, subject: subject || message.subject, body: message.body };
}

/** Il testo intero, con saluto e firma. */
/** «style»: il saluto e la chiusura imparati da chi scrive (zefiroLearn.ts); «…» è il posto del nome. */
export function mailText(ask: Pick<MailAsk, "lang" | "body">, from: { client?: string; signature: string[]; style?: { hello?: string; bye?: string } }): string {
  const it = ask.lang === "it";
  const learned = from.style?.hello;
  // un saluto con il nome («Gentile …») serve solo se il nome si sa
  const hello = learned && (from.client || !learned.includes("…")) ? learned.replace("…", from.client ?? "") : `${it ? "Buongiorno" : "Hello"}${from.client ? ` ${from.client}` : ""}`;
  return [`${hello},`, ask.body, "", from.style?.bye || (it ? "Un cordiale saluto" : "Kind regards"), ...new Set(from.signature.map((s) => s.trim()).filter(Boolean))].join("\n");
}

export const mailtoHref = (to: string[], subject: string, text: string) =>
  `mailto:${to.map((a) => encodeURIComponent(a).replace(/%40/g, "@")).join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
