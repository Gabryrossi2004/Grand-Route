// Come scrive un agente di fretta: «veloce: 2 pax 7 nt bb x Creta pls, cliente davanti». Qui si tolgono i giri di parole e si
// sciolgono le abbreviazioni, prima di cercare di capire la richiesta (file delle 1000 domande di Gabriele, 31/12/2026).
// Puro e senza AI. Il testo resta quello scritto: maiuscole e nomi non si toccano.

// Prima della richiesta
const BEFORE =
  /^(?:(?:ehi|ciao|hey|zefiro|allora|senti|scusa(?:mi)?(?: la fretta)?|ho bisogno subito|mi serve subito|(?:dimmi )?al volo|dimmi veloce|veloce(?:mente)?|urgent(?:e|issimo)|subito|di corsa|(?:il |la |ho (?:il |la )?)?cliente (?:(?:mi )?aspetta|in linea|al telefono)|ho il cliente davanti)(?=[\s,:;.!-]|$)[\s,:;.!-]*)+/i;
// Dopo la richiesta. «cliente davanti» solo in fondo: «cliente davanti a me vuole il Messico» è la richiesta
const AFTER =
  /[\s,.;:!-]*(?:\b(?:grazie(?: mille)?|graz|pls|plz|please|per favore|per piacere|asap|boh|(?:il |la )?cliente (?:davanti|aspetta|in linea|al telefono)|ho il cliente davanti|(?:nn|non) ho tempo|sono di corsa|rispondi (?:breve|veloce|subito)|risposta (?:breve|veloce)|in breve|e urgente|urgente|subito)|(?<=\s)[.!?]+)\s*([.!?]*)\s*$/i;

const SHORT: [RegExp, string][] = [
  [/\bnn\b/gi, "non"],
  [/\bke\b/gi, "che"],
  [/\bki\b/gi, "chi"],
  [/\bdv\b/gi, "dove"],
  [/\bqnd\b/gi, "quando"],
  [/\bqnt([oaie])?\b/gi, "quant$1"],
  [/\bqst([oaie])\b/gi, "quest$1"],
  [/\bcmq\b/gi, "comunque"],
  [/(?<![\wà-ÿ])x(?:k|ch)[eéè](?![\wà-ÿ])/gi, "perché"],
  [/(?<=\d)\s*gg\b/gi, " giorni"],
  [/\bgg\b/gi, "giorni"],
  [/(?<=\d)\s*nt+\b/gi, " notti"],
  [/(?<=\d)\s*(?:pax|pp)\b/gi, " persone"],
  [/\bpax\b/gi, "persone"],
  [/\bcpl\b/gi, "coppia"],
  [/\bfam\b\.?/gi, "famiglia"],
  [/\bbimbi\b/gi, "bambini"],
  [/\bprev\b\.?(?=\s|$)/gi, "preventivo"],
  [/\bitin\b\.?(?=\s|$)/gi, "itinerario"],
  [/\bpren\b\.?(?=\s|$)/gi, "prenotazione"],
  [/\bmsg\b/gi, "messaggio"],
  [/\bdep\b\.?(?=\s+[a-zà-ÿ])/gi, "partenza da"],
  [/\badv\b/gi, "agenzia"],
  // «x» vuol dire «per» solo tra due parole: «hotel x famiglia» sì, «2 x 3» no
  [/(?<=[a-zà-ÿ?!,.]\s+)x(?=\s+[a-zà-ÿ0-9])/gi, "per"],
  [/^x(?=\s+[a-zà-ÿ])/i, "per"],
];

const HURRY = /\b(?:veloc[ei]|velocemente|urgent\w*|al volo|subito|pls|asap|nn ho tempo|non ho tempo|di corsa|rispondi (?:breve|veloce)|in breve|(?:20|30|10) secondi|cliente (?:davanti|(?:mi )?aspetta|in linea|al telefono))\b/i;

/** Ha fretta: prima la risposta breve, il resto dietro «Approfondisci». */
export const inHurry = (text: string) => HURRY.test(text);

/** La richiesta senza saluti, fretta e abbreviazioni. Se non c'è niente da togliere restituisce lo stesso testo. */
export function spoken(text: string): string {
  const said = text.replace(/\s+/g, " ").trim();
  let out = said;
  const rest = out.replace(BEFORE, "").trim();
  if (rest.split(" ").length >= 2) out = rest;
  // una coda alla volta («… pls cliente davanti»), senza mai restare con una parola sola
  for (let i = 0; i < 6; i++) {
    const next = out.replace(AFTER, "$1").trim();
    if (next === out || next.split(" ").length < 2) break;
    out = next;
  }
  for (const [short, long] of SHORT) out = out.replace(short, long);
  return out.replace(/\s+/g, " ").trim();
}
