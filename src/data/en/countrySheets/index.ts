// Schede paese della libreria in inglese (British English): stesse chiavi e stessa struttura dei file italiani
// in src/data/countrySheets. Un paese che manca qui si mostra nella versione italiana.
import type { CountrySheetContent } from "@/lib/countrySheetAi";

const FILES: Record<string, unknown>[] = [];

export const SHEETS_EN = Object.assign({}, ...FILES) as Record<string, CountrySheetContent>;
