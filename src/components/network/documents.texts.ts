import { defineTexts, type TFn } from "@/lib/i18n/texts";
import type { DocState } from "@/lib/network/documents";

// «Documenti e scadenze» dei fornitori
export const DOCS_TEXTS = defineTexts({
  partner: { it: "Partner", en: "Partner" },
  title: { it: "Documenti e scadenze", en: "Documents and expiry dates" },
  intro: {
    it: "Segna qui le <b>scadenze</b> di patente, assicurazione, licenze, revisione e certificati: ti avvisiamo prima che scadano. Non carichiamo copie dei documenti e non ti chiediamo numeri o dati personali; le scadenze sono <b>private</b>, le vedi solo tu. Ti avvisiamo con una notifica sul telefono e una email <b>30 giorni prima</b>, <b>7 giorni prima</b> e <b>il giorno della scadenza</b>.",
    en: "Record the <b>expiry dates</b> of your driving licence, insurance, licences, vehicle inspection and certificates here: we'll remind you before they expire. We don't upload copies of your documents or ask for numbers or personal details; the dates are <b>private</b> and only you can see them. We'll remind you with a phone notification and an email <b>30 days before</b>, <b>7 days before</b> and <b>on the expiry date</b>.",
  },
  needs0083: {
    it: "Per usare i documenti serve l'aggiornamento del database (migrazione 0083, in Supabase → SQL Editor).",
    en: "Documents need a database update (migration 0083, in Supabase → SQL Editor).",
  },
  expired1: { it: "1 documento è scaduto", en: "1 document has expired" },
  expiredN: { it: "{n} documenti sono scaduti", en: "{n} documents have expired" },
  and: { it: " e ", en: " and " },
  soon1: { it: "1 sta per scadere", en: "1 is about to expire" },
  soonN: { it: "{n} stanno per scadere", en: "{n} are about to expire" },
  renewThem: { it: ". Rinnovali e aggiorna la data qui sotto.", en: ". Renew them and update the date below." },
  yourDocs: { it: "I tuoi documenti", en: "Your documents" },
  add: { it: "Aggiungi", en: "Add" },
  newDoc: { it: "Nuovo documento", en: "New document" },
  close: { it: "Chiudi", en: "Close" },
  whichDoc: { it: "Che documento è?", en: "What kind of document is it?" },
  nameOpt: { it: "Nome (facoltativo)", en: "Name (optional)" },
  namePh: { it: "Es. {kind} furgone 9 posti", en: "E.g. {kind} 9-seater van" },
  expiry: { it: "Data di scadenza", en: "Expiry date" },
  noExpiry: { it: "Non scade", en: "Doesn't expire" },
  noteOpt: { it: "Nota (facoltativa)", en: "Note (optional)" },
  notePh: { it: "Es. compagnia o promemoria (niente numeri di documento)", en: "E.g. insurer or a reminder (no document numbers)" },
  saveDoc: { it: "Salva documento", en: "Save document" },
  pickDate: { it: "Scegli la data di scadenza, oppure spunta «Non scade».", en: "Choose the expiry date, or tick “Doesn't expire”." },
  cantSave: { it: "Non sono riuscito a salvare.", en: "I couldn't save it." },
  error: { it: "Errore", en: "Error" },
  empty: { it: "Nessun documento. Aggiungi il primo: ti ricorderemo noi la scadenza.", en: "No documents yet. Add the first one and we'll remind you when it expires." },
  newExpiry: { it: "Nuova scadenza", en: "New expiry date" },
  save: { it: "Salva", en: "Save" },
  cancel: { it: "Annulla", en: "Cancel" },
  openFile: { it: "Apri file", en: "Open file" },
  renewed: { it: "Rinnovato: cambia la data", en: "Renewed: change the date" },
  deleteQ: { it: "Eliminare?", en: "Delete?" },
  yes: { it: "Sì", en: "Yes" },
  no: { it: "No", en: "No" },
  deleteX: { it: "Elimina {title}", en: "Delete {title}" },
  delete: { it: "Elimina", en: "Delete" },
  disclaimer: {
    it: "È solo un promemoria personale: Grand Route non controlla né certifica i tuoi documenti e non sostituisce i tuoi obblighi di legge. Le notifiche arrivano sul telefono solo se le hai attivate: lo trovi nella Home, in «Metti Grand Route sul telefono».",
    en: "This is only a personal reminder: Grand Route doesn't check or certify your documents and doesn't replace your legal obligations. Phone notifications only arrive if you've turned them on: you'll find this on the Home page, under “Put Grand Route on your phone”.",
  },
  goHome: { it: "Vai alla Home", en: "Go to Home" },
  k_patente: { it: "Patente e CQC", en: "Driving licence and CPC" },
  k_patente_h: { it: "Patente, CQC, carta del conducente", en: "Driving licence, CPC, driver card" },
  k_assicurazione: { it: "Assicurazione", en: "Insurance" },
  k_assicurazione_h: { it: "RC professionale, polizza del mezzo o della struttura", en: "Professional liability, vehicle or property policy" },
  k_licenza: { it: "Licenza o abilitazione", en: "Licence or qualification" },
  k_licenza_h: { it: "Guida turistica, NCC, licenza dell'attività", en: "Tour guide, private hire, business licence" },
  k_revisione: { it: "Revisione del mezzo", en: "Vehicle inspection" },
  k_revisione_h: { it: "Revisione, bollo, collaudo", en: "MOT, road tax, roadworthiness test" },
  k_certificato: { it: "Certificato", en: "Certificate" },
  k_certificato_h: { it: "HACCP, sicurezza, antincendio, corsi obbligatori", en: "HACCP, health and safety, fire safety, mandatory training" },
  k_altro: { it: "Altro", en: "Other" },
  k_altro_h: { it: "Qualsiasi altro documento con una scadenza", en: "Any other document with an expiry date" },
  s_senza: { it: "Senza scadenza", en: "No expiry date" },
  s_yesterday: { it: "Scaduto ieri", en: "Expired yesterday" },
  s_agoN: { it: "Scaduto da {n} giorni", en: "Expired {n} days ago" },
  s_today: { it: "Scade oggi", en: "Expires today" },
  s_tomorrow: { it: "Scade domani", en: "Expires tomorrow" },
  s_inN: { it: "Scade tra {n} giorni", en: "Expires in {n} days" },
  s_far: { it: "Nessuna scadenza vicina", en: "No expiry coming up" },
});

type T = TFn<typeof DOCS_TEXTS>;
export function docStateLabelT(s: DocState, t: T): string {
  if (s.state === "senza") return t("s_senza");
  const d = s.days as number;
  if (d < 0) return d === -1 ? t("s_yesterday") : t("s_agoN", { n: -d });
  if (d === 0) return t("s_today");
  if (d === 1) return t("s_tomorrow");
  return s.state === "in_scadenza" ? t("s_inN", { n: d }) : t("s_far");
}
