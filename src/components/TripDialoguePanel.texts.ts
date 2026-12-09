import { defineTexts } from "@/lib/i18n/texts";

// Testi della chat con il cliente visti solo dall'agenzia (TripDialoguePanel). I testi in comune con l'area
// clienti stanno nel dizionario (chat.*). Inglese: docs/i18n/GLOSSARIO-EN.md
export const CHAT_PRO_TEXTS = defineTexts({
  agency: { it: "Agenzia", en: "Agency" },
  templateUnavailable: { it: "Modello non disponibile.", en: "Template not available." },
  templateFilled: {
    it: "Modello compilato con i dati del viaggio: rileggilo e modificalo prima di inviarlo.",
    en: "Template filled in with the trip details: read it through and edit it before sending.",
  },
  templateError: { it: "Non è stato possibile preparare il modello. Riprova.", en: "The template couldn't be prepared. Please try again." },
  draftNotice: { it: "Bozza di Zefiro: rileggila e modificala prima di inviarla.", en: "Zefiro's draft: read it through and edit it before sending." },
  draftError: {
    it: "Non è stato possibile scrivere la bozza. Controlla la connessione e riprova.",
    en: "The draft couldn't be written. Check your connection and try again.",
  },
  sentForApprovalBody: {
    it: "Ti ho inviato l'itinerario: guardalo con calma e poi approvalo, oppure chiedimi le modifiche.",
    en: "I've sent you the itinerary: take your time looking at it, then approve it or ask me for changes.",
  },
  sentForApproval: { it: "Itinerario inviato al cliente per l'approvazione ✓", en: "Itinerary sent to the client for approval ✓" },
  approvedBody: { it: "Itinerario approvato", en: "Itinerary approved" },
  sendForApproval: { it: "Invia al cliente per approvazione", en: "Send to client for approval" },
  sendAgainForApproval: { it: "Invia di nuovo per approvazione", en: "Send again for approval" },
  checkBeforeSending: { it: "Prima di inviare, controlla:", en: "Before sending, check:" },
  backToEditing: { it: "Torna a modificare", en: "Back to editing" },
  sendAnyway: { it: "Invia comunque", en: "Send anyway" },
  deeperReview: {
    it: "Per una rilettura più approfondita usa «Suggerimenti» di Zefiro, nella scheda del viaggio.",
    en: "For a more thorough check, use Zefiro's “Suggestions” on the trip page.",
  },
  emptyApproval: {
    it: "Nessun messaggio. Scrivi al cliente o invia l'itinerario in approvazione.",
    en: "No messages yet. Write to the client or send the itinerary for approval.",
  },
  emptyAgency: { it: "Nessun messaggio. Scrivi al cliente quando vuoi.", en: "No messages yet. Write to the client whenever you like." },
  zefiroWrites: { it: "Zefiro scrive per me", en: "Zefiro writes for me" },
  writing: { it: "Scrivo…", en: "Writing…" },
  zefiroNotes: {
    it: "Se scrivi qualche nota nella casella prima di toccare un pulsante, Zefiro ne tiene conto.",
    en: "If you jot a few notes in the box before tapping a button, Zefiro takes them into account.",
  },
  templates: { it: "Modelli pronti (gratis, senza AI)", en: "Ready-made templates (free, no AI)" },
  filling: { it: "Compilo…", en: "Filling in…" },
  draft_conferma: { it: "Conferma del viaggio", en: "Trip confirmation" },
  draft_promemoria: { it: "Promemoria prima di partire", en: "Pre-departure reminder" },
  draft_buonviaggio: { it: "Buon viaggio", en: "Have a good trip" },
  draft_dopoviaggio: { it: "Dopo il viaggio", en: "After the trip" },
  draft_risposta: { it: "Rispondi all'ultimo messaggio", en: "Reply to the last message" },
  draft_migliora: { it: "Migliora il mio testo", en: "Improve my text" },
  tpl_conferma: { it: "Conferma", en: "Confirmation" },
  tpl_pagamento: { it: "Sollecito pagamento", en: "Payment reminder" },
  tpl_documenti: { it: "Documenti e visti", en: "Documents and visas" },
  tpl_valigia: { it: "Lista per la partenza", en: "Departure checklist" },
  tpl_buonviaggio: { it: "Buon viaggio", en: "Have a good trip" },
  tpl_bentornato: { it: "Bentornato", en: "Welcome back" },
});
