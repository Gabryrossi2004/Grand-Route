import { defineTexts } from "@/lib/i18n/texts";

// Leggere passaporto o carta d'identità dalla foto, nella scheda del cliente
export const DOCUMENT_READER_TEXTS = defineTexts({
  title: { it: "Compila da un documento", en: "Fill in from a document" },
  intro: {
    it: "Scegli la foto o il PDF del passaporto o della carta d’identità: Zefiro la legge su questo computer e compila la scheda. La foto non viene inviata né salvata.",
    en: "Choose a photo or PDF of the passport or ID card: Zefiro reads it on this computer and fills in the record. The photo is not sent or saved.",
  },
  choose: { it: "Scegli la foto", en: "Choose the photo" },
  again: { it: "Leggi un altro documento", en: "Read another document" },
  drop: { it: "Lascia qui la foto", en: "Drop the photo here" },
  reading: { it: "Zefiro sta leggendo il documento…", en: "Zefiro is reading the document…" },
  readingFirst: { it: "La prima volta può volerci un po’ di più.", en: "The first time may take a little longer." },
  done: { it: "Ecco cosa ho letto. Confronta con il documento, poi salva la scheda.", en: "Here’s what I read. Compare it with the document, then save the record." },
  toCheck: { it: "da controllare", en: "to check" },
  kept: { it: "Nella scheda c’è già: {value}", en: "Already in the record: {value}" },
  use: { it: "Usa quello del documento", en: "Use the one from the document" },
  used: { it: "Sostituito", en: "Replaced" },
  missing: { it: "Non sono riuscito a leggere: {list}.", en: "I couldn’t read: {list}." },
  otherSide: {
    it: "Per la data di rilascio serve anche il fronte della carta: scegli insieme le foto di fronte e retro.",
    en: "The issue date is on the front of the card: choose the photos of the front and back together.",
  },
  notFound: {
    it: "Non riesco a leggere il documento. Mi servono le righe con i simboli «<<<»: in fondo alla pagina con la foto del passaporto, o sul retro della carta d’identità elettronica. Riprova con una foto nitida, senza riflessi e con il documento intero.",
    en: "I can’t read the document. I need the lines with the “<<<” symbols: at the bottom of the passport photo page, or on the back of the electronic ID card. Try again with a sharp photo, no glare and the whole document in view.",
  },
  badFormat: { it: "Non riesco ad aprire questa foto. Vanno bene JPG, PNG e PDF.", en: "I can’t open this photo. JPG, PNG and PDF are fine." },
  badPdf: { it: "Non riesco ad aprire questo PDF: forse è protetto da password.", en: "I can’t open this PDF: it may be password-protected." },
  noStart: { it: "Il lettore non è partito. Controlla la connessione e riprova.", en: "The reader didn’t start. Check your connection and try again." },
  name: { it: "Nome e cognome", en: "Full name" },
});
