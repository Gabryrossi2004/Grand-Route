// Riconosce le domande sui voli in generale («chi vola a Bangkok da Napoli?», «ITA e Air France si possono combinare?»,
// «quanti kg con Emirates?»). Puro, senza rete né AI: gira anche sullo schermo. Le risposte: src/lib/zefiroFlights.ts.
// I voli DENTRO i viaggi dell'agenzia («che volo ha Rossi») restano agli elenchi di sempre (zefiroCommand.ts).
import { airlinesIn } from "@/data/airlines";

export type FlightAsk = "route" | "bags" | "alliance" | "network";

/** Si parla di una pratica, di un problema o di una prenotazione, non di quale volo scegliere. */
const NOT_ADVICE =
  /\b(?:a che ora|che volo ha|con che volo|numero (?:del|di) volo|pnr|preventiv\w*|fattur\w*|pratic(?:a|he)|prenotat\w*|da prenotare|fornitor\w*|cancellat\w*|annullat\w*|perso|persa|perse|smarrit\w*|non (?:e |sono )?arrivat\w*|ritardo|rimbors\w*|scioper\w*|booked|cancel\w*|lost|delayed|invoice\w*|quotes?)\b/;
const FLY = /\b(?:vol[oi]|volare|vola|volano|voliamo|aere[oi]|aere[ae]|compagni[ae]|scal[oi]|rott[ae]|tratt[ae]|flights?|fly|flies|flying|airlines?|stopovers?|layovers?|nonstop)\b/;
const BAG = /\b(?:bagagl\w*|valigi[ae]|trolley|stiva|franchigia|borsa piccola|quant[ie] (?:kg|chil[io])|baggage|luggage|carry on|cabin bags?|hand bags?|checked bags?|how many kg)\b/;
/** «cosa metto in valigia per il Qatar»: è il Paese, non la compagnia. */
const PACKING = /\b(?:in valigia|valigia per|cosa mett\w*|to pack|packing)\b/;
export const ALLIANCE_ASK = /\b(?:star alliance|staralliance|sky ?tea[mn]?|one ?world|alleanz[ae]|alliances?)\b/;
const COMBINE = /\b(?:combin\w*|abbin\w*|insieme|mischi\w*|mescol\w*|unire|unisc\w*|together|mix)\b/;
const NETWORK = /\b(?:dove (?:vola|volano|va|arriva)|da dove (?:vola|volano|parte|partono)|(?:che|quali|le) (?:rotte|tratte|destinazioni)|(?:rotte|tratte|destinazioni) (?:di|da|dall|dalla|dell|della)|da (?:che|quali|quale) (?:citta|aeroport\w+)|where (?:does|do)|(?:which|what) (?:routes|destinations|airports))\b/;
const ADVICE =
  /\b(?:(?:qual[ei]|che) (?:compagni[ae]|vol[oi]|scal[oi]|alternativ\w*)|chi (?:vola|ci vola)|compagni[ae] (?:che|per|dirett\w*|aere[ae])|(?:vol[oi]|collegament[oi]) (?:e |sono )?dirett[oi]|dirett[oi] (?:da|per)|senza scal[oi]|con (?:uno|un|1|due|2) scal[oi]|che scal[oi]|dove (?:fare|faccio|si fa) scalo|consigl\w*|sugger\w*|alternativ\w*|combinazion\w*|soluzion\w*|opzion\w*|come (?:ci )?(?:si )?(?:vol\w+|arriv\w+|va|vado|raggiung\w+|mand\w+)|with which|which (?:airlines?|flights?)|what airlines?|who flies|direct flights?|nonstop|non stop|one stop|recommend\w*|suggest\w*|options?|how (?:do|can|to) .*fly)\b/;
/** Per questo servono i prezzi o gli orari di oggi, che qui non ci sono: si cerca su internet come sempre. */
const LIVE = /\b(?:prezz\w*|cost[ao]|costano|costi|economic\w*|low cost|offert\w*|risparmi\w*|quanto dura|durata|ore di volo|orari[oa]?|cheap\w*|prices?|deals?|how (?:long|much))\b/;

/** La frase va già ripulita con norm(). */
export function flightAsk(phrase: string): FlightAsk | null {
  const said = phrase.replace(/\b(?:al volo|preso al volo)\b/g, " ").replace(/\s+/g, " ").trim(); // «dimmi al volo»: fretta, non aerei
  if (said.split(" ").length < 2 || NOT_ADVICE.test(said)) return null;
  const airlines = airlinesIn(said);
  if (airlines.length && BAG.test(said) && !PACKING.test(said)) return "bags";
  const toSomewhere = /\b(?:per|a|ad|al|alla|alle|in|verso|to|for)\s+(?:(?:il|lo|la|l|i|gli|le|un|una|the) )?[a-z]{3}/.test(said) || /\b(?:da|from)\b.*\b(?:a|per|to)\b/.test(said);
  const route = FLY.test(said) && toSomewhere && !LIVE.test(said) && (ADVICE.test(said) || ALLIANCE_ASK.test(said) || airlines.length > 0 || /^(?:i |the )?(?:voli|flights) (?:da|dal|dall|from|per|to) /.test(said));
  if (airlines.length && NETWORK.test(said)) return "network";
  if (ALLIANCE_ASK.test(said)) return route && /\b(?:per|verso|to)\s+(?:(?:il|la|le|gli|the) )?[a-z]{3}/.test(said) && !COMBINE.test(said) ? "route" : /\b(?:alleanz[ae]|alliances?)\b/.test(said) && !airlines.length && !/\b(?:star|aere\w*|compagni\w*|vol[oi]|airlines?|sky|world)\b/.test(said) ? null : "alliance";
  if (airlines.length >= 2 && COMBINE.test(said)) return "alliance";
  return route ? "route" : null;
}
