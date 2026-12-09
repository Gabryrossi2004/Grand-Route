import { getProLang } from "@/lib/i18n/server";

// Lingua in cui Zefiro scrive per chi usa il gestionale in inglese.
// Le istruzioni dei prompt sono in italiano e spesso dicono «in italiano»: questa nota, messa in fondo, ha la precedenza.
export const ENGLISH_AI_NOTE =
  "LINGUA (ha la precedenza su ogni altra indicazione di lingua): l'agenzia usa Grand Route in inglese. " +
  "Scrivi in inglese britannico (British English: colour, programme, travelling) tutti i testi che produci: titoli, descrizioni, note, " +
  "domande all'agente, riassunti e messaggi, anche dove le istruzioni o i campi dicono «in italiano». " +
  "Lascia come sono nomi propri, nomi di luoghi e testi citati alla lettera.";

/** La nota di lingua per l'utente corrente ("" se usa il gestionale in italiano). */
export async function aiLanguageNote(): Promise<string> {
  return (await getProLang()) === "en" ? ENGLISH_AI_NOTE : "";
}
