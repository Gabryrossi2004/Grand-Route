// Zefiro impara da chi lo usa, senza AI e senza dati personali (richiesta di Gabriele, 30/12/2026).
//  · frasi: non ha capito «roba di Rossi», poi si è scritto «viaggio Rossi» → «roba di …» vuol dire «viaggio …»
//  · abitudini: gli elenchi chiesti più spesso, solo se la frase è fatta di parole che Zefiro conosce già
//  · email: il saluto e la chiusura che si usano, scelti da un elenco di parole
// Al posto dei nomi resta SLOT. Numeri e indirizzi non si salvano mai (lo vieta anche il database, 0118).
// Puro: gira nel browser (propone) e sul server (ricontrolla prima di salvare). Regole: docs/ZEFIRO-IMPARA.md.
import { isFiller, isKnownWord, norm, parseCommand } from "./zefiroCommand";
import { parseMail } from "./zefiroMail";
import type { CommandResult } from "./zefiroTypes";

export const SLOT = "…";
export type Phrase = { when: string; means: string };
export type MailStyle = { hello?: string; bye?: string };
export type MailLang = "it" | "en";
/** «share»: mandare a Grand Route le frasi non capite, senza nomi. «ask» finché la persona non ha scelto. */
export type Learned = { on: boolean; share: "on" | "off" | "new"; phrases: Phrase[]; habits: string[] };
export type MailStyles = Partial<Record<MailLang, MailStyle>>;
export const NOTHING_LEARNED: Learned = { on: false, share: "off", phrases: [], habits: [] };
/** Un elenco diventa un'abitudine dopo averlo chiesto queste volte. */
export const HABIT_MIN = 3;
export const HABITS_SHOWN = 3;

const MAX = 80;
const words = (text: string) => norm(text).split(" ").filter(Boolean);
const parts = (text: string) => text.split(SLOT).map((side) => words(side));
const UNSAFE = /[0-9@]/;

// Nomi e cognomi diffusi, compresi quelli che sono anche parole («costa», «leone»): una frase che ne contiene uno non si salva,
// nemmeno se la persona non è tra i clienti
export const NAMES = new Set(
  ("mario luigi giuseppe giovanni antonio francesco paolo marco andrea luca matteo alessandro stefano roberto davide simone giorgio carlo pietro gabriele daniele michele fabio claudio enrico riccardo lorenzo tommaso filippo emanuele salvatore vincenzo angelo bruno sergio massimo alberto federico nicola gianni franco maurizio " +
    "maria anna giulia francesca chiara sara laura elena martina valentina alessia silvia paola federica giorgia elisa lucia rosa teresa angela giovanna patrizia barbara cristina monica simona daniela roberta claudia marta alice sofia beatrice caterina ilaria serena raffaella " +
    "john james robert michael william david richard thomas mark paul peter george mary jennifer linda susan sarah karen emma olivia jane kate lucy " +
    "rossi russo ferrari esposito bianchi romano colombo ricci marino greco bruno gallo conti costa giordano mancini rizzo lombardi moretti barbieri fontana santoro mariani rinaldi caruso ferrara galli martini leone longo gentile martinelli vitale smith johnson brown taylor " +
    "bianco neri verdi grassi monti valle fiore fiori serra villa riva sala testa palma pace santi volpe lupo gatti basile bellini fabbri fabbro ferro ferri guerra guerrieri marchetti messina palumbo pellegrini pellegrino sartori sarti parisi piras silvestri sorrentino battaglia montanari benedetti farina donati cattaneo bernardi caputo amato orlando giuliani milani grasso morelli moro gentili poli croce campo campi rocca torre torri ponte ponti stella luna sole viola margherita gioia speranza vittoria aurora luce mare fonte piazza chiesa vescovo papa re conte principe barone cavallo cavalli colomba passero falco aquila rosso azzurro king young white black green hill wood baker cook walker hall price bell day rose grace hope joy may june april summer").split(" "),
);

/** Le parole che Zefiro non conosce: il server controlla che non siano nomi di clienti o fornitori. */
export const unknownWords = (text: string) => parts(text).flat().filter((w) => !isKnownWord(w));

