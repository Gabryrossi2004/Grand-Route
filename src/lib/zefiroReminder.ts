// «Ricordami di chiamare Rossi domani alle 15»: capito senza AI, in italiano e in inglese. L'ora è quella del computer.

export type Reminder = { id: string; at: number; text: string };
export type ReminderAsk = { ok: true; at: Date; text: string } | { ok: false; missing: "when" | "what" | "past" };

const START = /^\s*(?:zefiro[,\s]+)?(?:per favore[,\s]+|please[,\s]+)?(?:(?:fammi|mi fai|puoi) ricordare|ricordamelo|ricordami|(?:mettimi|metti|crea|creami|aggiungi|segnami|segna|imposta|impostami|fammi)\s+(?:un\s+)?promemoria|promemoria|avvisami|(?:set|create|add)\s+(?:me\s+)?(?:a\s+)?reminder|remind me|reminder)\b(?:\s+(?:per|di|for|to)(?=\s+(?:domani|dopodomani|oggi|luned|marted|mercoled|gioved|venerd|sabato|domenica|tomorrow|today)))?[\s:,]*/i;
const DAYS: [RegExp, number][] = [
  [/domenica|sunday/, 0], [/luned[iì]|monday/, 1], [/marted[iì]|tuesday/, 2], [/mercoled[iì]|wednesday/, 3],
  [/gioved[iì]|thursday/, 4], [/venerd[iì]|friday/, 5], [/sabato|saturday/, 6],
];
const MONTHS = [/^(gen|jan)/, /^feb/, /^mar/, /^apr/, /^(mag|may)/, /^(giu|jun)/, /^(lug|jul)/, /^(ago|aug)/, /^sep|^set/, /^(ott|oct)/, /^nov/, /^(dic|dec)/];
const MONTH_WORD = "gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|january|february|march|april|may|june|july|august|september|october|november|december";
const WORD_N: Record<string, number> = { un: 1, "un'": 1, una: 1, uno: 1, a: 1, an: 1, one: 1, due: 2, two: 2, tre: 3, three: 3, quattro: 4, four: 4, cinque: 5, five: 5, dieci: 10, ten: 10, quindici: 15, fifteen: 15, venti: 20, twenty: 20, trenta: 30, thirty: 30 };
/** Senza un'ora scritta: alle 9. */
const MORNING = 9;

export const isReminder = (raw: string) => START.test(raw);

