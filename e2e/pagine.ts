import { CLIENTE, PREVENTIVO_RAPIDO, VIAGGIO, VIAGGIO_VIAGGIATORE, type Utente } from "./utenti";

// Tutte le pagine del sito, aperte con chi le usa davvero. Una pagina nuova va aggiunta qui (o in SENZA_PROVA con il motivo):
// la prova «ogni pagina del sito è nell'elenco» lo ricorda.
export const PAGINE: Record<Utente | "visitatore", string[]> = {
  visitatore: ["/", "/professionisti", "/clienti", "/signup", "/signup?tipo=agenzia", "/login", "/client/login", "/client/signup", "/viaggiatore/login", "/viaggiatore/signup", "/forgot-password", "/privacy", "/termini", "/t/giappone-test", "/scheda/scheda-giappone-di-prova", "/scheda/scheda-siria-di-prova", "/scheda/scheda-thailandia-di-prova", "/r/a1b2c3d4e5f6"],
  agenzia: [
    "/dashboard", "/dashboard/trips", "/dashboard/trips/new", "/dashboard/preventivi", "/dashboard/preventivi/rapidi", `/dashboard/preventivi/rapidi/${PREVENTIVO_RAPIDO}`, `/dashboard/trips/${VIAGGIO}`, `/trips/${VIAGGIO}/preview`,
    "/dashboard/clients", "/dashboard/clients/new", `/dashboard/clients/${CLIENTE}`, `/dashboard/clients/${CLIENTE}/preview`, `/dashboard/clients/${CLIENTE}/preview/trips/${VIAGGIO}`,
    "/dashboard/importa", "/dashboard/importa?cosa=viaggi", "/dashboard/calendar", "/dashboard/operativo", "/dashboard/suppliers", "/dashboard/library", "/dashboard/mappamondo",
    "/dashboard/messages", "/dashboard/posta", "/dashboard/posta/nuovo", "/dashboard/ordini", "/dashboard/community", "/dashboard/community/groups",
    "/dashboard/statistiche", "/dashboard/statistiche/vantaggi",
    "/dashboard/settings", "/dashboard/settings/guida", "/dashboard/settings/personalizza", "/dashboard/settings/vantaggi", "/dashboard/settings/viaggiatori", "/dashboard/settings/zefiro",
    "/dashboard/team", "/dashboard/interni", "/dashboard/invita", "/dashboard/domande", "/dashboard/registro", "/dashboard/sconto", "/dashboard/in-arrivo", "/dashboard/squadra",
    "/dashboard/admin", "/dashboard/admin/ai-rules", "/dashboard/admin/attivita", "/dashboard/admin/domande", "/dashboard/admin/eliminazioni", "/dashboard/admin/inviti",
    "/dashboard/admin/registro", "/dashboard/admin/rete", "/dashboard/admin/segnalazioni", "/dashboard/admin/utenti",
    "/sicurezza", "/rete", "/rete/agenda", "/rete/documenti", "/rete/statistiche",
  ],
  agenzia2: ["/dashboard", "/dashboard/trips", "/dashboard/preventivi", "/dashboard/clients", "/dashboard/settings"],
  guida: [
    "/rete/home", "/rete", "/rete/agenda", "/rete/giorno", "/rete/lavori", "/rete/fatture", "/rete/fatture/impostazioni", "/rete/documenti", "/rete/posta", "/rete/posta/nuovo",
    "/rete/profilo", "/rete/statistiche", "/rete/invita", "/rete/messaggi",
  ],
  cliente: ["/client", `/client/trips/${VIAGGIO}`, "/client/documenti", "/client/mappamondo", "/client/vantaggi", "/client/diario", "/client/account"],
  viaggiatore: [
    "/viaggiatore", "/viaggiatore/nuovo", `/viaggiatore/viaggi/${VIAGGIO_VIAGGIATORE}`, `/viaggiatore/viaggi/${VIAGGIO_VIAGGIATORE}/spese`, `/viaggiatore/viaggi/${VIAGGIO_VIAGGIATORE}/valigia`,
    `/viaggiatore/viaggi/${VIAGGIO_VIAGGIATORE}/agenzia`, `/viaggiatore/viaggi/${VIAGGIO_VIAGGIATORE}/condividi`, "/viaggiatore/agenzie", "/viaggiatore/mappamondo", "/viaggiatore/account",
  ],
};

// Pagine senza una prova di apertura, con il motivo
export const SENZA_PROVA: Record<string, string> = {
  "/verifica": "provata con l'accesso (accessi.setup.ts)",
  "/reset-password": "si apre solo dal link ricevuto per email",
  "/sospeso": "si apre solo con un account sospeso",
  "/invito-squadra/[token]": "link d'invito personale",
  "/invito-team/[token]": "link d'invito personale",
  "/dashboard/community/groups/join/[token]": "link d'invito personale",
  "/dashboard/community/groups/[id]": "serve un gruppo, nei dati di prova non c'è",
  "/dashboard/posta/[id]": "serve un messaggio, nei dati di prova non c'è",
  "/rete/posta/[id]": "serve un messaggio, nei dati di prova non c'è",
  "/dashboard/ordini/fatture/[id]": "serve una fattura, nei dati di prova non c'è",
  "/rete/fatture/[id]": "serve una fattura, nei dati di prova non c'è",
  "/stampa/fattura/[id]": "serve una fattura, nei dati di prova non c'è",
  "/viaggiatore/agenzie/[id]": "serve un'agenzia aperta ai viaggiatori, nei dati di prova non c'è",
  "/rete/[id]": "provata in rete.spec.ts",
};
