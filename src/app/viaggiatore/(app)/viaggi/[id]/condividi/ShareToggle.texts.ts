import { defineTexts } from "@/lib/i18n/texts";

export const SHARE_TEXTS = defineTexts({
  shareText: {
    it: "Ecco il programma del nostro viaggio «{title}». Aprilo e scarica anche tu l'app Grand Route:",
    en: "Here’s the plan for our trip “{title}”. Open it and get the Grand Route app too:",
  },
  whatsappText: {
    it: "Ecco il programma del nostro viaggio «{title}»: {url}\nAprilo e scarica anche tu l'app Grand Route, è gratis.",
    en: "Here’s the plan for our trip “{title}”: {url}\nOpen it and get the Grand Route app too, it’s free.",
  },
  copyPrompt: { it: "Copia il link:", en: "Copy the link:" },
  title: { it: "Condividi il viaggio con gli amici", en: "Share the trip with your friends" },
  intro: {
    it: "Con il link, chi viaggia con te vede il programma giorno per giorno sul telefono, senza registrarsi, e trova l'invito a scaricare l'app Grand Route. <b>Non vedono</b> spese, valigia, foto e diario. Quando vuoi, spegni il link e smette di funzionare.",
    en: "With the link, the people travelling with you can see the day-by-day plan on their phone without signing up, along with an invitation to get the Grand Route app. They <b>can’t see</b> your expenses, packing list, photos or diary. Turn the link off whenever you like and it stops working.",
  },
  on: { it: "Il link è attivo", en: "The link is on" },
  off: { it: "Il link è spento", en: "The link is off" },
  linkLabel: { it: "Link del viaggio", en: "Trip link" },
  share: { it: "Condividi", en: "Share" },
  copied: { it: "Copiato", en: "Copied" },
  copy: { it: "Copia il link", en: "Copy link" },
  whatsapp: { it: "Manda su WhatsApp", en: "Send on WhatsApp" },
});
