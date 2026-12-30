// Le righe «<<<» in fondo ai documenti (ICAO 9303): passaporti (2 righe da 44), carte d'identità elettroniche (3 da 30)
// e formati intermedi (2 da 36). Le cifre di controllo dicono se numero e date sono stati letti giusti.

export type Mrz = {
  format: "TD3" | "TD1" | "TD2";
  passport: boolean;
  issuer: string;
  number: string;
  surname: string;
  names: string;
  nationality: string;
  birth: string | null;
  sex: "M" | "F" | null;
  expiry: string | null;
  ok: { number: boolean; birth: boolean; expiry: boolean; all: boolean };
  /** Il numero torna solo cambiando un carattere con uno simile (O e 0...). */
  repaired: boolean;
};

const value = (c: string) => (c === "<" ? 0 : c >= "0" && c <= "9" ? c.charCodeAt(0) - 48 : c.charCodeAt(0) - 55);
export function checkDigit(s: string): string {
  let t = 0;
  for (let i = 0; i < s.length; i++) t += value(s[i]) * [7, 3, 1][i % 3];
  return String(t % 10);
}

// Scambi tipici di chi legge: dove va una cifra una lettera diventa la cifra che le somiglia, e viceversa
const TO_DIGIT: Record<string, string> = { O: "0", Q: "0", D: "0", U: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8", A: "4", T: "7" };
const TO_LETTER: Record<string, string> = { "0": "O", "1": "I", "2": "Z", "4": "A", "5": "S", "6": "G", "8": "B" };
const digits = (s: string) => [...s].map((c) => TO_DIGIT[c] ?? c).join("");
const letters = (s: string) => [...s].map((c) => TO_LETTER[c] ?? c).join("");
const LOOKALIKE = ["0OQD", "1IL", "2Z", "5S", "6G", "8B", "4A", "7T"];

/** Numero del documento con la sua cifra di controllo; se non torna si prova UN solo scambio tra caratteri simili. */
function documentNumber(raw: string, check: string): { number: string; ok: boolean; repaired: boolean } {
  const c = digits(check);
  if (checkDigit(raw) === c) return { number: raw.replace(/</g, ""), ok: true, repaired: false };
  const found = new Set<string>();
  for (let i = 0; i < raw.length; i++) {
    const group = LOOKALIKE.find((g) => g.includes(raw[i]));
    for (const other of group ?? "") {
      const tried = raw.slice(0, i) + other + raw.slice(i + 1);
      if (other !== raw[i] && checkDigit(tried) === c) found.add(tried);
    }
  }
  // più di una correzione possibile = non si sa qual è quella giusta
  return found.size === 1 ? { number: [...found][0].replace(/</g, ""), ok: true, repaired: true } : { number: raw.replace(/</g, ""), ok: false, repaired: false };
}

function date(raw: string, check: string, kind: "birth" | "expiry", today: Date): { iso: string | null; ok: boolean } {
  const s = digits(raw);
  if (!/^\d{6}$/.test(s)) return { iso: null, ok: false };
  const [yy, mm, dd] = [Number(s.slice(0, 2)), Number(s.slice(2, 4)), Number(s.slice(4))];
  const now = today.getFullYear();
  // due cifre d'anno: una nascita non è nel futuro, una scadenza non è di mezzo secolo fa
  let year = 2000 + yy;
  if (kind === "birth" && (year > now || (year === now && mm > today.getMonth() + 1))) year -= 100;
  if (kind === "expiry" && year > now + 50) year -= 100;
  const d = new Date(Date.UTC(year, mm - 1, dd));
  if (d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd) return { iso: null, ok: false };
  return { iso: `${year}-${s.slice(2, 4)}-${s.slice(4)}`, ok: checkDigit(s) === digits(check) };
}

function person(field: string): { surname: string; names: string } {
  const [surname = "", rest = ""] = split(letters(field));
  // dopo i nomi il resto è riempitivo: letto male diventa lettere sparse («<<<S<<C<»), che non sono nomi
  const names = rest.split("<<")[0];
  return { surname: tidy(surname), names: tidy(names) };
}
const split = (s: string) => {
  const at = s.indexOf("<<");
  return at < 0 ? [s] : [s.slice(0, at), s.slice(at + 2)];
};
const tidy = (s: string) => s.replace(/[^A-Z<]/g, "").replace(/<+/g, " ").trim();
const country = (s: string) => letters(s).replace(/</g, "");
/** Tre lettere, o la D dei tedeschi: se non è così la riga è letta spostata e il numero non vale. */
const isCountry = (raw: string) => /^([A-Z]{3}|D<<)$/.test(letters(raw));
const sexOf = (c: string) => (c === "M" || c === "F" ? c : null);
const fit = (s: string, n: number) => (s + "<".repeat(n)).slice(0, n);

export const cleanLine = (s: string) => s.toUpperCase().replace(/[«‹(\[{]/g, "<").replace(/[^A-Z0-9<]/g, "");
/** Una riga che può essere di queste: lunga, e con il riempitivo o piena di cifre. */
export const looksMrz = (s: string) => s.length >= 26 && s.length <= 52 && (/<</.test(s) || /\d{6}/.test(digits(s.slice(0, 30))));

function td3(l1: string, l2: string, today: Date): Mrz | null {
  const start = l1.search(/[PV][A-Z<][A-Z<]{3}/);
  if (start < 0 || start > 4) return null;
  const a = fit(l1.slice(start), 44);
  const b = fit(l2, 44);
  const num = documentNumber(b.slice(0, 9), b[9]);
  num.ok &&= isCountry(a.slice(2, 5)) && isCountry(b.slice(10, 13));
  const birth = date(b.slice(13, 19), b[19], "birth", today);
  const expiry = date(b.slice(21, 27), b[27], "expiry", today);
  if (!birth.iso && !expiry.iso) return null;
  return {
    format: "TD3", passport: a[0] === "P", issuer: country(a.slice(2, 5)), number: num.number, ...person(a.slice(5)),
    nationality: country(b.slice(10, 13)), birth: birth.iso, sex: sexOf(b[20]), expiry: expiry.iso,
    ok: { number: num.ok, birth: birth.ok, expiry: expiry.ok, all: num.ok && birth.ok && expiry.ok }, repaired: num.repaired,
  };
}

function td2(l1: string, l2: string, today: Date): Mrz | null {
  if (!/^[ACIPV]/.test(l1) || l1.length > 40) return null;
  const m = td3("P<" + fit(l1, 36).slice(2), l2, today);
  return m && { ...m, format: "TD2", passport: l1[0] === "P" };
}

function td1(l1: string, l2: string, l3: string, today: Date): Mrz | null {
  if (!/^[ACI1]/.test(l1)) return null;
  const a = fit(l1, 30);
  const b = fit(l2, 30);
  const num = documentNumber(a.slice(5, 14), a[14]);
  num.ok &&= isCountry(a.slice(2, 5));
  const birth = date(b.slice(0, 6), b[6], "birth", today);
  const expiry = date(b.slice(8, 14), b[14], "expiry", today);
  if (!birth.iso && !expiry.iso) return null;
  return {
    format: "TD1", passport: false, issuer: country(a.slice(2, 5)), number: num.number, ...person(fit(l3, 30)),
    nationality: country(b.slice(15, 18)), birth: birth.iso, sex: sexOf(b[7]), expiry: expiry.iso,
    ok: { number: num.ok, birth: birth.ok, expiry: expiry.ok, all: num.ok && birth.ok && expiry.ok }, repaired: num.repaired,
  };
}

export const score = (m: Mrz | null) => (m ? Number(m.ok.number) + Number(m.ok.birth) + Number(m.ok.expiry) + (m.surname ? 0.5 : 0) + (m.names ? 0.25 : 0) - (m.repaired ? 0.1 : 0) : 0);

/** Cerca le righe giuste tra tutte quelle lette. `used` = quali righe erano. */
export function findMrz(lines: string[], today = new Date()): { mrz: Mrz; used: number[] } | null {
  const l = lines.map(cleanLine);
  let best: { mrz: Mrz; used: number[] } | null = null;
  const keep = (mrz: Mrz | null, used: number[]) => {
    if (mrz && score(mrz) > score(best?.mrz ?? null)) best = { mrz, used };
  };
  // davanti alla riga può esserci un segno letto per sbaglio (il bordo del foglio): si prova anche senza i primi caratteri
  const from = (s: string) => [0, 1, 2, 3].map((n) => s.slice(n));
  for (let i = 0; i + 1 < l.length; i++) {
    if (!looksMrz(l[i]) || !looksMrz(l[i + 1])) continue;
    for (const two of from(l[i + 1])) {
      keep(td3(l[i], two, today), [i, i + 1]);
      if (l[i].length < 42) for (const one of from(l[i])) keep(td2(one, two, today), [i, i + 1]);
      if (i + 2 < l.length) for (const one of from(l[i])) for (const three of from(l[i + 2]).filter((t) => /^[A-Z]/.test(t))) keep(td1(one, two, three, today), [i, i + 1, i + 2]);
    }
  }
  const found = best as { mrz: Mrz; used: number[] } | null;
  return found && score(found.mrz) >= 1 ? found : null;
}
