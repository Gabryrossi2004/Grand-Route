// Un file dato a Zefiro sul computer passa alla pagina di importazione (o alla scheda di un nuovo cliente) senza uscire dal computer: le due finestre del
// programma sono lo stesso sito, quindi lo lasciano e lo riprendono nella memoria del sito (IndexedDB). Si legge una volta sola.

const DB = "zefiro";
const STORE = "file";
const KEY = "ora";
const KEEP = 10 * 60_000; // se nessuno lo riprende, dopo dieci minuti non vale più

/** I file di partenza dell'importazione: elenchi (Excel, CSV) e programmi (Word, PDF, calendario). */
const LIST = /\.(xlsx|xlsm|xls|csv|tsv|txt)$/i;
const PROGRAMME = /\.(docx|doc|pdf|ics)$/i;
/** Passaporti e carte d'identità: foto, o una scansione in PDF. */
const PHOTO = /\.(jpe?g|png|webp)$/i;

export type FileJob = "clients" | "trips" | "document";
export const FILE_ACCEPT = ".docx,.doc,.pdf,.txt,.ics,.xlsx,.xlsm,.xls,.csv,.tsv,.jpg,.jpeg,.png,.webp";

/** Cosa può fare Zefiro con questi file: niente se anche uno solo non lo sa leggere. */
export function jobsFor(names: string[]): FileJob[] {
  // fronte e retro, al massimo quattro foto dello stesso documento
  if (names.length && names.length <= 4 && names.every((n) => PHOTO.test(n))) return ["document"];
  if (!names.length || !names.every((n) => LIST.test(n) || PROGRAMME.test(n))) return [];
  // un elenco va da solo: più file insieme sono programmi di viaggio
  if (names.length > 1) return names.some((n) => LIST.test(n) && !/\.txt$/i.test(n)) ? [] : ["trips"];
  if (/\.pdf$/i.test(names[0])) return ["trips", "document"];
  return LIST.test(names[0]) ? ["clients", "trips"] : ["trips"];
}

export const FILE_HREF: Record<FileJob, string> = {
  clients: "/dashboard/importa?da=zefiro",
  trips: "/dashboard/importa?cosa=viaggi&da=zefiro",
  document: "/dashboard/clients/new?da=zefiro",
};

function open(): Promise<IDBDatabase> {
  return new Promise((done, fail) => {
    const ask = indexedDB.open(DB, 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore(STORE);
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => fail(ask.error);
  });
}

async function run<T>(work: (store: IDBObjectStore) => IDBRequest<T>[]): Promise<T | undefined> {
  const db = await open();
  try {
    return await new Promise((done, fail) => {
      const tx = db.transaction(STORE, "readwrite");
      const [first] = work(tx.objectStore(STORE));
      tx.oncomplete = () => done(first?.result);
      tx.onerror = tx.onabort = () => fail(tx.error);
    });
  } finally {
    db.close();
  }
}

export const leaveFiles = (files: File[]) => run((s) => [s.put({ at: Date.now(), files }, KEY)]);

export async function takeFiles(): Promise<File[]> {
  const left = (await run<unknown>((s) => [s.get(KEY), s.delete(KEY) as IDBRequest<unknown>])) as { at: number; files: File[] } | undefined;
  return left && Date.now() - left.at < KEEP ? left.files : [];
}
