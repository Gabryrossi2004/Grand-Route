// Calendario dei servizi in formato .ics (iCalendar, RFC 5545): lo leggono Google Calendar, Apple Calendario e Outlook.
// Il fornitore si «iscrive» all'indirizzo segreto e il calendario del telefono si aggiorna da solo.

export type IcsOrder = {
  id: string;
  role: "seller" | "buyer";
  status: string;
  title: string;
  details: string | null;
  service_date: string; // YYYY-MM-DD
  end_date: string | null;
  start_time: string | null; // HH:MM[:SS]
  place: string | null;
  pax: number | null;
  reference: string | null;
  lead_name: string | null;
  counterpart_name: string;
  counterpart_phone: string | null;
  updated_at: string;
  dietary?: string | null;
  weather_policy?: string | null;
};

const CRLF = "\r\n";

// Testo dentro un campo: virgole, punti e virgola, barre e a capo hanno un significato speciale
export const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Le righe non possono superare 75 byte: si spezzano e la riga dopo comincia con uno spazio (senza tagliare un carattere a metà)
export function icsFold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (curBytes + b > limit) {
      out.push(cur);
      cur = "";
      curBytes = 0;
      limit = 74; // la riga di continuazione ha già lo spazio iniziale
    }
    cur += ch;
    curBytes += b;
  }
  if (cur) out.push(cur);
  return out.join(CRLF + " ");
}

const compactDate = (iso: string) => iso.replace(/-/g, "");
const compactTime = (t: string) => `${t.slice(0, 2)}${t.slice(3, 5)}00`;
const utcStamp = (iso: string) => {
  const d = new Date(iso);
  return (Number.isNaN(d.getTime()) ? new Date(0) : d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
};

// Giorno dopo (il calendario vuole la fine «esclusa» per gli eventi di un giorno intero)
function nextDay(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Un'ora dopo l'orario di inizio (i servizi non hanno una durata); se supera la mezzanotte si ferma alle 23:59
function endOfHour(t: string): string {
  const h = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  return h >= 23 ? "235900" : `${String(h + 1).padStart(2, "0")}${m}00`;
}

const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Rome",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

export function buildIcs(orders: IcsOrder[], siteUrl: string, calName = "Grand Route"): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Grand Route//Servizi//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(calName)}`,
    "X-WR-TIMEZONE:Europe/Rome",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...VTIMEZONE,
  ];
  for (const o of orders) {
    const cancelled = o.status === "annullato" || o.status === "rifiutato";
    const multiDay = !!o.end_date && o.end_date !== o.service_date;
    const timed = !!o.start_time && !multiDay;
    const who = o.role === "seller" ? `per ${o.counterpart_name}` : `con ${o.counterpart_name}`;
    const summary = `${o.status === "richiesto" ? "[Da confermare] " : cancelled ? "[Annullato] " : ""}${o.title} · ${who}`;
    const desc: string[] = [];
    if (o.status === "richiesto") desc.push("Da confermare: apri Grand Route per rispondere.");
    if (cancelled) desc.push(o.status === "rifiutato" ? "Richiesta rifiutata." : "Servizio annullato.");
    desc.push(`${o.role === "seller" ? "Cliente" : "Fornitore"}: ${o.counterpart_name}`);
    if (o.counterpart_phone) desc.push(`Telefono: ${o.counterpart_phone}`);
    if (o.pax) desc.push(`Persone: ${o.pax}`);
    if (o.lead_name) desc.push(`Riferimento cliente: ${o.lead_name}`);
    if (o.dietary) desc.push(`ALLERGIE E DIETE: ${o.dietary}`);
    if (o.weather_policy) desc.push(`Maltempo: ${o.weather_policy}`);
    if (o.reference) desc.push(`Pratica: ${o.reference}`);
    if (o.details) desc.push("", o.details.slice(0, 1500));
    desc.push("", `${siteUrl}/rete/lavori`);
    const updated = utcStamp(o.updated_at);
    const seq = Math.max(0, Math.floor((new Date(o.updated_at).getTime() || 0) / 60000) - 28_000_000);

    lines.push("BEGIN:VEVENT", `UID:order-${o.id}@grandroute.it`, `DTSTAMP:${updated}`, `LAST-MODIFIED:${updated}`, `SEQUENCE:${seq}`);
    if (timed) {
      lines.push(`DTSTART;TZID=Europe/Rome:${compactDate(o.service_date)}T${compactTime(o.start_time!)}`, `DTEND;TZID=Europe/Rome:${compactDate(o.service_date)}T${endOfHour(o.start_time!)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate(o.service_date)}`, `DTEND;VALUE=DATE:${compactDate(nextDay(o.end_date ?? o.service_date))}`);
    }
    lines.push(`SUMMARY:${icsEscape(summary)}`);
    if (o.place) lines.push(`LOCATION:${icsEscape(o.place)}`);
    lines.push(`DESCRIPTION:${icsEscape(desc.join("\n"))}`);
    lines.push(`STATUS:${cancelled ? "CANCELLED" : o.status === "richiesto" ? "TENTATIVE" : "CONFIRMED"}`);
    lines.push("TRANSP:" + (cancelled ? "TRANSPARENT" : "OPAQUE"));
    lines.push(`URL:${siteUrl}/rete/lavori`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(icsFold).join(CRLF) + CRLF;
}
