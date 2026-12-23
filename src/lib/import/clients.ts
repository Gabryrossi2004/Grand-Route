import { norm, parseDate, type DateOrder, type Table } from "@/lib/import/table";

// Clienti da un file Excel/CSV di un altro programma: riconosce le colonne (italiano e inglese), pulisce i valori
// e confronta con chi è già in rubrica. Solo regole: nel dubbio non indovina, lascia scegliere all'agente.

export const CLIENT_FIELDS = [
  "full_name",
  "first_name",
  "middle_name",
  "last_name",
  "email",
  "phone",
  "date_of_birth",
  "place_of_birth",
  "nationality",
  "fiscal_code",
  "address",
  "city",
  "province",
  "zip",
  "country",
  "id_card_number",
  "id_card_expiry",
  "passport_number",
  "passport_expiry",
  "notes",
] as const;
export type ClientField = (typeof CLIENT_FIELDS)[number];
/** «extra» = aggiungi alle note con il nome della colonna; «ignore» = non importare. */
export type ColumnTarget = ClientField | "extra" | "ignore";

export const DATE_FIELDS: ClientField[] = ["date_of_birth", "id_card_expiry", "passport_expiry"];

export type ClientImportRow = {
  full_name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  date_of_birth: string | null;
  place_of_birth: string | null;
  nationality: string | null;
  fiscal_code: string | null;
  residence_address: string | null;
  id_card_number: string | null;
  id_card_expiry: string | null;
  passport_number: string | null;
  passport_expiry: string | null;
};

export type RowIssue = "email" | "date_of_birth" | "id_card_expiry" | "passport_expiry" | "fiscal_code";
export type ParsedClient = { line: number; row: ClientImportRow; issues: RowIssue[] };

/** A quale campo corrisponde un'intestazione. */
export function guessClientField(header: string): ColumnTarget {
  const h = norm(header);
  if (!h) return "ignore";
  const has = (re: RegExp) => re.test(h);
  // consensi, date di creazione, codici interni: mai
  if (has(/\b(consenso|privacy|newsletter|marketing|gdpr|opt in|opt out|unsubscribed|tipo|type)\b/)) return "ignore";
  const expiry = has(/\b(scad\w*|expir\w*|valid\w*)\b/);
  const issued = has(/\b(rilasc\w*|issu\w*|emess\w*|emission\w*|autorita|authority)\b/);
  if (has(/\b(passaport\w*|passport)\b/)) {
    if (expiry) return "passport_expiry";
    if (issued) return "ignore";
    if (has(/\b(nascita|birth)\b/)) return has(/\b(luogo|place|citta|city)\b/) ? "place_of_birth" : "date_of_birth";
    if (has(/\b(nazionalita|nationality|cittadinanza)\b/)) return "nationality";
    if (has(/\b(surname|given|names?|nome|cognome|sex|sesso|gender|country|paese)\b/)) return "ignore";
    return "passport_number";
  }
  if (has(/\b(carta (d )?identita|carta id|id card|identity card|ci numero|numero ci|n ci|scadenza ci)\b/) || h === "ci") {
    if (expiry) return "id_card_expiry";
    return issued ? "ignore" : "id_card_number";
  }
  if (has(/\b(codice fiscale|cod fisc\w*|codfisc\w*|codicefiscale|c f|cf|tax code|fiscal code)\b/)) return "fiscal_code";
  if (has(/\b(nascita|nato|nata|birth\w*|dob|compleanno)\b/)) {
    if (has(/\b(provincia|prov|stato|nazione|country|state)\b/)) return "ignore";
    return has(/\b(luogo|comune|citta|place|city|nato a|nata a)\b/) ? "place_of_birth" : "date_of_birth";
  }
  if (has(/\b(e mail|email\w*|mail|posta elettronica)\b/)) return "email";
  if (has(/\bfax\b/)) return "ignore";
  if (has(/\b(telefon\w*|tel|cell\w*|mobile|phone|gsm|whatsapp)\b/)) return "phone";
  if (has(/\b(nazionalita|cittadinanza|nationality|citizenship)\b/)) return "nationality";
  if (has(/\b(preferred|nickname|soprannome)\b/)) return "ignore";
  if (has(/\b(nome (e )?cognome|cognome (e )?nome|nominativo|full name|client name|customer name|contact name|nome completo|nome cliente|denominazione|intestatario|passeggero|viaggiatore|cliente|name)\b/) && !has(/\b(first|last|given|family|middle|agency|agenzia|company|id|codice|cod)\b/))
    return "full_name";
  if (has(/\b(secondo nome|middle name)\b/)) return "middle_name";
  if (has(/\b(cognome|last name|lastname|surname|family name)\b/)) return "last_name";
  if (has(/^(nome|first name|firstname|given names?|nome proprio)$/)) return "first_name";
  if (has(/^(cap|zip|zip code|postal code|postcode|post code|codice postale|address zip code|address postal code|cap residenza)$/)) return "zip";
  if (has(/^((address |indirizzo )?(citta|city|town|comune|localita)( di)?( residenza)?|residenza citta)$/)) return "city";
  if (has(/^((address |indirizzo )?(provincia|prov|pr|province|state|county)( residenza)?)$/)) return "province";
  if (has(/^((address |indirizzo )?(stato|nazione|paese|country)( residenza)?)$/)) return "country";
  if (has(/\b(indirizzo|via|residenza|address|street|domicilio)\b/)) return "address";
  if (has(/^(note|nota|notes|annotazioni|osservazioni|commenti|comments|remarks)\b/)) return "notes";
  return "ignore";
}

