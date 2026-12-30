import { NextResponse } from "next/server";
import { startLink } from "@/lib/gmail";
import { backUrl, cardUrl, GMAIL_COOKIE, GMAIL_COOKIE_PATH } from "@/lib/gmailBack";
import { gmailOffered } from "@/lib/gmailLink";
import { getProLang } from "@/lib/i18n/server";
import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";

// «Collega Gmail»: si va su Google, che chiede il permesso di inviare
export async function GET(request: Request) {
  const user = await getCachedUser();
  if (!user || (await getIsClientOnly()) || !(await gmailOffered(await createClient()))) return NextResponse.redirect(cardUrl(request, "no"));
  const { url, state, verifier } = startLink(backUrl(request), await getProLang());
  const answer = NextResponse.redirect(url);
  answer.headers.set("Cache-Control", "no-store");
  // «lax»: il ritorno da Google è un'apertura di pagina e il cookie deve arrivare. L'utente c'è perché nel frattempo può essere cambiato
  answer.cookies.set(GMAIL_COOKIE, `${state}.${verifier}.${user.id}`, { httpOnly: true, sameSite: "lax", secure: backUrl(request).startsWith("https:"), path: GMAIL_COOKIE_PATH, maxAge: 600 });
  return answer;
}
