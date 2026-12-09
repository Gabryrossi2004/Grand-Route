import { defineTexts } from "@/lib/i18n/texts";

// Testi di piccoli pezzi della pagina viaggio: editor di testo, temi, visibilità documenti.
// Inglese: docs/i18n/GLOSSARIO-EN.md
export const EDITOR_BITS_TEXTS = defineTexts({
  // Editor di testo
  loadingEditor: { it: "Carico l'editor di testo…", en: "Loading the text editor…" },
  linkPrompt: { it: "Inserisci il link (URL):", en: "Enter the link (URL):" },
  bold: { it: "Grassetto", en: "Bold" },
  italic: { it: "Corsivo", en: "Italic" },
  bulletList: { it: "Elenco puntato", en: "Bulleted list" },
  numberedList: { it: "Elenco numerato", en: "Numbered list" },
  insertLink: { it: "Inserisci link", en: "Insert link" },
  insertTable: { it: "Inserisci tabella", en: "Insert table" },
  undo: { it: "Annulla", en: "Undo" },
  redo: { it: "Ripeti", en: "Redo" },
  addColumn: { it: "+ Colonna", en: "+ Column" },
  addRow: { it: "+ Riga", en: "+ Row" },
  removeColumn: { it: "− Colonna", en: "− Column" },
  removeRow: { it: "− Riga", en: "− Row" },
  deleteTable: { it: "Elimina tabella", en: "Delete table" },
  // Visibilità documento
  error: { it: "Errore", en: "Error" },
  docVisibleHint: {
    it: "Il cliente vede questo documento: tocca per nasconderlo",
    en: "The client can see this document: tap to hide it",
  },
  docHiddenHint: { it: "Tocca per mostrarlo al cliente", en: "Tap to show it to the client" },
  docVisible: { it: "Visibile al cliente", en: "Visible to the client" },
  docOnlyYou: { it: "Solo tu", en: "Only you" },
  // Temi della pagina cliente
  theme_elegante: { it: "Elegante", en: "Elegant" },
  theme_elegante_d: { it: "Beige e antracite, pulito e raffinato: lo stile predefinito.", en: "Beige and charcoal, clean and refined: the default style." },
  theme_azteco: { it: "Azteco", en: "Aztec" },
  theme_azteco_d: { it: "Terracotta, ocra e motivi geometrici messicani.", en: "Terracotta, ochre and Mexican geometric patterns." },
  theme_giungla: { it: "Giungla", en: "Jungle" },
  theme_giungla_d: { it: "Verde smeraldo e oro, ispirato a Thailandia e Indonesia.", en: "Emerald green and gold, inspired by Thailand and Indonesia." },
  theme_deserto: { it: "Deserto", en: "Desert" },
  theme_deserto_d: { it: "Sabbia e oro caldo, motivi arabeschi del deserto arabo.", en: "Sand and warm gold, with Arabian arabesque patterns." },
  theme_nordico: { it: "Nordico", en: "Nordic" },
  theme_nordico_d: { it: "Blu freddi e grigi, minimal scandinavo.", en: "Cool blues and greys, Scandinavian minimalism." },
  theme_marocco: { it: "Marocco", en: "Morocco" },
  theme_marocco_d: { it: "Toni gioiello e geometrie zellige.", en: "Jewel tones and zellige geometry." },
  theme_giapponese: { it: "Giapponese", en: "Japanese" },
  theme_giapponese_d: { it: "Minimal e zen, indaco e fiori di ciliegio.", en: "Minimal and zen, indigo and cherry blossom." },
  theme_tropicale: { it: "Tropicale", en: "Tropical" },
  theme_tropicale_d: { it: "Turchese e corallo, atmosfera caraibica da spiaggia.", en: "Turquoise and coral, a Caribbean beach mood." },
});
