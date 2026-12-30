import { sendFile, sendProblem, WORD } from "@/lib/office/answer";
import { tripFile } from "@/lib/office/files";

export const maxDuration = 60; // le foto si scaricano una per una

// L'itinerario in Word, con la carta intestata: lo stesso contenuto dell'anteprima, da ritoccare prima di mandarlo.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const file = await tripFile((await params).id);
    return file ? sendFile(file.data, WORD, file.name) : sendProblem("missing");
  } catch (error) {
    console.error("[word] viaggio", error);
    return sendProblem("failed");
  }
}
