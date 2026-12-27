// Legge la risposta di un fornitore a una riconferma, senza AI.
// Regola di fondo: «confermato» esce solo se TUTTA la risposta è una conferma chiara. Basta una parola che non
// riconosciamo, una domanda, un numero o un giorno, e la risposta resta da leggere all'agenzia: segnare confermato
// un servizio che non lo è fa perdere un transfer al cliente, il contrario costa solo una lettura.
// Controlli: scripts/check-reconfirm.ts (dentro «npm run prove:regole»).

export type ReplyOutcome = "confermato" | "da_leggere" | "automatica";

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`´]/g, "'");

// ── Pulizia del testo ───────────────────────────────────────────────────────

/** Testo leggibile di un'email che arriva solo in HTML. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script|head|title)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<blockquote\b[\s\S]*$/i, " ")
    .replace(/<div[^>]+class="?[^">]*gmail_quote[\s\S]*$/i, " ")
    .replace(/\s*\n\s*/g, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/gi, "'")
    .replace(/&([aeiou])(grave|acute|circ|uml);/gi, "$1")
    .replace(/&amp;/gi, "&")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Dove comincia il messaggio a cui il fornitore risponde (lo ricopiano quasi tutti i programmi di posta)
const QUOTE_START = [
  /^\s*>/,
  /^\s*-{2,}\s*(messaggio originale|messaggio inoltrato|original message|forwarded message|mensaje original|message d'origine|ursprungliche nachricht|mensagem original)/,
  /^\s*_{8,}\s*$/,
  /^\s*(il|on|el|le|am|em)\b.{4,200}(ha scritto|wrote|escribio|a ecrit|schrieb|escreveu)\s*:?\s*$/,
  /^\s*\*?(da|from|de|von)\s*:\*?\s.*(@|<|grand route)/,
];

/** Solo quello che ha scritto il fornitore: via il messaggio a cui risponde. */
export function ownWords(text: string): string {
  const lines = text.replace(/\r/g, "").replace(/[\u200b\u200e\u200f\ufeff]/g, "").split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    // «Il giorno … <indirizzo> / ha scritto:» spesso va a capo a metà
    const two = plain(`${lines[i]} ${lines[i + 1] ?? ""}`).trim();
    if (QUOTE_START.some((re) => re.test(plain(lines[i]))) || QUOTE_START[3].test(two)) break;
    out.push(lines[i]);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// ── Risposte automatiche ────────────────────────────────────────────────────

const AUTO_SUBJECT =
  /\b(out of office|automatic reply|auto(matic)?[- ]?reply|autoreply|risposta automatica|fuori ufficio|assente dall'ufficio|respuesta automatica|fuera de la oficina|reponse automatique|absence du bureau|automatische antwort|abwesenheit\w*|resposta automatica|undeliver\w*|delivery (status|failure)\w*|mancata consegna|mail delivery)\b/;

export function isAutomatic(subject: string, headers: Record<string, unknown>, from: string): boolean {
  const h = Object.fromEntries(Object.entries(headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v ?? "").toLowerCase()]));
  if (h["auto-submitted"] && h["auto-submitted"].trim() !== "no") return true;
  if (h["x-autoreply"] || h["x-autorespond"] || /auto_reply|bulk|junk/.test(h["precedence"] ?? "")) return true;
  if (/^(mailer-daemon|postmaster)@/i.test(from)) return true;
  return AUTO_SUBJECT.test(plain(subject));
}

// ── Lettura ─────────────────────────────────────────────────────────────────

// Parole che da sole bastano a lasciare la risposta all'agenzia, ovunque siano (anche nella firma)
const DOUBT =
  /\b(non|no|not|nicht|kein\w*|nao|pas|ne|sin|senza|without|ohne|sans|cannot|can't|don't|won't|isn't|unable|ma|pero|tuttavia|but|however|although|except|tranne|salvo|eccetto|aber|jedoch|mais|cependant|excepto|sauf|ausser|invece|instead|anziche|se|if|unless|purche|solo|only|soltanto|parzial\w*|partial\w*|annull\w*|cancel\w*|storn\w*|disdett\w*|disdic\w*|cambi\w*|chang\w*|modific\w*|modify|spost\w*|anticip\w*|posticip\w*|postpon\w*|ritard\w*|delay\w*|verspat\w*|retard\w*|retras\w*|problem\w*|purtroppo|unfortunately|leider|malheureusement|lamentablemente|infelizmente|attenzione|attention|warning|overbook\w*|pieno|full|sold|esaurit\w*|complet[oa]s?|indisponibil\w*|unavailable|attesa|waiting|pending|sospes\w*|verific\w*|controll\w*|check\w*|sapere|appena|asap|presto|soon|dopo|later|provvisori\w*|provisional\w*|ricevut[oa]|received|ricezione|receipt|manca\w*|missing|serve|servono|need\w*|urgent\w*|inoltr\w*|forward\w*|sbagliat\w*|wrong|error\w*|scus\w*|sorry|spiacent\w*|dispiace)\b/;

// Frasi di conferma, dalla più lunga alla più corta (si tolgono in quest'ordine)
const CONFIRM = [
  "tutto confermato", "tutti confermati", "tutto riconfermato", "tutti riconfermati", "tutto ok", "tutto a posto", "tutto in ordine", "confermo tutto", "riconfermo tutto",
  "confermiamo tutto", "riconfermiamo tutto", "vi confermiamo", "vi riconfermiamo", "le confermiamo", "ti confermo", "vi confermo", "le confermo", "va bene", "e confermato", "sono confermati",
  "riconfermato", "riconfermati", "riconfermata", "riconfermate", "riconfermo", "riconfermiamo", "confermato", "confermati", "confermata", "confermate", "confermo", "confermiamo", "ok", "okay", "d'accordo",
  "all confirmed", "everything is confirmed", "everything confirmed", "all is confirmed", "all good", "all set", "we confirm", "i confirm", "we reconfirm", "i reconfirm", "we hereby confirm",
  "is confirmed", "are confirmed", "it's confirmed", "confirmed", "reconfirmed", "confirm", "reconfirm",
  "todo confirmado", "todo ok", "todo en orden", "confirmamos", "reconfirmamos", "confirmo", "reconfirmo", "confirmado", "confirmados", "confirmada", "confirmadas", "reconfirmado", "reconfirmados", "de acuerdo", "vale",
  "tout est confirme", "tout est ok", "nous confirmons", "nous reconfirmons", "nous vous confirmons", "je confirme", "je vous confirme", "je reconfirme", "confirme", "confirmes", "confirmee", "confirmees", "c'est confirme", "d'accord",
  "alles bestatigt", "alles ok", "alles in ordnung", "wir bestatigen", "ich bestatige", "hiermit bestatigen wir", "hiermit bestatige ich", "bestatigt", "in ordnung",
  "tudo confirmado", "tudo ok", "tudo certo",
].sort((a, b) => b.length - a.length);

// Saluti e parole di contorno: ammesse, ma da sole non confermano niente
const FILLER = [
  "buongiorno", "buon giorno", "buonasera", "buona sera", "buon pomeriggio", "buondi", "salve", "ciao", "gentili", "gentile", "spettabile", "spett le", "cari", "care", "caro", "cara", "colleghi", "tutti", "a tutti", "a voi", "a te", "a lei",
  "hello", "hi", "hey", "dear", "all", "team", "sir", "madam", "good morning", "good afternoon", "good evening", "good day", "there", "colleagues", "partner", "partners",
  "hola", "buenos dias", "buenas tardes", "buenas noches", "estimados", "estimado", "estimada", "bonjour", "bonsoir", "cher", "chere", "chers", "hallo", "guten tag", "guten morgen", "guten abend", "sehr geehrte damen und herren", "liebe", "lieber", "ola", "bom dia", "boa tarde", "boa noite",
  "grazie mille", "molte grazie", "grazie", "mille", "thank you very much", "thank you", "thanks a lot", "many thanks", "thanks", "gracias", "muchas gracias", "merci beaucoup", "merci", "vielen dank", "danke schon", "danke", "obrigado", "obrigada",
  "si", "yes", "oui", "ja", "sim", "perfetto", "perfect", "perfecto", "parfait", "perfekt", "perfeito", "benissimo", "bene", "great", "certo", "certamente", "of course", "sure", "ottimo", "volentieri", "con piacere", "with pleasure",
  "i servizi", "il servizio", "i seguenti servizi", "i vostri servizi", "servizi", "servizio", "la prenotazione", "le prenotazioni", "la riconferma", "tutti i", "tutto", "tutte", "quanto sotto", "quanto richiesto", "come da vostra richiesta", "come da richiesta", "come richiesto", "come sotto", "sotto elencati", "elencati", "in oggetto", "sotto", "come da programma",
  "the services", "the service", "the following services", "the following", "your services", "your booking", "your bookings", "the booking", "the bookings", "the above", "above", "below", "as requested", "as per your request", "as per below", "services", "service", "everything", "both", "hereby",
  "los servicios", "el servicio", "todos", "todo", "servicios", "servicio", "abajo", "les services", "le service", "ci dessous", "tous", "tout", "die leistungen", "alle", "alles", "os servicos", "o servico", "todos os servicos", "servicos", "tudo",
  "e", "and", "y", "et", "und", "con la presente", "con", "la presente", "per", "for", "you", "your email", "la mail", "l'email", "della mail", "per la mail", "per l'email", "pure", "anche", "da parte nostra", "from our side", "on our side", "nostra", "please", "prego",
].sort((a, b) => b.length - a.length);

// Da qui in poi è firma: nome, ruolo, telefono, indirizzo (restano validi solo i dubbi di DOUBT)
const CLOSING =
  /^(-- ?$|(un |i |con i )?(cordiali|distinti|migliori|cari|tanti) saluti\b|(un )?(caro |cordiale )?saluto\b|saluti\b|cordialmente\b|cordialita\b|a presto\b|buon (lavoro|pomeriggio|weekend|fine settimana)\b|buona (giornata|serata|domenica)\b|(best|kind|warm|kindest|warmest) (regards|wishes)\b|regards\b|best\b|sincerely\b|yours (faithfully|sincerely|truly)\b|cheers\b|have a (nice|great|good) (day|evening|weekend)\b|saludos\b|un saludo\b|atentamente\b|cordialement\b|bien cordialement\b|salutations\b|mit freundlichen grussen\b|(viele|beste|liebe|freundliche) grusse\b|mfg\b|cumprimentos\b|atenciosamente\b|(sent|inviato|envoye|enviado|gesendet) (from|da|dal|depuis|desde|von) )/;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const strip = (s: string, words: string[]) => words.reduce((acc, w) => acc.replace(new RegExp(`(^|[^a-z0-9'])${esc(w)}(?![a-z0-9'])`, "g"), "$1 "), s);
const YES_EMOJI = /(👍|👌|✅|✔️?|☑️?)[\u{1f3fb}-\u{1f3ff}]?/gu;

/**
 * @param text corpo dell'email (anche con il messaggio originale sotto)
 * @param names nomi che possono comparire nei saluti: agenzia, fornitore («Buongiorno Viaggi Alfa, confermato»)
 */
export function readReply(text: string, names: string[] = []): ReplyOutcome {
  const own = plain(ownWords(text)).slice(0, 4000);
  if (!own) return "da_leggere";

  // «Confermato. Cordiali saluti, Mario» su una riga sola: i saluti finali vanno a capo, così comincia la firma
  const lines = own.replace(/([.,!;]) +/g, (m, p, at: number) => (CLOSING.test(own.slice(at + m.length)) ? `${p}\n` : m)).split("\n").map((l) => l.replace(/\*|_/g, "").trim()).filter(Boolean);
  const cut = lines.findIndex((l) => CLOSING.test(l));
  const body = cut < 0 ? lines : lines.slice(0, cut);
  const signature = cut < 0 ? [] : lines.slice(cut);

  const all = body.join("\n");
  if (/[?¿]/.test(own) || /\d/.test(all) || DOUBT.test(all)) return "da_leggere";
  // nella firma nomi e indirizzi sono liberi, ma una frase intera («…, ma il transfer parte prima») no
  if (signature.some((l) => DOUBT.test(l) || l.split(/\s+/).length > 14) || signature.length > 14) return "da_leggere";

  const known = names.map((n) => plain(n).trim()).filter((n) => n.length > 1);
  const withoutEmoji = all.replace(YES_EMOJI, " ");
  const base = strip(` ${withoutEmoji.replace(/[.,;:!()"«»“”…\-–—/\n]+/g, " ").replace(/\s+/g, " ")} `, known);
  const rest = strip(base, CONFIRM);
  if (rest === base && withoutEmoji === all) return "da_leggere"; // nessuna conferma

  const left = strip(rest.replace(/\s+/g, " "), FILLER).replace(/[^a-z0-9]+/g, " ").trim();
  return left ? "da_leggere" : "confermato";
}

/** Chi risponde è chi ha ricevuto la richiesta: stesso indirizzo, o stesso dominio se è quello di un'azienda. */
export function sameSender(from: string, asked: string): boolean {
  const a = from.trim().toLowerCase();
  const b = asked.trim().toLowerCase();
  if (a === b) return true;
  const domain = b.split("@")[1] ?? "";
  const shared = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|gmx|web|libero|virgilio|tin|alice|tim|tiscali|fastwebnet|inwind|iol|email|mail|proton|protonmail|qq|163|126|yandex|orange|wanadoo|free|laposte|t-online|pec|legalmail|arubapec)\./;
  return !!domain && !shared.test(domain) && a.split("@")[1] === domain;
}
