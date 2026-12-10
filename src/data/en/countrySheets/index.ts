// Schede paese della libreria in inglese (British English): stesse chiavi e stessa struttura dei file italiani
// in src/data/countrySheets. Un paese che manca qui si mostra nella versione italiana.
import type { CountrySheetContent } from "@/lib/countrySheetAi";
import f_africa_2 from "./africa-2.json";
import f_africa_3 from "./africa-3.json";
import f_africa_4 from "./africa-4.json";
import f_africa_medioriente from "./africa-medioriente.json";
import f_americhe_2 from "./americhe-2.json";
import f_americhe_oceania from "./americhe-oceania.json";
import f_asia_2 from "./asia-2.json";
import f_asia from "./asia.json";
import f_caraibi from "./caraibi.json";
import f_europa_2 from "./europa-2.json";
import f_europa_3 from "./europa-3.json";
import f_europa from "./europa.json";
import f_medioriente_asiacentrale from "./medioriente-asiacentrale.json";
import f_oceania_2 from "./oceania-2.json";

const FILES: Record<string, unknown>[] = [f_africa_2, f_africa_3, f_africa_4, f_africa_medioriente, f_americhe_2, f_americhe_oceania, f_asia_2, f_asia, f_caraibi, f_europa_2, f_europa_3, f_europa, f_medioriente_asiacentrale, f_oceania_2];

export const SHEETS_EN = Object.assign({}, ...FILES) as Record<string, CountrySheetContent>;