/** Va bene da salvare? Vale per ciò che arriva dal browser, che non è mai detto sia quello che ha proposto il sito. */
export function isPhrase({ when, means }: Phrase): boolean {
  const slots = when.split(SLOT).length - 1;
  if (!when.trim() || !means.trim() || when.length > MAX || means.length > MAX || UNSAFE.test(when + means)) return false;
  if (slots > 1 || means.split(SLOT).length - 1 !== slots) return false;
  // resta qualcosa oltre al nome, il significato è fatto solo di parole note, e nella frase non ci sono nomi comuni
  return parts(when).flat().some((w) => !isFiller(w)) && parts(means).flat().some((w) => isKnownWord(w)) && !unknownWords(means).length && !parts(when).flat().some((w) => NAMES.has(w)) && norm(when) !== norm(means);
}

/** Da una frase non capita e da quella giusta scritta subito dopo. Null se non c'è una regola sicura da ricavare. */
export function learnPhrase(failed: string, meant: string): Phrase | null {
  if (parseMail(failed) || parseMail(meant)) return null;
  const a = words(failed);
  const b = words(meant);
  const first = b.findIndex((w) => !isKnownWord(w));
  if (first < 0) {
    const phrase = { when: a.join(" "), means: b.join(" ") };
    return isPhrase(phrase) ? phrase : null;
  }
  // il nome: dalla prima all'ultima parola sconosciuta («della valle» compreso), uguale in tutte e due le frasi
  const last = b.findLastIndex((w) => !isKnownWord(w));
  const name = b.slice(first, last + 1);
  const at = a.findIndex((_, i) => name.every((w, k) => a[i + k] === w));
  if (at < 0) return null;
  const phrase = {
    when: [...a.slice(0, at), SLOT, ...a.slice(at + name.length)].join(" "),
    means: [...b.slice(0, first), SLOT, ...b.slice(last + 1)].join(" "),
  };
  return isPhrase(phrase) ? phrase : null;
}

const bare = (list: string[]) => list.filter((w) => !isFiller(w));
const same = (a: string[], b: string[]) => a.length === b.length && a.every((w, i) => w === b[i]);

/** Riscrive la frase come Zefiro la capisce, se l'ha imparata. Null se non c'entra. */
export function applyPhrases(text: string, phrases: Phrase[]): string | null {
  if (!phrases.length || parseMail(text)) return null;
  const said = words(text);
  for (const { when, means } of phrases) {
    if (!when.includes(SLOT)) {
      if (same(bare(said), bare(words(when)))) return means;
      continue;
    }
    const [before, after] = parts(when).map(bare);
    const left = bare(said);
    if (left.length <= before.length + after.length) continue;
    if (!same(left.slice(0, before.length), before) || !same(left.slice(left.length - after.length), after)) continue;
    return means.replace(SLOT, left.slice(before.length, left.length - after.length).join(" "));
  }
  return null;
}

/** Non ha trovato quello che si voleva. «Con l'AI» conta: imparando la frase, la prossima volta non serve. */
export function missed(result: CommandResult): "yes" | "ai" | null {
  if (result.kind === "none") return ["noTrip", "noPerson", "noMatch", "aiOff", "aiLimit"].includes(result.reason) ? "yes" : null;
  if (result.kind === "choices" || result.kind === "people") return result.approx ? "yes" : null;
  return (result.kind === "answer" || result.kind === "go") && result.ai ? "ai" : null;
}

/** Da proporre dopo una frase non capita. Senza un nome in comune le due frasi possono non c'entrare niente: allora serve un comando preciso. */
export function lessonFrom(failed: { text: string; ai: boolean }, meant: string): Phrase | null {
  const kind = parseCommand(meant).kind;
  if (["empty", "help", "ai", "web", "mail", "newTripAi", "trade"].includes(kind)) return null;
  const phrase = learnPhrase(failed.text, meant);
  if (!phrase || phrase.when.includes(SLOT)) return phrase;
  return !failed.ai && ["page", "query", "excel"].includes(kind) ? phrase : null;
}