export function parseReminder(raw: string, now: Date): ReminderAsk {
  let rest = ` ${raw.replace(START, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim()} `;
  const take = (re: RegExp) => {
    const m = re.exec(rest);
    if (m) rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
    return m;
  };

  // fra quanto: «tra 20 minuti», «fra mezz'ora», «in 2 hours»
  let after: number | null = null;
  const half = take(/\s(?:tra|fra|in|entro)\s+(?:mezz'?\s?ora|half an hour)(?=[\s,.!])/i);
  if (half) after = 30 * 60_000;
  else {
    const m = take(/\s(?:tra|fra|in)\s+(\d{1,3}|un'?|una|uno|an?|one|due|two|tre|three|quattro|four|cinque|five|dieci|ten|quindici|fifteen|venti|twenty|trenta|thirty)\s*(minut[oi]|min|minutes?|or[ae]|hours?|giorn[oi]|days?|settiman[ae]|weeks?)(?=[\s,.!])/i);
    if (m) {
      const n = Number(m[1]) || WORD_N[m[1].toLowerCase()] || 1;
      const unit = m[2].toLowerCase();
      if (/^min/.test(unit)) after = n * 60_000;
      else if (/^(or|hour)/.test(unit)) after = n * 3_600_000;
      else {
        const d = new Date(now);
        d.setDate(d.getDate() + n * (/^(sett|week)/.test(unit) ? 7 : 1));
        rest = ` @${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}@${rest}`;
      }
    }
  }

  // l'ora: «alle 15», «alle 15:30», «at 3pm», «a mezzogiorno»
  let hour: number | null = null;
  let minute = 0;
  if (after === null) {
    if (take(/\s(?:a|per)?\s*mezzogiorno(?=[\s,.!])|\s(?:at\s+)?noon(?=[\s,.!])/i)) hour = 12;
    else {
      const m = take(/\s(?:alle|all'|per le|dopo le|at|by)\s*(?:ore\s+)?(\d{1,2}|una|one)(?:[:.](\d{2})|\s+e\s+(mezza|un quarto))?\s*(am|pm|di mattina|del mattino|di pomeriggio|del pomeriggio|di sera)?(?=[\s,.!])/i);
      if (m) {
        hour = Number.isNaN(Number(m[1])) ? 1 : Number(m[1]);
        minute = m[2] ? Number(m[2]) : m[3] ? (m[3].toLowerCase() === "mezza" ? 30 : 15) : 0;
        const part = (m[4] ?? "").toLowerCase();
        if (/am|mattin/.test(part)) hour = hour === 12 ? 0 : hour;
        // «alle 3» in ufficio sono le 15; «alle 03» resta di notte
        else if ((/pm|pomerig|sera/.test(part) && hour < 12) || (!part && hour >= 1 && hour <= 6 && !/^0/.test(m[1]))) hour += 12;
        if (hour > 23 || minute > 59) return { ok: false, missing: "when" };
      }
    }
  }

  // il giorno
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let dayGiven = true;
  let weekday = false;
  const fixed = take(/@(\d+)-(\d+)-(\d+)@/);
  const byName = new RegExp(`\\s(?:(?:il|on|per il)\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th|°)?\\s+(?:of\\s+)?(${MONTH_WORD})(?:\\s+(\\d{4}))?(?=[\\s,.!])`, "i");
  const named = fixed ? null : take(byName);
  const numeric = fixed || named ? null : take(/\s(?:(?:il|on|per il)\s+)?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?(?=[\s,.!])/i);
  if (fixed) day.setFullYear(Number(fixed[1]), Number(fixed[2]) - 1, Number(fixed[3]));
  else if (named || numeric) {
    const m = (named ?? numeric)!;
    const month = named ? MONTHS.findIndex((re) => re.test(m[2].toLowerCase())) : Number(m[2]) - 1;
    const d = Number(m[1]);
    const set = (y: number) => day.setFullYear(y, month, d);
    set(m[3] ? Number(m[3]) : now.getFullYear());
    if (month < 0 || month > 11 || day.getDate() !== d) return { ok: false, missing: "when" };
    if (!m[3] && day.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) set(now.getFullYear() + 1);
  } else if (take(/\s(?:dopodomani|the day after tomorrow|day after tomorrow)(?=[\s,.!])/i)) day.setDate(day.getDate() + 2);
  else if (take(/\s(?:domani mattina|tomorrow morning)(?=[\s,.!])/i)) day.setDate(day.getDate() + 1);
  else if (take(/\s(?:domani|tomorrow)(?=[\s,.!])/i)) day.setDate(day.getDate() + 1);
  else if (!take(/\s(?:oggi|today)(?=[\s,.!])/i)) {
    dayGiven = false;
    for (const [re, n] of DAYS) {
      if (!take(new RegExp(`\\s(?:(?:on|next|this|di|questo|questa|il)\\s+)?(?:${re.source})(?:\\s+(?:prossim[oa]))?(?=[\\s,.!])`, "i"))) continue;
      day.setDate(day.getDate() + (((n - day.getDay() + 7) % 7) || 0));
      dayGiven = weekday = true;
      break;
    }
  }

  let at: Date;
  if (after !== null) at = new Date(now.getTime() + after);
  else {
    if (hour === null && !dayGiven) return { ok: false, missing: "when" };
    at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour ?? MORNING, minute);
    // passato: senza giorno vale domani, con il giorno della settimana vale la prossima
    if (at.getTime() <= now.getTime()) {
      if (weekday) at.setDate(at.getDate() + 7);
      else if (!dayGiven) at.setDate(at.getDate() + 1);
      else return { ok: false, missing: "past" };
    }
  }

  const text = rest
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:di|che|to|that|about|per|devo|del|della)\s+/i, "")
    .replace(/^[,.;:\s]+|[,.;:\s]+$/g, "")
    .replace(/\s+([,.;:!?])/g, "$1")
    .slice(0, 160);
  if (!text) return { ok: false, missing: "what" };
  return { ok: true, at, text: text[0].toUpperCase() + text.slice(1) };
}

/** Quelli arrivati all'ora giusta, o scaduti mentre il computer era spento. */
export const dueReminders = (list: Reminder[], now: number) => list.filter((r) => r.at <= now);
