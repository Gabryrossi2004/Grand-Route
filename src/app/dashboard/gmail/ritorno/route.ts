import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { finishLink, revokeLink } from "@/lib/gmail";
import { backUrl, cardUrl, GMAIL_COOKIE, GMAIL_COOKIE_PATH } from "@/lib/gmailBack";
import { gmailOffered, saveLink } from "@/lib/gmailLink";
import { createClient, getCachedUser } from "@/lib/supabase/server";

async function finish(request: Request): Promise<"ok" | "no" | "permesso" | "errore"> {
  const asked = new URL(request.url).searchParams;
  const [state, verifier, who] = ((await cookies()).get(GMAIL_COOKIE)?.value ?? "").split(".");
  const user = await getCachedUser();
  // senza il segreto dell'andata non si collega niente: qualcuno potrebbe far aprire un ritorno preparato con la sua casella
  if (!user || !state || !verifier || asked.get("state") !== state || who !== user.id) return "errore";
  if (asked.get("error")) return "no";
  const db = await createClient();
  const code = asked.get("code");
  if (!code || !(await gmailOffered(db))) return "errore";
  const link = await finishLink(code, verifier, backUrl(request)).catch(() => null);
  if (link === "refused") return "permesso";
  if (!link) return "errore";
  if (await saveLink(db, user.id, link.address, link.refresh)) return "ok";
  await revokeLink(link.refresh);
  return "errore";
}

export async function GET(request: Request) {
  const answer = NextResponse.redirect(cardUrl(request, await finish(request)));
  answer.headers.set("Cache-Control", "no-store");
  answer.cookies.set(GMAIL_COOKIE, "", { path: GMAIL_COOKIE_PATH, maxAge: 0 });
  return answer;
}
