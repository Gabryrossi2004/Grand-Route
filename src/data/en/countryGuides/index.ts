// Guide paese della libreria in inglese: stesse chiavi e stessa struttura di src/data/countryGuides.
// Un paese che manca qui usa la guida italiana.
import type { CountryGuide } from "@/data/countryGuides";

const FILES: Record<string, unknown>[] = [];

export const COUNTRY_GUIDES_EN = Object.assign({}, ...FILES) as Record<string, CountryGuide>;
