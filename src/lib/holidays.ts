import data from "@/data/holidays.json";

// Festività nazionali e Ramadan, senza AI. Dati generati da scripts/build-holidays.py (librerie gratuite
// «holidays» e «hijridate», licenza MIT): regole dei calendari ufficiali; le feste islamiche sono stimate
// (possono spostarsi di un giorno). Coprono gli anni in data.years: rigenerare il file ogni anno.

type HolidayData = {
  years: [number, number];
  names: string[];
  countries: Record<string, [string, number][]>;
  ramadan: { countries: string[]; periods: [string, string][] };
};
const DATA = data as unknown as HolidayData;

// Nomi in italiano delle festività più comuni (le altre restano in inglese, come nei dati).
const IT: Record<string, string> = {
  "New Year's Day": "Capodanno",
  "New Year Holidays": "Feste di Capodanno",
  "New Year's Eve": "Vigilia di Capodanno",
  "Day after New Year's Day": "Giorno dopo Capodanno",
  "Christmas Day": "Natale",
  "Christmas Eve": "Vigilia di Natale",
  "Catholic Christmas Day": "Natale (cattolico)",
  "Orthodox Christmas Day": "Natale ortodosso",
  "Coptic Christmas Day": "Natale copto",
  "Second Day of Christmas": "Santo Stefano",
  "Boxing Day": "Santo Stefano (Boxing Day)",
  "Saint Stephen's Day": "Santo Stefano",
  "Epiphany": "Epifania",
  "Good Friday": "Venerdì Santo",
  "Maundy Thursday": "Giovedì Santo",
  "Holy Saturday": "Sabato Santo",
  "Easter Saturday": "Sabato Santo",
  "Easter": "Pasqua",
  "Easter Sunday": "Pasqua",
  "Catholic Easter": "Pasqua (cattolica)",
  "Orthodox Easter": "Pasqua ortodossa",
  "Easter Monday": "Lunedì dell'Angelo",
  "Ascension Day": "Ascensione",
  "Pentecost": "Pentecoste",
  "Pentecost Monday": "Lunedì di Pentecoste",
  "Corpus Christi": "Corpus Domini",
  "Assumption Day": "Assunzione (Ferragosto)",
  "Assumption Of Mary Day": "Ferragosto",
  "Dormition of the Mother of God": "Dormizione della Madre di Dio",
  "All Saints' Day": "Ognissanti",
  "All Souls' Day": "Commemorazione dei defunti",
  "Immaculate Conception": "Immacolata Concezione",
  "Ash Wednesday": "Mercoledì delle Ceneri",
  "Carnival": "Carnevale",
  "Carnival Day": "Carnevale",
  "Carnival Monday": "Lunedì di Carnevale",
  "Carnival Tuesday": "Martedì di Carnevale",
  "Labor Day": "Festa dei lavoratori",
  "Labour Day": "Festa dei lavoratori",
  "International Labor Day": "Festa dei lavoratori",
  "National Labor Day": "Festa dei lavoratori",
  "Workers' Day": "Festa dei lavoratori",
  "Worker's Day": "Festa dei lavoratori",
  "International Workers' Day": "Festa dei lavoratori",
  "International Worker's Day": "Festa dei lavoratori",
  "May Day": "Primo maggio",
  "May Holidays": "Feste di maggio",
  "Independence Day": "Festa dell'indipendenza",
  "National Independence Day": "Festa dell'indipendenza",
  "Proclamation of Independence Day": "Proclamazione dell'indipendenza",
  "Restoration of Independence Day": "Ripristino dell'indipendenza",
  "National Day": "Festa nazionale",
  "Constitution Day": "Festa della Costituzione",
  "Republic Day": "Festa della Repubblica",
  "Liberation Day": "Festa della Liberazione",
  "Victory Day": "Giorno della Vittoria",
  "Revolution Day": "Festa della Rivoluzione",
  "Unity Day": "Giorno dell'unità",
  "National Unity Day": "Giorno dell'unità nazionale",
  "Armed Forces Day": "Festa delle forze armate",
  "Army Day": "Festa dell'esercito",
  "Martyrs' Day": "Giorno dei martiri",
  "Heroes' Day": "Giorno degli eroi",
  "National Heroes Day": "Giorno degli eroi nazionali",
  "National Heroes' Day": "Giorno degli eroi nazionali",
  "Emancipation Day": "Giorno dell'emancipazione",
  "Freedom Day": "Giorno della libertà",
  "Statehood Day": "Festa dello Stato",
  "National Flag Day": "Festa della bandiera",
  "Europe Day": "Festa dell'Europa",
  "Africa Day": "Giornata dell'Africa",
  "United Nations Day": "Giornata delle Nazioni Unite",
  "Remembrance Day": "Giorno del ricordo",
  "Memorial Day": "Memorial Day (giorno della memoria)",
  "Armistice Day": "Anniversario dell'armistizio",
  "Veterans Day": "Giorno dei veterani",
  "Thanksgiving Day": "Thanksgiving (Ringraziamento)",
  "Columbus Day": "Columbus Day",
  "Youth Day": "Festa della gioventù",
  "National Youth Day": "Festa della gioventù",
  "Children's Day": "Festa dei bambini",
  "Women's Day": "Festa della donna",
  "International Women's Day": "Festa della donna",
  "Mother's Day": "Festa della mamma",
  "Father's Day": "Festa del papà",
  "Family Day": "Giornata della famiglia",
  "King's Birthday": "Compleanno del re",
  "King's Day": "Festa del re",
  "Midsummer Day": "Festa di mezza estate",
  "Saint Peter and Saint Paul's Day": "Santi Pietro e Paolo",
  "Saints Cyril and Methodius Day": "Santi Cirillo e Metodio",
  "Public Holiday": "Giorno festivo",
  "Substitute Holiday": "Festivo di recupero",
  "Eid al-Fitr": "Fine del Ramadan (Eid al-Fitr)",
  "Eid al-Fitr Holiday": "Fine del Ramadan (Eid al-Fitr)",
  "Eid al-Adha": "Festa del sacrificio (Eid al-Adha)",
  "Eid al-Adha Holiday": "Festa del sacrificio (Eid al-Adha)",
  "Day of Arafah": "Giorno di Arafat",
  "Islamic New Year": "Capodanno islamico",
  "Islamic New Year Day": "Capodanno islamico",
  "Prophet's Birthday": "Nascita del Profeta",
  "Isra' and Mi'raj": "Isra e Miraj",
  "Ashura": "Ashura",
  "Laylat al-Qadr": "Notte del destino (Laylat al-Qadr)",
  "First Day of Ramadan": "Inizio del Ramadan",
  "Nowruz": "Capodanno persiano (Nowruz)",
  "Nowruz Holiday": "Capodanno persiano (Nowruz)",
  "International Nowruz Day": "Capodanno persiano (Nowruz)",
  "Chinese New Year": "Capodanno cinese",
  "Chinese New Year (Spring Festival)": "Capodanno cinese (Festa di primavera)",
  "Chinese New Year's Eve": "Vigilia del Capodanno cinese",
  "Spring Festival": "Festa di primavera",
  "Lunar New Year": "Capodanno lunare",
  "Tomb-Sweeping Day": "Festa di Qingming",
  "Dragon Boat Festival": "Festa delle barche drago",
  "Mid-Autumn Festival": "Festa di metà autunno",
  "Diwali": "Diwali",
  "Holi": "Holi",
  "Vesak Day": "Vesak",
  "Songkran Festival": "Songkran (Capodanno thailandese)",
  "Myanmar New Year": "Capodanno birmano",
  "Lao New Year's Day": "Capodanno laotiano",
  "Khmer New Year's Day": "Capodanno khmer",
  "Water Festival": "Festa dell'acqua",
};