export const isClientHeader = (header: string) => guessClientField(header) !== "ignore";

export const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;
const CF_RE = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;

/** Abbinamento iniziale delle colonne. Senza intestazioni guarda il contenuto (solo ciò che è inconfondibile). */
export function guessColumns(table: Table): ColumnTarget[] {
  const out = table.headers.map((h) => guessClientField(h));
  table.headers.forEach((h, c) => {
    if (h) return;
    const values = table.rows.slice(0, 60).map((r) => r[c]).filter(Boolean);
    if (values.length === 0) return;
    const most = (test: (v: string) => boolean) => values.filter(test).length >= values.length * 0.7;
    if (most((v) => EMAIL_RE.test(v))) out[c] = "email";
    else if (most((v) => CF_RE.test(v.toUpperCase().replace(/\s/g, "")))) out[c] = "fiscal_code";
  });
  // «Nome» da solo, senza una colonna «Cognome», è il nome intero
  if (!out.includes("last_name") && !out.includes("full_name")) {
    const i = out.indexOf("first_name");
    if (i >= 0) out[i] = "full_name";
  }
  // nome e cognome ci sono già separati: la colonna «Cliente» o «Nome completo» sarebbe un doppione
  if (out.includes("last_name") && out.includes("first_name")) out.forEach((t, i) => t === "full_name" && (out[i] = "ignore"));
  return out;
}

const PARTICLES = new Set(["di", "de", "del", "della", "dei", "degli", "da", "dal", "la", "lo", "van", "von", "der", "e"]);

/** «ROSSI MARIO» → «Rossi Mario»; i nomi scritti normalmente restano come sono. */
export function fixCaps(name: string): string {
  if (!/[A-ZÀ-Ý]{2}/.test(name) || name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s'’-])([a-zà-ÿ])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\s+/g, " ");
}

// solo dentro il nome («Mario de Rossi»), mai all'inizio
export const nameKey = (name: string) =>
  norm(name)
    .split(" ")
    .filter((w) => w && !PARTICLES.has(w))
    .sort()
    .join(" ");

/** Ultime 9 cifre: +39 333 1234567, 0039-333… e 333/1234567 sono lo stesso numero. */
export const phoneKey = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length >= 7 ? d.slice(-9) : "";
};

const cut = (v: string, n: number) => (v.length > n ? v.slice(0, n) : v);

