// Controlli sull'importazione da Excel e CSV (nessun database): npx tsx scripts/check-import.ts
import ExcelJS from "exceljs";
import { buildClients, ClientIndex, fixCaps, guessClientField, guessColumns, isClientHeader, phoneKey, type ColumnTarget } from "../src/lib/import/clients";
import { guessDateOrder, parseDate, readTableFile, type Table } from "../src/lib/import/table";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      trovato ${JSON.stringify(got)}\n      atteso  ${JSON.stringify(want)}`}`);
};
const labels = { otherPhone: "Altro telefono", otherEmail: "Altra email" };
const file = (name: string, data: string | Uint8Array) => new File([data as BlobPart], name);
const read = async (f: File) => {
  const t = await readTableFile(f, isClientHeader);
  if ("error" in t) throw new Error(t.error);
  return t;
};
const latin1 = (s: string) => Uint8Array.from([...s].map((c) => (c === "€" ? 0x80 : c.charCodeAt(0))));

async function main() {
  // colonne
  const heads: [string, ColumnTarget][] = [
    ["Cognome", "last_name"], ["Nome", "first_name"], ["COGNOME E NOME", "full_name"], ["Nominativo", "full_name"], ["Cod. Fiscale", "fiscal_code"], ["C.F.", "fiscal_code"],
    ["Data di nascita", "date_of_birth"], ["Nato il", "date_of_birth"], ["Luogo nascita", "place_of_birth"], ["Prov. nascita", "ignore"], ["Cellulare", "phone"], ["Tel. casa", "phone"], ["Fax", "ignore"],
    ["E-mail", "email"], ["Consenso email marketing", "ignore"], ["Indirizzo", "address"], ["CAP", "zip"], ["Città", "city"], ["Prov.", "province"], ["Nazione", "country"], ["Nazionalità", "nationality"],
    ["N. passaporto", "passport_number"], ["Passaporto", "passport_number"], ["Scad. passaporto", "passport_expiry"], ["Data rilascio passaporto", "ignore"], ["Carta d'identità", "id_card_number"], ["Scadenza carta identità", "id_card_expiry"],
    ["Note", "notes"], ["ID", "ignore"], ["Codice cliente", "ignore"], ["Data creazione", "ignore"], ["Numero documento", "ignore"], ["Tipo cliente", "ignore"],
    ["First Name", "first_name"], ["Middle Name", "middle_name"], ["Preferred First Name", "ignore"], ["Last Name", "last_name"], ["Primary Email", "email"], ["Primary Phone Number", "phone"], ["Birthday", "date_of_birth"],
    ["Address Line 1", "address"], ["Address Line 2", "address"], ["Address Country", "country"], ["Address City", "city"], ["Address State", "province"], ["Address Zip Code", "zip"],
    ["Passport - Number", "passport_number"], ["Passport - Surname", "ignore"], ["Passport - Given Names", "ignore"], ["Passport - Sex", "ignore"], ["Passport - Nationality", "nationality"], ["Passport - Date of Birth", "date_of_birth"],
    ["Passport - Place of Birth", "place_of_birth"], ["Passport - Issuing Authority", "ignore"], ["Passport - Date of Issue", "ignore"], ["Passport - Expiration Date", "passport_expiry"], ["Import ID", "ignore"], ["Loyalty Programs", "ignore"], ["Tags", "ignore"],
  ];
  for (const [h, want] of heads) eq(`colonna «${h}»`, guessClientField(h), want);

  // date
  eq("data italiana", parseDate("03/04/1980", "dmy"), "1980-04-03");
  eq("data americana", parseDate("03/04/1980", "mdy"), "1980-03-04");
  eq("data a due cifre, nascita", parseDate("5.6.58", "dmy", "birth", 2026), "1958-06-05");
  eq("data a due cifre, scadenza", parseDate("5/6/31", "dmy", "other", 2026), "2031-06-05");
  eq("data scritta", parseDate("12 marzo 1980", "dmy"), "1980-03-12");
  eq("data inglese", parseDate("Mar 12, 1980", "dmy"), "1980-03-12");
  eq("data con ora", parseDate("12/03/1980 00:00:00", "dmy"), "1980-03-12");
  eq("data impossibile", parseDate("31/02/1980", "dmy"), null);
  eq("numero di serie Excel", parseDate("29221", "dmy"), "1980-01-01");
  eq("ordine certo", guessDateOrder(["01/02/2000", "25/12/1999"], "mdy"), { order: "dmy", sure: true, numeric: true });
  eq("ordine americano", guessDateOrder(["01/02/2000", "12/25/1999"], "dmy"), { order: "mdy", sure: true, numeric: true });
  eq("ordine incerto", guessDateOrder(["01/02/2000"], "dmy"), { order: "dmy", sure: false, numeric: true });

  // CSV italiano: titolo sopra, punto e virgola, Windows-1252, maiuscolo, due telefoni
  const it = await read(
    file("clienti.csv", latin1('Elenco anagrafiche;;;;;;;\r\nStampato il 12/12/2026;;;;;;;\r\nCOGNOME;NOME;Telefono;Cellulare;E-mail;Data di nascita;Codice Fiscale;Città;CAP;Prov.;Indirizzo;Agente\r\nROSSI;MARIO;06 1234567;+39 333 1234567;MARIO.ROSSI@EXAMPLE.IT;25/12/1970;RSSMRA70T25H501X;ROMA;00100;RM;"Via Roma, 1; int. 2";Lucia\r\nD\'AMICO;NICOLÒ;;;non-valida;31/02/1980;;;;;;\r\n;;;;solo@example.it;;;;;;;\r\n')),
  );
  const cols = guessColumns(it);
  const a = buildClients(it, cols, { order: "dmy", caps: true, labels });
  eq("CSV: righe", [a.clients.length, a.noName], [2, 1]);
  eq("CSV: primo cliente", a.clients[0].row, {
    full_name: "Mario Rossi", email: "mario.rossi@example.it", phone: "+39 333 1234567", notes: "Altro telefono: 06 1234567", date_of_birth: "1970-12-25", place_of_birth: null, nationality: null,
    fiscal_code: "RSSMRA70T25H501X", residence_address: "Via Roma, 1; int. 2, 00100 ROMA (RM)", id_card_number: null, id_card_expiry: null, passport_number: null, passport_expiry: null,
  });
  eq("CSV: accenti e apostrofo", a.clients[1].row.full_name, "Nicolò D'Amico");
  eq("CSV: dati non validi segnalati", a.clients[1].issues, ["email", "date_of_birth"]);

  // Excel con date vere e telefono come numero; copertina nel primo foglio
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet("Copertina").addRow(["Export"]);
  const ws = wb.addWorksheet("Dati");
  ws.addRow(["Nome", "Email", "Telefono", "Nato il", "Scadenza passaporto", "Interessi"]);
  ws.addRow(["Anna de Santis", { text: "anna@example.it", hyperlink: "mailto:anna@example.it" }, 3339876543, new Date(Date.UTC(1985, 2, 9)), new Date(Date.UTC(2031, 0, 31)), "Mare"]);
  const x = await read(file("export.xlsx", new Uint8Array(await wb.xlsx.writeBuffer())));
  const xc = guessColumns(x);
  eq("Excel: «Nome» da solo è il nome intero", xc[0], "full_name");
  xc[5] = "extra";
  const b = buildClients(x, xc, { order: "dmy", caps: true, labels }).clients[0];
  eq("Excel: valori", [b.row.full_name, b.row.email, b.row.phone, b.row.date_of_birth, b.row.passport_expiry, b.row.notes], ["Anna de Santis", "anna@example.it", "3339876543", "1985-03-09", "2031-01-31", "Interessi: Mare"]);

  // esportazione inglese con virgole e date americane
  const en = await read(file("contacts.csv", '\uFEFFFirst Name,Middle Name,Last Name,Primary Email,Birthday,Address Line 1,Address City,Address Zip Code,Address Country\nJohn,Q,Smith,john@example.com; js@work.com,12/25/1970,"1 Main St, Apt 4",Boston,02101,USA\nMary,,Lee,,1/2/1980,,,,\n'));
  const enc = guessColumns(en);
  const g = guessDateOrder(en.rows.map((r) => r[4]), "dmy");
  const c = buildClients(en, enc, { order: g.order, caps: true, labels }).clients;
  eq("Inglese", [c[0].row.full_name, c[0].row.email, c[0].row.notes, c[0].row.date_of_birth, c[0].row.residence_address, c[1].row.date_of_birth], ["John Q Smith", "john@example.com", "Altra email: js@work.com", "1970-12-25", "1 Main St, Apt 4, 02101 Boston, USA", "1980-01-02"]);

  // file sbagliati
  for (const [name, data, want] of [
    ["vecchio.xls", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), "xls"], ["foto.png", new Uint8Array([0x89, 0x50, 0x4e, 0x47]), "format"], ["vuoto.csv", "", "empty"], ["rotto.xlsx", new Uint8Array([0x50, 0x4b, 3, 4, 0, 0]), "read"],
  ] as const) eq(`file ${name}`, await readTableFile(file(name, data as Uint8Array), isClientHeader), { error: want });
  const noHead = await read(file("a.csv", "Mario Rossi;mario@example.it\nAnna Bianchi;anna@example.it\n"));
  eq("senza intestazioni: si tengono tutte le righe", [noHead.rows.length, guessColumns(noHead)], [2, ["ignore", "email"]]);

  // nomi e doppioni
  eq("nome normale invariato", fixCaps("Ronald McDonald"), "Ronald McDonald");
  eq("telefono confrontabile", [phoneKey("+39 333 1234567"), phoneKey("0039-333/1234567")], ["331234567", "331234567"]);
  const ix = new ClientIndex();
  ix.add({ ref: "1", name: "Rossi Mario", email: "m@x.it", phone: "333 1234567", date_of_birth: "1970-01-01" });
  ix.add({ ref: "2", name: "Anna Verdi", email: "famiglia@x.it" });
  const kind = (n: string, more: object = {}) => ix.find({ name: n, ...more })?.kind ?? null;
  eq("stesso nome e telefono", kind("Mario Rossi", { phone: "+393331234567" }), "same");
  eq("stesso nome, nascita uguale", kind("MARIO ROSSI", { date_of_birth: "1970-01-01" }), "same");
  eq("omonimo con nascita diversa", kind("Mario Rossi", { date_of_birth: "1990-01-01", email: "altro@x.it" }), null);
  eq("stesso nome e nient'altro", kind("Mario Rossi"), "maybe");
  eq("familiare con la stessa email", kind("Luca Verdi", { email: "FAMIGLIA@x.it" }), "shared");
  eq("persona nuova", kind("Gino Neri", { email: "g@x.it" }), null);
  const big: Table = { headers: ["Nome", "Email"], rows: Array.from({ length: 3000 }, (_, i) => [`Cliente ${i}`, `c${i}@x.it`]) };
  const t0 = Date.now();
  buildClients(big, guessColumns(big), { order: "dmy", caps: true, labels });
  eq("3.000 righe in meno di un secondo", Date.now() - t0 < 1000, true);

  console.log(fails ? `${fails} controlli NON superati.` : "Tutti i controlli superati.");
  process.exit(fails ? 1 : 0);
}
main();
