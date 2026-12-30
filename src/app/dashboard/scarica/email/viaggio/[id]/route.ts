import { followUpContact } from "@/lib/actions/salesPhase";
import { followUpMessage } from "@/lib/followUp";
import { getLang, getProTexts } from "@/lib/i18n/server";
import { EMAIL, fileName, sendFile, sendProblem, WORD } from "@/lib/office/answer";
import { outlookDraft } from "@/lib/office/eml";
import { tripFile } from "@/lib/office/files";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";

export const maxDuration = 60;

// Un'email pronta per Outlook con l'itinerario in Word allegato. Non parte niente: l'agenzia la rilegge e la invia.
async function answer(id: string, own: { to?: string; subject?: string; text?: string } = {}) {
  try {
    const [file, who, lang, { t }] = await Promise.all([tripFile(id, { photoBytes: 2_200_000 }), followUpContact(id), getLang(), getProTexts(OFFICE_TEXTS)]);
    if (!file || "error" in who) return sendProblem("missing");
    const ready = followUpMessage(who, "itinerario", lang);
    const data = outlookDraft({ to: own.to ?? who.email, subject: own.subject || ready.subject, text: own.text ?? ready.text, attachment: { name: file.name, type: WORD, data: file.data } });
    return sendFile(data, EMAIL, fileName([t("fileEmail"), who.name || who.place], "eml"));
  } catch (error) {
    console.error("[email] viaggio", error);
    return sendProblem("failed");
  }
}

export const GET = async (_req: Request, { params }: { params: Promise<{ id: string }> }) => answer((await params).id);

/** Da «Scrivi al cliente»: con il testo, l'oggetto e l'indirizzo scritti lì. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const form = await req.formData().catch(() => null);
  const read = (name: string, max: number) => {
    const v = form?.get(name);
    return typeof v === "string" ? v.slice(0, max) : undefined;
  };
  return answer((await params).id, { to: read("to", 254), subject: read("subject", 300), text: read("text", 20_000) });
}
