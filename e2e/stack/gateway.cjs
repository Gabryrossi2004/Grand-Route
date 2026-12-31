/* eslint-disable @typescript-eslint/no-require-imports -- programma Node a sé (CommonJS), fuori dal sito */
// Ponte che imita Supabase per le prove: accesso, registrazione e secondo passaggio con utenti finti (users.json),
// tabelle girate a PostgREST con le stesse regole di accesso del database vero, file sempre vuoti.
// Tiene l'elenco delle richieste finite in errore: a fine prove si controlla che non ce ne siano (GET /__errors).
const http = require("http");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const { E2E_GATEWAY_PORT, E2E_REST_PORT, E2E_JWT_SECRET, E2E_DB_URL } = process.env;
const CODE = "123456"; // il codice dell'app di autenticazione, nelle prove
const ids = new Map(execFileSync("psql", ["-Atc", "select email, id from auth.users", E2E_DB_URL], { encoding: "utf8" }).trim().split("\n").map((l) => l.split("|")));
const users = new Map(Object.values(require("./users.json")).map((u) => [u.email, { ...u, id: ids.get(u.email), meta: {} }]));
const refreshTokens = new Map();
const errors = [];
const sentMails = []; // email partite dal sito (GET /__mails)
const receivedMails = new Map(); // risposte scritte dalle prove (POST /__received), lette dal sito come farebbe con Resend
const gmail = { sent: [], revoked: [], asked: {}, scope: "openid email https://www.googleapis.com/auth/gmail.send" }; // finto Google (GET /google/__posta, POST /google/__come)
const changes = []; // link delle email «cambio indirizzo» (GET /__cambi); aprirne uno: GET /__cambio?id=…
const recoveries = []; // email «Password dimenticata» che sarebbero partite (GET /__recoveries)

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const sign = (text) => crypto.createHmac("sha256", E2E_JWT_SECRET).update(text).digest("base64url");
const claimsOf = (req) => {
  const [head, body, sig] = (req.headers.authorization ?? "").replace(/^Bearer /, "").split(".");
  if (!sig || sign(`${head}.${body}`) !== sig) return null;
  const claims = JSON.parse(Buffer.from(body, "base64url"));
  return claims.sub ? claims : null;
};
const byId = (id) => [...users.values()].find((u) => u.id === id);

