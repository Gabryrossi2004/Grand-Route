import { quoteMessage } from "@/lib/followUp";
import { getLang, getProTexts } from "@/lib/i18n/server";
import { EMAIL, fileName, sendFile, sendProblem, WORD } from "@/lib/office/answer";
import { outlookDraft } from "@/lib/office/eml";
import { quoteFile } from "@/lib/office/files";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";

// Un'email pronta per Outlook con il preventivo rapido in Word: sempre la versione per il cliente, mai netto e commissione.
// Il destinatario lo mette l'agenzia: il preventivo rapido ha solo un nome, non un cliente della rubrica.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const [file, lang, { t }] = await Promise.all([quoteFile((await params).id, { notes: new URL(req.url).searchParams.get("note") === "1" }), getLang(), getProTexts(OFFICE_TEXTS)]);
    if (!file) return sendProblem("missing");
    const data = outlookDraft({ ...quoteMessage({ name: file.clientName, agency: file.agency, title: file.title }, lang), attachment: { name: file.name, type: WORD, data: file.data } });
    return sendFile(data, EMAIL, fileName([t("fileEmail"), file.title || file.clientName], "eml"));
  } catch (error) {
    console.error("[email] preventivo", error);
    return sendProblem("failed");
  }
}
