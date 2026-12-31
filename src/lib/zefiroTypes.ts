import type { WebShown } from "@/lib/webAsk";
import type { ContactField } from "@/lib/zefiroCommand";

/** «people»: quando il nome va bene per più persone, si sceglie. «sending» resta qui perché il riquadro si può chiudere durante l'invio. «drafted»: com'era prima delle correzioni, per imparare saluto e chiusura. */
/** «gmail»: l'indirizzo della casella collegata; vuoto se si può collegare; manca se non è disponibile. */
export type MailDraft = { gmail?: string; to: string; subject: string; text: string; people?: { name: string; email: string }[]; unknown?: string; sending?: boolean; problem?: "relink" | "limit" | "no" | "signedOut"; drafted?: { text: string; lang: "it" | "en" } };

// Cosa risponde la barra di Zefiro (tipi condivisi tra server e schermo)
export type PersonCard = {
  id: string;
  type: "client" | "supplier";
  name: string;
  href: string;
  values: Partial<Record<ContactField, string | null>>;
};
export type Choice = { type: "trip" | "client" | "supplier"; label: string; href: string; sub?: string; date?: string | null };
export type ListRow = { label: string; sub?: string; href?: string; tag?: string; tone?: "alert" | "ok" };

export type CommandResult =
  | { kind: "go"; href: string; label: string; day?: number; ai?: boolean }
  | { kind: "people"; field: ContactField | "all" | null; people: PersonCard[]; approx?: boolean }
  | { kind: "choices"; items: Choice[]; day?: number; approx?: boolean }
  // elenco di risultati (viaggi in partenza, scadenze, servizi…)
  | { kind: "list"; title: string; rows: ListRow[]; more?: number; empty?: string }
  // risposta in una frase (e magari qualche riga di appoggio); ai = scritta dall'AI; askWeb = non lo sa: si può provare su internet
  // more = il resto, dietro «Approfondisci»; copy = un testo pronto da copiare e mandare
  | { kind: "answer"; text: string; rows?: ListRow[]; ai?: boolean; href?: string; askWeb?: boolean; more?: string; copy?: string }
  // un'azione che modifica i dati: si esegue solo dopo il consenso
  | { kind: "confirm"; payload: ConfirmPayload; title: string; lines: string[]; confirmLabel: string }
  | { kind: "done"; text: string; href?: string }
  // un'email scritta da Zefiro: si rilegge, si corregge e parte solo premendo Invia
  | { kind: "mail"; mail: MailDraft }
  // un file Word o Excel: parte da solo, il pulsante serve a scaricarlo di nuovo
  | { kind: "file"; label: string; href: string; note?: string }
  // una ricerca su internet: parte quando la risposta appare (ZefiroWeb.tsx); «again» = rifarla anche se c'è già; «near» = c'è una domanda simile già approvata, si sceglie; «exact» = cercare proprio questa
  | { kind: "web"; q: string; again?: boolean; exact?: boolean; near?: string; found?: WebShown; failed?: { why: string; message?: string } }
  // «le mie ricerche»: la cronologia, letta quando appare (RecentSearches.tsx)
  | { kind: "searches" }
  | { kind: "copy"; label: string; path: string; note?: string }
  | { kind: "none"; reason: "noTrip" | "noPerson" | "noMatch" | "dayOutOfRange" | "signedOut" | "error" | "aiLimit" | "aiOff"; days?: number; message?: string };

export type ConfirmPayload =
  | { type: "newClient"; name: string; phone: string | null; email: string | null }
  | { type: "duplicate"; tripId: string }
  | { type: "confirmService"; ids: string[] };
