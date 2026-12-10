// Guida Italia della libreria in inglese: stesse chiavi e stessa struttura di src/data/italia.
// Una regione che manca qui si mostra in italiano.
import type { ItalyRegion } from "@/lib/italyLibrary";

const FILES: Record<string, unknown>[] = [];

export const ITALY_REGIONS_EN = Object.assign({}, ...FILES) as Record<string, ItalyRegion>;
