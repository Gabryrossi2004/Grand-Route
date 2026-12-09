import { defineTexts } from "@/lib/i18n/texts";

// Testi dei riquadri della scheda viaggio (promemoria, link per il cliente, invio, varianti, documenti,
// caricamento dei file, date). Inglese: docs/i18n/GLOSSARIO-EN.md
export const TRIP_PARTS_TEXTS = defineTexts({
  // TripChecklist
  reminders: { it: "Promemoria", en: "Reminders" },
  remindersIntro: {
    it: "Una checklist privata, visibile solo a te: non appare mai sulla pagina del cliente.",
    en: "A private checklist that only you can see: it never appears on the client's page.",
  },
  noReminders: { it: "Nessun promemoria ancora.", en: "No reminders yet." },
  markTodo: { it: "Segna come da fare", en: "Mark as to do" },
  markDone: { it: "Segna come fatto", en: "Mark as done" },
  deleteReminder: { it: "Elimina promemoria", en: "Delete reminder" },
  newReminder: { it: "Nuovo promemoria (es. Richiedere saldo)", en: "New reminder (e.g. Request balance)" },
  add: { it: "+ Aggiungi", en: "+ Add" },
  // PublicLinkBar
  copyPrompt: { it: "Copia il link:", en: "Copy the link:" },
  publishForLink: {
    it: "Pubblica il viaggio per ottenere il link da condividere col cliente.",
    en: "Publish the trip to get a link to share with the client.",
  },
  clientLink: { it: "Link per il cliente", en: "Client link" },
  linkCopied: { it: "Link copiato", en: "Link copied" },
  copyLink: { it: "Copia link", en: "Copy link" },
  // SendTripToClient
  needClientEmail: {
    it: "Collega un cliente a questo viaggio e aggiungi la sua email nella scheda cliente",
    en: "Link a client to this trip and add their email address on the client's page",
  },
  sendToClient: { it: "Invia al cliente", en: "Send to client" },
  sendAgain: { it: "Invia di nuovo", en: "Send again" },
  sentOn: { it: "Inviato il {date}", en: "Sent on {date}" },
  confirmSendLabel: { it: "Conferma invio al cliente", en: "Confirm sending to the client" },
  sendQuestionA: { it: "Invio il viaggio a ", en: "Send the trip to " },
  thisClient: { it: "questo cliente", en: "this client" },
  sendInfo: {
    it: "Gli arriva una mail con il link al viaggio pubblicato. Se ha già un account, lo trova anche nell'area clienti.",
    en: "They'll get an email with a link to the published trip. If they already have an account, they'll also find it in the client area.",
  },
  alreadySent: { it: " Questo viaggio gli è già stato inviato.", en: " This trip has already been sent to them." },
  sending: { it: "Invio in corso…", en: "Sending…" },
  yesSend: { it: "Sì, invia", en: "Yes, send" },
  cancel: { it: "Annulla", en: "Cancel" },
  // TripTitleEditor
  dblClickTitle: { it: "Doppio click per modificare il titolo", en: "Double-click to edit the title" },
  // VariantLink
  variantHint: {
    it: "Tasto destro (o tieni premuto) per eliminare questa variante",
    en: "Right-click (or press and hold) to delete this variant",
  },
  deleteVariant: { it: "Elimina variante", en: "Delete variant" },
  deleteVariantTitle: { it: "Eliminare questa variante?", en: "Delete this variant?" },
  deleteA: { it: "Stai per eliminare definitivamente ", en: "You're about to permanently delete " },
  deleteB: {
    it: ", con tutto l'itinerario, i documenti e le foto collegate. Questa azione non si può annullare.",
    en: ", including the whole itinerary and all linked documents and photos. This can't be undone.",
  },
  deleting: { it: "Eliminazione…", en: "Deleting…" },
  draftLower: { it: "bozza", en: "draft" },
  confirmDelete: { it: "Sì, elimina definitivamente", en: "Yes, delete permanently" },
  // DocumentRow
  uploadCover: { it: "Carica foto di copertina", en: "Upload cover photo" },
  removeCover: { it: "Rimuovi copertina", en: "Remove cover" },
  cover: { it: "Copertina", en: "Cover" },
  rename: { it: "Rinomina", en: "Rename" },
  // UploadForm e DropzoneUpload
  noFile: { it: "Nessun file selezionato.", en: "No file selected." },
  uploadFailed: {
    it: "Caricamento non riuscito. Controlla la connessione e riprova.",
    en: "Upload failed. Check your connection and try again.",
  },
  tooBigTotal: { it: "Insieme i file superano 10 MB: allegane qualcuno in meno.", en: "Together the files are over 10 MB: attach a few fewer." },
  filesCount: { it: "{n} file: {names}", en: "{n} files: {names}" },
  tooBig: { it: "Il file \"{name}\" è troppo grande (massimo 10 MB).", en: "The file \"{name}\" is too large (10 MB maximum)." },
  clickRetry: { it: "Clicca per riprovare", en: "Click to try again" },
  uploaded: { it: "Caricata", en: "Uploaded" },
  preparingImage: { it: "Preparo l'immagine…", en: "Preparing the image…" },
  uploading: { it: "Caricamento…", en: "Uploading…" },
  uploadingName: { it: "Caricamento di {name}…", en: "Uploading {name}…" },
  dropHint: { it: "Trascina, clicca per scegliere, o incolla con Ctrl+V", en: "Drag and drop, click to choose, or paste with Ctrl+V" },
  // DateField
  pickDate: { it: "Scegli una data", en: "Choose a date" },
  clearDate: { it: "Cancella la data", en: "Clear date" },
  // MiniDatePicker
  weekdays2: { it: "Lu,Ma,Me,Gi,Ve,Sa,Do", en: "Mo,Tu,We,Th,Fr,Sa,Su" },
  monthsShort: { it: "gen,feb,mar,apr,mag,giu,lug,ago,set,ott,nov,dic", en: "Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec" },
  prevMonth: { it: "Mese precedente", en: "Previous month" },
  nextMonth: { it: "Mese successivo", en: "Next month" },
  prevYear: { it: "Anno precedente", en: "Previous year" },
  nextYear: { it: "Anno successivo", en: "Next year" },
  prevYears: { it: "Anni precedenti", en: "Earlier years" },
  nextYears: { it: "Anni successivi", en: "Later years" },
  today: { it: "Oggi", en: "Today" },
  clear: { it: "Cancella", en: "Clear" },
  confirm: { it: "Conferma", en: "Confirm" },
});