const publicUser = (u) => ({
  id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: "2026-01-01T00:00:00Z", ...(u.newEmail && { new_email: u.newEmail }),
  created_at: "2026-01-01T00:00:00Z", app_metadata: {}, user_metadata: u.meta, identities: [{ id: u.id, provider: "email" }],
  factors: u.secondStep ? [{ id: u.id, factor_type: "totp", status: "verified", friendly_name: "Telefono", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" }] : [],
});

function session(u, aal) {
  const now = Math.floor(Date.now() / 1000);
  const text = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({
    sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", aal, iat: now, exp: now + 36000,
    session_id: crypto.randomUUID(), user_metadata: u.meta, amr: [{ method: "password", timestamp: now }],
  })}`;
  const refresh = crypto.randomUUID();
  refreshTokens.set(refresh, { u, aal });
  return { access_token: `${text}.${sign(text)}`, token_type: "bearer", expires_in: 36000, expires_at: now + 36000, refresh_token: refresh, user: publicUser(u) };
}

function signUp({ email, password, data }) {
  const known = users.get(email);
  // come Supabase: con un'email già registrata nessun errore, ma un utente senza identità
  if (known) return { ...publicUser(known), id: crypto.randomUUID(), identities: [] };
  const u = { id: crypto.randomUUID(), email, password, meta: data ?? {}, secondStep: false };
  const sql = `insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', :'id', 'authenticated', 'authenticated', :'email', '', now(), '{}', :'meta', now(), now());`;
  execFileSync("psql", ["-q", "-v", "ON_ERROR_STOP=1", "-v", `id=${u.id}`, "-v", `email=${email}`, "-v", `meta=${JSON.stringify(u.meta)}`, E2E_DB_URL], { input: sql });
  users.set(email, u);
  return session(u, "aal1");
}

function openChange(id) {
  const c = changes.find((x) => x.id === id), back = new URL(c.back), u = byId(c.user);
  if (!c.open) back.searchParams.set("error_code", "otp_expired");
  else if (((c.open = false), changes.some((x) => x.user === c.user && x.open))) back.searchParams.set("message", "Confirmation link accepted. Please proceed to confirm link sent to the other email");
  else {
    execFileSync("psql", ["-q", "-v", "ON_ERROR_STOP=1", "-v", `id=${u.id}`, "-v", `email=${u.newEmail}`, E2E_DB_URL], { input: "update auth.users set email = :'email' where id = :'id';" });
    users.delete(u.email);
    Object.assign(u, { email: u.newEmail, newEmail: undefined });
    users.set(u.email, u);
    back.searchParams.set("code", crypto.randomUUID());
  }
  return back.href;
}

function auth(path, query, body, req) {
  if (path === "/.well-known/jwks.json") return [200, { keys: [] }];
  if (path === "/recover") {
    // come Supabase: risponde uguale anche se l'indirizzo non c'è, e il modello sceglie la lingua da «mail_en» dell'account
    const [en] = execFileSync("psql", ["-Atq", "-v", `email=${body.email}`, E2E_DB_URL], { input: "select coalesce(raw_user_meta_data ->> 'mail_en', 'false') from auth.users where email = :'email';", encoding: "utf8" }).split("\n");
    if (en) recoveries.push({ email: body.email, lang: en === "true" ? "en" : "it" });
    return [200, {}];
  }
  if (path === "/signup") return [200, signUp(body)];
  if (path === "/token" && query.get("grant_type") === "password") {
    const u = users.get(body.email);
    if (u && u.password === body.password) return [200, session(u, "aal1")];
    return [400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" }];
  }
  if (path === "/token" && query.get("grant_type") === "refresh_token") {
    const r = refreshTokens.get(body.refresh_token);
    return r ? [200, session(r.u, r.aal)] : [400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" }];
  }
  if (path === "/logout") return [204, null];
  const claims = claimsOf(req);
  const u = claims && byId(claims.sub);
  if (!u) return [401, { code: 401, error_code: "no_authorization", msg: "Sessione non valida" }];
  if (path === "/user") {
    if (body.data) u.meta = { ...u.meta, ...body.data };
    if (body.email && body.email !== u.email) {
      // come Supabase con «Secure email change»: un link al nuovo indirizzo e uno a quello di adesso, il cambio vale dopo tutti e due
      if (users.has(body.email)) return [422, { code: 422, error_code: "email_exists", msg: "A user with this email address has already been registered" }];
      u.newEmail = body.email;
      for (const to of [u.email, body.email]) changes.push({ id: crypto.randomUUID(), to, user: u.id, back: query.get("redirect_to"), open: true });
    }
    return [200, publicUser(u)];
  }
  if (/^\/factors\/[^/]+\/challenge$/.test(path)) return [200, { id: crypto.randomUUID(), type: "totp", expires_at: Math.floor(Date.now() / 1000) + 300 }];
  if (/^\/factors\/[^/]+\/verify$/.test(path)) {
    if (body.code === CODE) return [200, session(u, "aal2")];
    return [422, { code: 422, error_code: "mfa_verification_failed", msg: "Invalid TOTP code entered" }];
  }
  return null;
}

// il browser manda i "credentials": serve l'origine precisa, non l'asterisco
const cors = (req) => ({
  "access-control-allow-origin": req.headers.origin ?? "*",
  "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS",
  "access-control-expose-headers": "content-range",
});

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://ponte");
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const reply = (status, value) => {
      res.writeHead(status, { ...cors(req), "content-type": "application/json" });
      res.end(value === null ? undefined : JSON.stringify(value));
    };
    const note = (status, text) => errors.push({ status, method: req.method, url: req.url.slice(0, 300), text: String(text).slice(0, 300) });
    try {
      if (req.method === "OPTIONS") return reply(200, {});
      if (url.pathname === "/__errors") return reply(200, errors);
      if (url.pathname === "/__mails") return reply(200, sentMails);
      if (url.pathname === "/__received") {
        const mail = JSON.parse(raw);
        receivedMails.set(mail.id, mail);
        return reply(200, {});
      }
      if (url.pathname.startsWith("/google/")) {
        const what = url.pathname.slice("/google/".length);
        if (what === "__posta") return reply(200, gmail);
        if (what === "__come") return reply(200, Object.assign(gmail, JSON.parse(raw)));
        if (what === "auth") {
          const back = new URL(url.searchParams.get("redirect_uri"));
          gmail.asked = Object.fromEntries(url.searchParams);
          if (gmail.refuse) back.searchParams.set("error", "access_denied");
          else back.searchParams.set("code", "codice");
          back.searchParams.set("state", url.searchParams.get("state"));
          res.writeHead(302, { location: back.href });
          return res.end();
        }
        const form = new URLSearchParams(String(raw));
        if (what === "revoke") { gmail.revoked.push(form.get("token")); return reply(200, {}); }
        if (what === "token") {
          if (form.get("grant_type") === "refresh_token") return gmail.expired ? reply(400, { error: "invalid_grant" }) : reply(200, { access_token: `accesso-${form.get("refresh_token")}` });
          const good = crypto.createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url") === gmail.asked.code_challenge;
          const idToken = `x.${Buffer.from(JSON.stringify({ email: "agenzia.prova@gmail.com" })).toString("base64url")}.x`;
          return good ? reply(200, { refresh_token: "chiave-di-gmail", id_token: idToken, scope: gmail.scope }) : reply(400, { error: "invalid_grant" });
        }
        if (what === "send") {
          if (req.headers.authorization !== "Bearer accesso-chiave-di-gmail") return reply(401, {});
          if (gmail.full) return reply(429, {});
          gmail.sent.push(Buffer.from(JSON.parse(raw).raw, "base64url").toString("utf8"));
          return reply(200, { id: "1" });
        }
      }
      if (url.pathname === "/resend/emails") {
        sentMails.push(JSON.parse(raw));
        return reply(200, { id: crypto.randomUUID() });
      }
      if (url.pathname.startsWith("/resend/emails/receiving/")) {
        const mail = receivedMails.get(url.pathname.split("/").pop());
        return mail ? reply(200, mail) : reply(404, { message: "Not found" });
      }
      if (url.pathname === "/__cambi") return reply(200, changes);
      if (url.pathname === "/__cambio") {
        res.writeHead(302, { location: openChange(url.searchParams.get("id")) });
        return res.end();
      }
      if (url.pathname === "/__recoveries") return reply(200, recoveries);
      if (url.pathname.startsWith("/auth/v1/")) {
        const answer = auth(url.pathname.slice("/auth/v1".length), url.searchParams, raw.length ? JSON.parse(raw) : {}, req);
        if (answer) return reply(...answer);
      }
      if (url.pathname.startsWith("/storage/v1/")) return reply(200, req.method === "POST" ? [] : {});
      if (url.pathname.startsWith("/rest/v1/")) {
        const headers = { ...req.headers, host: `127.0.0.1:${E2E_REST_PORT}` };
        delete headers.apikey;
        if (!claimsOf(req)) delete headers.authorization; // visitatore non collegato
        const options = { host: "127.0.0.1", port: E2E_REST_PORT, path: req.url.slice("/rest/v1".length), method: req.method, headers };
        const proxied = http.request(options, (r) => {
          const parts = [];
          r.on("data", (d) => parts.push(d));
          r.on("end", () => {
            const out = Buffer.concat(parts);
            if (r.statusCode >= 400) note(r.statusCode, out);
            res.writeHead(r.statusCode, { ...r.headers, ...cors(req) });
            res.end(out);
          });
        });
        proxied.on("error", (e) => {
          note(502, e);
          reply(502, { message: String(e) });
        });
        return proxied.end(raw);
      }
      if (url.pathname.startsWith("/realtime/v1/")) return reply(404, null); // messaggi «dal vivo»: qui non ci sono, la pagina va avanti lo stesso
      note(404, "richiesta che il ponte non conosce");
      reply(404, { message: "sconosciuta" });
    } catch (e) {
      note(500, e.stack ?? e);
      reply(500, { message: String(e) });
    }
  })
  .listen(Number(E2E_GATEWAY_PORT), "127.0.0.1");
