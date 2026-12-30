// Controlli sulla lettura di passaporti e carte d'identità (npx tsx scripts/check-id-document.ts). Tutti i dati sono inventati.
import { readFileSync } from "node:fs";
import { nationalityName } from "../src/lib/idDocument/countries";
import { fromRgba, rotate, skewOf } from "../src/lib/idDocument/gray";
import { checkDigit, findMrz } from "../src/lib/idDocument/mrz";
import { datesIn, fiscalCodeIn, fiscalCodeOk, issueDate, readPage, withAccents, type Comune, type Line } from "../src/lib/idDocument/page";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n  atteso:   ${JSON.stringify(want)}\n  ottenuto: ${JSON.stringify(got)}`);
};
const today = new Date("2026-12-30T12:00:00Z");
const comuni = JSON.parse(readFileSync("public/ocr/comuni.json", "utf8")) as Comune[];
const line = (s: string, y = 0): Line => {
  let x = 0;
  return s.split(" ").map((text) => {
    const w = { text, x0: x, y0: y, x1: x + text.length * 10, y1: y + 20 };
    x = w.x1 + 10;
    return w;
  });
};

// Esempio pubblico del documento ICAO 9303
const ICAO = ["P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<", "L898902C36UTO7408122F1204159ZE184226B<<<<<10"];
const read = (lines: string[]) => {
  const m = findMrz(lines, today)?.mrz;
  return m && [m.format, m.number, m.surname, m.names, m.birth, m.sex, m.expiry, m.ok.all];
};
check("cifra di controllo", [checkDigit("L898902C3"), checkDigit("740812"), checkDigit("120415")], ["6", "2", "9"]);
check("passaporto ICAO", read(ICAO), ["TD3", "L898902C3", "ERIKSSON", "ANNA MARIA", "1974-08-12", "F", "2012-04-15", true]);
const IT = ["P<ITAROSSI<<MARIO<GIUSEPPE<<<<<<<<<<<<<<<<<<", "YA12345676ITA8503127M3106132<<<<<<<<<<<<<<<6"];
const GOOD = ["TD3", "YA1234567", "ROSSI", "MARIO GIUSEPPE", "1985-03-12", "M", "2031-06-13", true];
check("passaporto italiano", read(IT), GOOD);
check("righe sporche attorno e un segno davanti", read(["4 B", "4" + IT[0], "1" + IT[1] + "F", "E E"]), GOOD);
check("lettere al posto delle cifre", read([IT[0], "YA1234S676ITA85O3127M31O6132<<<<<<<<<<<<<<<6"]), GOOD);
check("numero sbagliato: non è «sicuro»", findMrz([IT[0], "YA9994567" + IT[1].slice(9)], today)?.mrz.ok.number, false);
const CARD = ["C<ITACA12345AA7<<<<<<<<<<<<<<<", "8503127M3106132ITA<<<<<<<<<<<4", "ROSSI<<MARIO<GIUSEPPE<<<<<<<<<"];
const CARD_OK = ["TD1", "CA12345AA", "ROSSI", "MARIO GIUSEPPE", "1985-03-12", "M", "2031-06-13", true];
check("carta d'identità", read(CARD), CARD_OK);
check("carta con segni davanti (non scala di due posti)", read(["10 " + CARD[0], CARD[1], "4 " + CARD[2]]), CARD_OK);
check("testo qualunque: niente", read(["PASSAPORTO REPUBBLICA", "ROMA (RM)", "TOTALE FATTURA 1234567890123456789012"]), undefined);

// Date
check("date", datesIn("14 GIU/JUN 2021 | 14 GIUJUN 2021 | 12 MARIMAR 1985 | 17 APR /AVR 20 | 22.08.2022 | 08 GENIJAN 2001"), ["2021-06-14", "1985-03-12", "2020-04-17", "2001-01-08", "2022-08-22"]);
check("non sono date", datesIn("31 FEB 2020 | 12 MARIA 1985 | 45.13.2020 | TEL 06 1234567"), []);
check("rilascio", issueDate(["1985-03-12", "2021-06-14", "2031-06-13"], "1985-03-12", "2031-06-13", today), "2021-06-14");
check("rilascio: due letture, vince quella a dieci anni", issueDate(["2021-06-19", "2021-06-14"], null, "2031-06-13", today), "2021-06-14");
check("rilascio: nel dubbio niente", issueDate(["2021-06-19", "2021-07-14"], null, "2031-06-13", today), null);

// Codice fiscale e pagina
check("codice fiscale", [fiscalCodeOk("RSSMRA85C12H501J"), fiscalCodeOk("RSSMRA85C12H501Z"), fiscalCodeIn("CF RSSMRAB5C12H5O1J")], [true, false, "RSSMRA85C12H501J"]);
const mrz = findMrz(IT, today)!.mrz;
const place = (rows: string[], glued: string[] = []) => readPage(rows.map((r, i) => line(r, i * 60)), mrz, comuni, today, glued).birthPlace;
check("luogo di nascita", [place(["M ROMA (RM)"]), place(["M REGGIO DI CALABR1A (RC)"]), place(["x"], ["MSANGIOVANNIROTONDOCFG"]), place(["M MANCHESTER"])], ["Roma (RM)", "Reggio di Calabria (RC)", "San Giovanni Rotondo (FG)", "Manchester"]);
check("la residenza non è il luogo di nascita", place(["VIA DEI CONDOTTI, N. 12 ROMA (RM)"]), null);
check("luogo dal codice fiscale", place(["RSSMRA85C12H501J"]), "Roma (RM)");
check("accenti", [withAccents("NICOLO", ["NICOLO'"]), withAccents("NICOLO", ['NICOLO"']), withAccents("DANGELO", ["D'ANGELO"]), withAccents("MARCO", ['MARCO"']), withAccents("DE LUCA", [])], ["Nicolò", "Nicolò", "D'Angelo", "Marco", "De Luca"]);
check("cittadinanza", [nationalityName("ITA", "it"), nationalityName("GBR", "it"), nationalityName("D", "it"), nationalityName("USA", "en"), nationalityName("UTO", "it")], ["Italiana", "Regno Unito", "Germania", "United States", ""]);

// Raddrizzare: righe scure girate di 6 gradi tornano orizzontali
const W = 600;
const H = 400;
const px = new Uint8ClampedArray(W * H * 4).fill(255);
for (let y = 80; y < 320; y++) for (let x = 60; x < 540; x++) if (y % 30 < 8 && x % 14 < 9) px.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 3);
const tilted = rotate(fromRgba(px, W, H), 6);
check("inclinazione", Math.abs(skewOf(tilted).deg + 6) < 0.7, true);

console.log(failed ? `${failed} controlli NON superati` : "Lettura dei documenti: tutto a posto");
process.exit(failed ? 1 : 0);
