import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { CLIENT_LOGIN, PRO_LOGIN } from "@/lib/areas";
import { MFA_OK_COOKIE, MFA_PATH, SECURITY_PATH, hasNoSecondStep, isMfaOkCookieValid, makeMfaOkCookie, mfaRequiredForPros, needsSecondStep } from "@/lib/mfa";

// Si occupa di tenere "viva" la sessione dell'utente loggato e di
// rimandare al login chi prova ad aprire una pagina privata senza essere loggato.
// pathOverride: l'indirizzo "interno" quando il proxy riscrive la richiesta (es. / → /professionisti sul sito dei professionisti).
export async function updateSession(request: NextRequest, pathOverride?: string) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getClaims() controlla la firma del token direttamente sul server del sito (senza chiamare Supabase
  // a ogni pagina, come faceva getUser): un giro di rete in meno prima di ogni apertura.
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const user = claims?.sub ? { id: claims.sub } : null;
  const meta = (claims?.user_metadata ?? {}) as { account_kind?: string; business_kind?: string };

  const pathname = pathOverride ?? request.nextUrl.pathname;
  const is = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

  // Porte d'ingresso: professionisti (/professionisti, /signup, vecchio /login) e clienti (/clienti e le registrazioni)
  const isProAuthRoute = is(PRO_LOGIN) || is("/signup") || is("/login");
  const isClientAuthRoute = is(CLIENT_LOGIN) || is("/client/login") || is("/client/signup") || is("/viaggiatore/login") || is("/viaggiatore/signup");
  const isProPrivateRoute = is("/dashboard") || is("/rete") || is("/stampa") || is("/zefiro-desktop");
  const isClientPrivateRoute = (is("/client") || is("/viaggiatore")) && !isClientAuthRoute;

  if (!user && (isProPrivateRoute || isClientPrivateRoute)) {
    const url = request.nextUrl.clone();
    url.pathname = isProPrivateRoute ? PRO_LOGIN : CLIENT_LOGIN;
    url.search = "";
    url.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  // Verifica in due passaggi: chi l'ha attivata ma non ha ancora scritto il codice non entra in nessuna pagina privata
  // (anche se conosce l'indirizzo). Se è resa obbligatoria ai professionisti (MFA_REQUIRED_PRO=1), chi non l'ha
  // ancora attivata passa da «Sicurezza» prima di entrare.
  if (user && (isProPrivateRoute || isClientPrivateRoute)) {
    // Il livello «aal2» è scritto nel token firmato: chi l'ha raggiunto ha già scritto il codice. Per gli altri si chiede a
    // Supabase (non ci si fida dei dati nel cookie del browser, che si potrebbero alterare) e il risultato si ricorda pochi
    // minuti in un cookie firmato dal server.
    const aalClaim = typeof claims?.aal === "string" ? claims.aal : null;
    if (aalClaim !== "aal2") {
      const requiredForPros = isProPrivateRoute && mfaRequiredForPros() && !is("/stampa");
      const remembered = !requiredForPros && (await isMfaOkCookieValid(request.cookies.get(MFA_OK_COOKIE)?.value, user.id));
      if (!remembered) {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        const { data: aal } = token ? await supabase.auth.mfa.getAuthenticatorAssuranceLevel(token) : { data: null };
        if (needsSecondStep(aal)) {
          const url = request.nextUrl.clone();
          url.pathname = MFA_PATH;
          url.search = "";
          url.searchParams.set("porta", isProPrivateRoute ? "pro" : "client");
          url.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
          return NextResponse.redirect(url);
        }
        if (requiredForPros && hasNoSecondStep(aal)) {
          const url = request.nextUrl.clone();
          url.pathname = SECURITY_PATH;
          url.search = "";
          url.searchParams.set("obbligatoria", "1");
          url.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
          return NextResponse.redirect(url);
        }
        // nessun secondo passaggio richiesto: si ricorda per qualche minuto
        if (aal && !requiredForPros) {
          const ok = await makeMfaOkCookie(user.id);
          if (ok) supabaseResponse.cookies.set(MFA_OK_COOKIE, ok.value, { maxAge: ok.maxAge, httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/" });
        }
      }
    }
  }

  if (user && (isProAuthRoute || isClientAuthRoute)) {
    // Chi è già dentro va diretto alla sua area. Dalla porta dei clienti: i viaggiatori e i clienti di agenzia vanno
    // ciascuno alla propria; un professionista resta nella sua area.
    const url = request.nextUrl.clone();
    url.search = "";
    if (isProAuthRoute) url.pathname = "/dashboard";
    else if (meta.account_kind === "traveler") url.pathname = "/viaggiatore";
    else if (meta.business_kind) url.pathname = "/dashboard";
    else url.pathname = "/client";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