export function buildClients(
  table: Table,
  targets: ColumnTarget[],
  opts: { order: DateOrder; caps: boolean; labels: { otherPhone: string; otherEmail: string } },
): { clients: ParsedClient[]; noName: number } {
  const clients: ParsedClient[] = [];
  let noName = 0;
  const today = new Date().toISOString().slice(0, 10);
  // il cellulare prima del telefono fisso
  const mobileFirst = (a: number, b: number) => Number(/cell|mobile|gsm|whats/i.test(table.headers[b])) - Number(/cell|mobile|gsm|whats/i.test(table.headers[a])) || a - b;

  table.rows.forEach((cells, index) => {
    const cols = (f: ColumnTarget) => targets.flatMap((t, i) => (t === f ? [i] : []));
    const one = (f: ClientField) => cols(f).map((i) => cells[i]).find(Boolean) ?? "";
    const issues: RowIssue[] = [];

    let name = [one("first_name"), one("middle_name"), one("last_name")].filter(Boolean).join(" ") || one("full_name");
    name = cut(name.replace(/\s+/g, " ").trim(), 200);
    if (!name || !/[a-zà-ÿ]/i.test(name)) {
      if (cells.some(Boolean)) noName++;
      return;
    }
    if (opts.caps) name = fixCaps(name);

    const notes: string[] = [];
    // un file può avere più email o telefoni per persona, in colonne diverse o nella stessa cella («;»)
    const emails = [...new Set(cols("email").flatMap((i) => cells[i].split(/[;,\s]+/)).map((e) => e.replace(/^mailto:/i, "").replace(/^<|>$/g, "").trim().toLowerCase()).filter(Boolean))];
    const good = emails.filter((e) => EMAIL_RE.test(e) && e.length <= 200);
    if (emails.length > good.length) issues.push("email");
    const phones: string[] = [];
    for (const i of cols("phone").sort(mobileFirst))
      for (const p of cells[i].split(/[;|\n]+|\s+\/\s+/)) {
        const v = cut(p.trim(), 40);
        if (phoneKey(v) && !phones.some((x) => phoneKey(x) === phoneKey(v))) phones.push(v);
      }

    const date = (f: "date_of_birth" | "id_card_expiry" | "passport_expiry") => {
      const raw = one(f);
      if (!raw) return null;
      const iso = parseDate(raw, opts.order, f === "date_of_birth" ? "birth" : "other");
      if (!iso || (f === "date_of_birth" && iso > today)) {
        if (/[1-9]/.test(raw)) issues.push(f); // «00/00/0000» vuol dire vuoto
        return null;
      }
      return iso;
    };

    const cf = one("fiscal_code").toUpperCase().replace(/\s/g, "");
    if (cf && !CF_RE.test(cf)) issues.push("fiscal_code");

    const city = [one("zip"), one("city"), one("province") && one("city") ? `(${one("province")})` : one("province")].filter(Boolean).join(" ");
    const address = [cols("address").map((i) => cells[i]).filter(Boolean).join(", "), city, one("country")].filter(Boolean).join(", ");

    for (const i of cols("notes")) if (cells[i]) notes.push(cells[i]);
    if (good.length > 1) notes.push(`${opts.labels.otherEmail}: ${good.slice(1).join(", ")}`);
    if (phones.length > 1) notes.push(`${opts.labels.otherPhone}: ${phones.slice(1).join(", ")}`);
    for (const i of cols("extra")) if (cells[i]) notes.push(table.headers[i] ? `${table.headers[i]}: ${cells[i]}` : cells[i]);

    clients.push({
      line: index + 1,
      issues,
      row: {
        full_name: name,
        email: good[0] ?? null,
        phone: phones[0] ?? null,
        notes: cut(notes.join("\n"), 4000) || null,
        date_of_birth: date("date_of_birth"),
        place_of_birth: cut(one("place_of_birth"), 200) || null,
        nationality: cut(one("nationality"), 100) || null,
        fiscal_code: cut(cf, 40) || null,
        residence_address: cut(address, 400) || null,
        id_card_number: cut(one("id_card_number"), 60) || null,
        id_card_expiry: date("id_card_expiry"),
        passport_number: cut(one("passport_number"), 60) || null,
        passport_expiry: date("passport_expiry"),
      },
    });
  });
  return { clients, noName };
}

// ── Doppioni ────────────────────────────────────────────────────────────────

export type Known = { ref: string; name: string; email?: string | null; phone?: string | null; fiscal_code?: string | null; date_of_birth?: string | null };
/**
 * same = è la stessa persona (codice fiscale uguale, o stesso nome con stessa email, telefono o data di nascita);
 * maybe = stesso nome ma nessun altro dato in comune: decide l'agente;
 * shared = persona diversa con la stessa email (capita in famiglia): si importa, ma si avvisa.
 */
export type Match = { kind: "same" | "maybe" | "shared"; ref: string; name: string };

export class ClientIndex {
  private byName = new Map<string, Known[]>();
  private byCf = new Map<string, Known>();
  private byEmail = new Map<string, Known>();

  add(k: Known) {
    const key = nameKey(k.name);
    this.byName.set(key, [...(this.byName.get(key) ?? []), k]);
    const cf = k.fiscal_code?.toUpperCase().replace(/\s/g, "");
    if (cf && !this.byCf.has(cf)) this.byCf.set(cf, k);
    const email = k.email?.trim().toLowerCase();
    if (email && !this.byEmail.has(email)) this.byEmail.set(email, k);
  }

  find(c: Omit<Known, "ref">): Match | null {
    const cf = c.fiscal_code?.toUpperCase().replace(/\s/g, "");
    const hit = cf ? this.byCf.get(cf) : undefined;
    if (hit) return { kind: "same", ref: hit.ref, name: hit.name };
    const email = c.email?.trim().toLowerCase();
    const phone = c.phone ? phoneKey(c.phone) : "";
    let maybe: Known | null = null;
    for (const k of this.byName.get(nameKey(c.name)) ?? []) {
      const kcf = k.fiscal_code?.toUpperCase().replace(/\s/g, "");
      if (cf && kcf && cf !== kcf) continue; // omonimi
      if (c.date_of_birth && k.date_of_birth) {
        if (c.date_of_birth === k.date_of_birth) return { kind: "same", ref: k.ref, name: k.name };
        continue; // omonimi
      }
      if ((email && email === k.email?.trim().toLowerCase()) || (phone && k.phone && phone === phoneKey(k.phone))) return { kind: "same", ref: k.ref, name: k.name };
      maybe ??= k;
    }
    if (maybe) return { kind: "maybe", ref: maybe.ref, name: maybe.name };
    const shared = email ? this.byEmail.get(email) : undefined;
    return shared ? { kind: "shared", ref: shared.ref, name: shared.name } : null;
  }
}
