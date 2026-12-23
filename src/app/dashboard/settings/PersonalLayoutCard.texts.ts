import { defineTexts } from "@/lib/i18n/texts";

// Testi della scheda «Il tuo gestionale» (Impostazioni). Inglese: vedi docs/i18n/GLOSSARIO-EN.md
export const PERSONAL_TEXTS = defineTexts({
  title: { it: "Il tuo gestionale", en: "Your workspace" },
  intro: {
    it: "Scelte solo tue: i colleghi non vedono cambiare nulla. Anche la dimensione e lo stile del carattere, più sotto, sono personali.",
    en: "These settings are just for you: nothing changes for your colleagues. Text size and font style, further down, are personal too.",
  },
  view: { it: "Vista", en: "View" },
  normal: { it: "Normale", en: "Standard" },
  normalHint: { it: "Ariosa, come sempre", en: "Spacious, as it has always been" },
  compact: { it: "Compatta", en: "Compact" },
  compactHint: { it: "Meno spazio vuoto, più righe per schermata", en: "Less white space, more rows on screen" },
  menuOrder: { it: "Ordine del menu", en: "Menu order" },
  menuReset: { it: "Ordine di sempre", en: "Reset to default" },
  menuHint: {
    it: "Metti in alto le voci che usi di più: nel menu compaiono da sinistra a destra. Account resta sempre in fondo.",
    en: "Move the sections you use most to the top: they appear from left to right in the menu. Account always stays last.",
  },
  moveLeft: { it: "Sposta {voce} più a sinistra", en: "Move {voce} further left" },
  moveRight: { it: "Sposta {voce} più a destra", en: "Move {voce} further right" },
  startPage: { it: "Pagina di partenza", en: "Start page" },
  startHint: { it: "La pagina che si apre quando accedi a Grand Route.", en: "The page that opens when you sign in to Grand Route." },
  language: { it: "Lingua", en: "Language" },
  languageHint: {
    it: "La lingua del gestionale, solo per te. I viaggi e i documenti per i clienti restano nella loro lingua.",
    en: "The language of your workspace, just for you. Trips and client documents keep their own language.",
  },
  save: { it: "Salva le mie scelte", en: "Save my settings" },
  saving: { it: "Salvataggio…", en: "Saving…" },
  saved: { it: "Salvato: vale solo per te.", en: "Saved: this only applies to you." },
  error: { it: "Non è stato possibile salvare. Riprova.", en: "We couldn't save your settings. Please try again." },
  previewing: {
    it: "Stai vedendo l'anteprima della vista compatta: salva per tenerla.",
    en: "You're previewing the compact view: save to keep it.",
  },
  // voci del menu
  "menu.home": { it: "Home", en: "Home" },
  "menu.viaggi": { it: "Viaggi", en: "Trips" },
  "menu.operativo": { it: "Operativo", en: "Operations" },
  "menu.messaggi": { it: "Messaggi", en: "Messages" },
  "menu.anagrafiche": { it: "Anagrafiche", en: "Contacts" },
  "menu.risorse": { it: "Risorse", en: "Resources" },
  "menu.community": { it: "Community", en: "Community" },
  // pagine di partenza
  "start./dashboard": { it: "Home (panoramica)", en: "Home (overview)" },
  "start./dashboard/trips": { it: "Viaggi", en: "Trips" },
  "start./dashboard/preventivi": { it: "Preventivi", en: "Quotes" },
  "start./dashboard/operativo": { it: "Operativo", en: "Operations" },
  "start./dashboard/messages": { it: "Messaggi dei clienti", en: "Client messages" },
  "start./dashboard/clients": { it: "Clienti", en: "Clients" },
  "start./dashboard/posta": { it: "Posta con i partner", en: "Partner mail" },
});