const SUFFIX = /\s*\((observed|estimated|observed, estimated|in lieu)\)/g;

function holidayName(raw: string, lang: "it" | "en"): string {
  return raw
    .split("; ")
    .map((part) => {
      const flags = [...part.matchAll(SUFFIX)].map((m) => m[1]).join(", ");
      const base = part.replace(SUFFIX, "").trim();
      const name = lang === "it" ? (IT[base] ?? base) : base;
      const observed = /observed|in lieu/.test(flags);
      const estimated = /estimated/.test(flags);
      const tags = [observed ? (lang === "it" ? "recupero" : "observed") : "", estimated ? (lang === "it" ? "data stimata" : "estimated date") : ""].filter(Boolean);
      return tags.length ? `${name} (${tags.join(", ")})` : name;
    })
    .filter((v, i, all) => all.indexOf(v) === i)
    .join("; ");
}

/** Festività nazionali del paese nei giorni indicati (date «YYYY-MM-DD»). */
export function holidaysOn(code: string, dates: string[], lang: "it" | "en" = "it"): { date: string; name: string }[] {
  const list = DATA.countries[code];
  if (!list) return [];
  const wanted = new Set(dates);
  return list.filter(([date]) => wanted.has(date)).map(([date, n]) => ({ date, name: holidayName(DATA.names[n], lang) }));
}

/** Periodo di Ramadan (date indicative) che si sovrappone alle date del viaggio, nei paesi a maggioranza musulmana. */
export function ramadanDuring(code: string, from: string, to: string): { start: string; end: string } | null {
  if (!DATA.ramadan.countries.includes(code)) return null;
  const hit = DATA.ramadan.periods.find(([start, end]) => start <= to && end >= from);
  return hit ? { start: hit[0], end: hit[1] } : null;
}

/** true se i dati coprono l'anno (fuori copertura non si segnala nulla). */
export function holidaysCover(date: string): boolean {
  const year = Number(date.slice(0, 4));
  return year >= DATA.years[0] && year <= DATA.years[1];
}
