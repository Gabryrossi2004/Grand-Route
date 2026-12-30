import { sendFile, sendProblem, WORD } from "@/lib/office/answer";
import { quoteFile } from "@/lib/office/files";

// Il preventivo rapido in Word. Senza altre indicazioni esce la versione per il cliente (niente netto, commissione e note):
// quella interna si chiede con ?interno=1, così un collegamento sbagliato non mostra i margini.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const query = new URL(req.url).searchParams;
  try {
    const file = await quoteFile((await params).id, { internal: query.get("interno") === "1", notes: query.get("note") === "1" });
    return file ? sendFile(file.data, WORD, file.name) : sendProblem("missing");
  } catch (error) {
    console.error("[word] preventivo", error);
    return sendProblem("failed");
  }
}
