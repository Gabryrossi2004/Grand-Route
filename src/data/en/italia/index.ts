// Guida Italia della libreria in inglese: stesse chiavi e stessa struttura di src/data/italia.
// Una regione che manca qui si mostra in italiano.
import type { ItalyRegion } from "@/lib/italyLibrary";
import f_centro from "./centro.json";
import f_isole from "./isole.json";
import f_nord_est from "./nord-est.json";
import f_nord_ovest from "./nord-ovest.json";
import f_sud from "./sud.json";

const FILES: Record<string, unknown>[] = [f_centro, f_isole, f_nord_est, f_nord_ovest, f_sud];

export const ITALY_REGIONS_EN = Object.assign({}, ...FILES) as Record<string, ItalyRegion>;