/** Un elenco senza nomi («pagamenti scaduti»): la chiave dice quale, la frase è come la scrive la persona. */
export function habitOf(text: string): { key: string; say: string } | null {
  const list = words(text);
  const say = text.replace(/\s+/g, " ").trim();
  if (!list.length || say.length > MAX || UNSAFE.test(say) || list.some((w) => !isKnownWord(w))) return null;
  const intent = parseCommand(text);
  if (intent.kind === "excel" && intent.list) return { key: `excel:${intent.list}`, say };
  if (intent.kind !== "query" || intent.tripQuery || intent.q === "tripFact" || intent.q === "tripActs") return null;
  return { key: ["query", intent.q, intent.period, intent.quotes, intent.docs, intent.direction].filter(Boolean).join(":"), say };
}

// ——— Saluto e chiusura delle email ———
const HELLO = new Set("buongiorno buonasera salve ciao gentile gentili gentilissimo gentilissima gentilissimi egregio egregia egregi spett spettabile caro cara cari a tutti tutte sig sigra signor signora signori hello hi dear good morning afternoon evening all everyone".split(" "));
const BYE = new Set(
  ("un cordiale cordiali saluto saluti distinti cordialmente grazie mille a presto buona giornata serata settimana buon lavoro weekend i migliori con in attesa di un vostro suo tuo gentile riscontro resto rimango disposizione porgo la ringrazio vi ti e " +
    "kind best warm regards sincerely yours many thanks thank you have a nice good day looking forward to hearing from and").split(" "),
);
const clean = (line: string) => line.replace(/\s+/g, " ").replace(/[\s,;.!]+$/, "").trim();

function helloOf(line: string): string | null {
  const said = clean(line).split(" ");
  const at = said.findIndex((w) => !HELLO.has(norm(w)));
  if (at === 0 || !said[0]) return null;
  return at < 0 ? said.join(" ") : `${said.slice(0, at).join(" ")} ${SLOT}`;
}
const byeOf = (line: string): string | null => {
  const list = words(line);
  return list.length > 0 && list.length <= 9 && list.every((w) => BYE.has(w)) ? clean(line) : null;
};

/** Si può salvare come saluto o chiusura? Solo parole dell'elenco, mai un nome. */
export function isMailStyle(part: keyof MailStyle, text: string): boolean {
  if (text.length > MAX || UNSAFE.test(text)) return false;
  return part === "hello" ? helloOf(text.replace(SLOT, "x")) === text : byeOf(text) === text;
}

/** Cosa ha cambiato chi scrive nel saluto e nella chiusura proposti da Zefiro. */
export function mailStyleOf(proposed: string, sent: string): MailStyle {
  const read = (text: string) => {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    return { hello: lines[0] ? helloOf(lines[0]) : null, bye: lines.slice(1).findLast((l) => byeOf(l)) };
  };
  const before = read(proposed);
  const after = read(sent);
  const bye = after.bye && byeOf(after.bye);
  return {
    ...(after.hello && after.hello !== before.hello ? { hello: after.hello } : {}),
    ...(bye && bye !== (before.bye && byeOf(before.bye)) ? { bye } : {}),
  };
}

// ——— Frasi non capite, da chi ha accettato di condividerle: restano solo le parole comuni ———
/** «fammi vedere la roba di Kowalski 2027» → «fammi vedere la roba di …». Null se non resta abbastanza per capire. */
export function anonymous(text: string, common: ReadonlySet<string>, people: ReadonlySet<string> = new Set()): string | null {
  if (parseMail(text)) return null; // il testo di un'email non parte mai
  const kept = words(text.replace(/\S*@\S*/g, " 0 ")).map((w) => (!UNSAFE.test(w) && !NAMES.has(w) && !people.has(w) && (isKnownWord(w) || common.has(w)) ? w : SLOT));
  const say = kept.filter((w, i) => w !== SLOT || kept[i - 1] !== SLOT).join(" ");
  const left = kept.filter((w) => w !== SLOT && !isFiller(w));
  return left.length && kept.length >= 2 && say.length <= MAX ? say : null;
}
