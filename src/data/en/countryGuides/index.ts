// Guide paese della libreria in inglese: stesse chiavi e stessa struttura di src/data/countryGuides.
// Un paese che manca qui usa la guida italiana.
import type { CountryGuide } from "@/data/countryGuides";
import f_guide_africa_2 from "./guide-africa-2.json";
import f_guide_africa_3 from "./guide-africa-3.json";
import f_guide_africa_4 from "./guide-africa-4.json";
import f_guide_africa_medioriente from "./guide-africa-medioriente.json";
import f_guide_americhe_2 from "./guide-americhe-2.json";
import f_guide_americhe_oceania from "./guide-americhe-oceania.json";
import f_guide_asia_2 from "./guide-asia-2.json";
import f_guide_asia from "./guide-asia.json";
import f_guide_caraibi from "./guide-caraibi.json";
import f_guide_europa_2 from "./guide-europa-2.json";
import f_guide_europa_3 from "./guide-europa-3.json";
import f_guide_europa from "./guide-europa.json";
import f_guide_medioriente_asiacentrale from "./guide-medioriente-asiacentrale.json";
import f_guide_oceania_2 from "./guide-oceania-2.json";

const FILES: Record<string, unknown>[] = [f_guide_africa_2, f_guide_africa_3, f_guide_africa_4, f_guide_africa_medioriente, f_guide_americhe_2, f_guide_americhe_oceania, f_guide_asia_2, f_guide_asia, f_guide_caraibi, f_guide_europa_2, f_guide_europa_3, f_guide_europa, f_guide_medioriente_asiacentrale, f_guide_oceania_2];

export const COUNTRY_GUIDES_EN = Object.assign({}, ...FILES) as Record<string, CountryGuide>;
