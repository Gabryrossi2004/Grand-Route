/* eslint-disable @typescript-eslint/no-require-imports -- script Node a sé (CommonJS), fuori dall'app */
// Stessi test di run.sh, senza un PostgreSQL installato: usa PGlite (PostgreSQL in WebAssembly, dentro Node).
// Serve solo quando psql non è disponibile. Preparazione (una volta, fuori dal progetto):
//   npm i --prefix /tmp/pglite @electric-sql/pglite
// Uso: PGLITE=/tmp/pglite/node_modules/@electric-sql/pglite node supabase/tests/run-pglite.cjs
// Fa: due database (migrazioni fino alla 0094 / tutte) con gli stessi dati di prova, confronto tabella per tabella
// di ciò che vede ogni utente, controlli puntuali della verifica in due passaggi (se c'è la 0097) e della pulizia dei file.
const path = require("path");
const fs = require("fs");
const base = process.env.PGLITE || "@electric-sql/pglite";
const { PGlite } = require(base);
const { pgcrypto } = require(path.join(path.dirname(require.resolve(base)), "contrib", "pgcrypto.cjs"));
const dir = __dirname;
const MIG = path.join(dir, "..", "migrations");
const sqlOf = (f) => fs.readFileSync(f, "utf8").split("\n").filter((l) => !l.startsWith("\\")).join("\n");
let fails = 0;
const say = (ok, msg) => { console.log((ok ? "PASS  " : "FAIL  ") + msg); if (!ok) fails++; };

async function build(last, seed = true) {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(sqlOf(path.join(dir, "supabase_stub.sql")));
  for (const f of fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort()) {
    if (f > last) continue;
    try { await db.exec(sqlOf(path.join(MIG, f))); } catch (e) { console.log("Migrazione fallita: " + f + " — " + e.message); process.exit(1); }
  }
  if (seed) await db.exec(sqlOf(path.join(dir, "seed_mfa.sql")));
  return db;
}
const visible = async (db, role, claims) =>
  (await db.query("select tbl || ' ' || n as r from ttest.visible($1, $2)", [role, claims])).rows.map((r) => r.r).join("\n");
const withData = (s) => s.split("\n").filter((l) => { const n = l.split(" ")[1]; return n !== "0" && n !== "ERR"; });
const cl = (sub, aal) => JSON.stringify({ sub, role: "authenticated", aal });
const A = "aaaaaaaa-0000-0000-0000-000000000001", C = "cccccccc-0000-0000-0000-000000000001";
const D = "dddddddd-0000-0000-0000-000000000001", E = "eeeeeeee-0000-0000-0000-000000000001";

async function runFile(db, f) {
  const notices = [];
  try { await db.exec(sqlOf(path.join(dir, f)), { onNotice: (n) => notices.push(n.message) }); }
  catch (e) { notices.forEach((m) => console.log(m)); say(false, f + ": " + e.message); return; }
  notices.filter((m) => /^(PASS|FAIL)/.test(m)).forEach((m) => { console.log(m); if (m.startsWith("FAIL")) fails++; });
}

(async () => {
  console.log("Preparo i database di prova…");
  const old = await build("0094_zzz");
  const neu = await build("9999");
  const has2fa = (await neu.query("select to_regprocedure('public.mfa_ok()') is not null as ok")).rows[0].ok;
  // has0098: chi non è l'agenzia né il cliente non legge più la riga dei viaggi pubblicati e il profilo intero
  // dell'agenzia (0098): per loro quelle due tabelle possono solo scendere.
  const has0098 = (await neu.query("select to_regprocedure('public.public_trip(text)') is not null as ok")).rows[0].ok;
  const same = async (desc, role, claims, mayShrink = []) => {
    const a = await visible(old, role, claims), b = await visible(neu, role, claims);
    // confronto per nome di tabella: le tabelle nate dopo (es. 0100) non ci sono «prima» e nei dati di prova sono vuote
    const al = a.split("\n"), bl = b.split("\n");
    const name = (l) => l.split(" ")[0];
    const bm = new Map(bl.map((l) => [name(l), l]));
    const added = bl.filter((l) => !al.some((x) => name(x) === name(l)));
    const pairs = al.map((l) => [l, bm.get(name(l)) ?? name(l) + " MANCA"]).concat(added.filter((l) => withData(l).length).map((l) => [name(l) + " (nuova)", l]));
    const bad = pairs.filter(([x, y]) => {
      if (x === y) return false;
      const [tx, nx] = x.split(" "), [ty, ny] = y.split(" ");
      return !(has0098 && tx === ty && mayShrink.includes(tx) && +ny <= +nx);
    });
    const shrunk = pairs.filter(([x, y]) => x !== y).length - bad.length;
    if (!bad.length) say(true, `${desc}: tutto come prima (${withData(b).length} tabelle con dati visibili)` + (shrunk ? `, ${shrunk} con meno righe (previsto)` : ""));
    else { say(false, desc); bad.forEach(([x, y]) => console.log("   prima " + x + "  dopo " + y)); }
  };
  const PUB = ["public.trips", "public.profiles"];
  // 0102: il cliente legge i suoi viaggi con client_trips(), non più dalla tabella (controlli in client_trip_checks.sql)
  const has0102 = (await neu.query("select to_regprocedure('public.client_trips()') is not null as ok")).rows[0].ok;
  // 0103: il cliente legge le sue schede con my_client_records(); degli altri professionisti si leggono solo nome e logo
  const has0103 = (await neu.query("select to_regprocedure('public.my_client_records()') is not null as ok")).rows[0].ok;
  // 0104: il cliente legge il profilo della sua agenzia con my_agency_profiles(), non più dalla tabella
  const has0104 = (await neu.query("select to_regprocedure('public.my_agency_profiles()') is not null as ok")).rows[0].ok;
  const CLIENT = [...(has0102 ? ["public.trips"] : []), ...(has0103 ? ["public.clients"] : []), ...(has0104 ? ["public.profiles"] : [])];
  const PRO = has0103 ? ["public.profiles"] : [];
  const none = async (desc, role, claims) => {
    const before = withData(await visible(old, role, claims)).length;
    const leak = withData(await visible(neu, role, claims));
    say(leak.length === 0, leak.length ? `${desc}: vede ancora ${leak.join(", ")}` : `${desc}: nessun dato (prima ne vedeva in ${before} tabelle)`);
  };
  console.log("== Prima e dopo, tabella per tabella");
  if (has2fa) {
    await neu.exec("update public.security_settings set mfa_required_pro = false");
    await none("Agenzia CON secondo passaggio, solo password (aal1)", "authenticated", cl(A, "aal1"));
    await same("Agenzia CON secondo passaggio, dopo il codice (aal2)", "authenticated", cl(A, "aal2"), PRO);
    await none("Cliente CON secondo passaggio, solo password", "authenticated", cl(C, "aal1"));
    await same("Cliente CON secondo passaggio, dopo il codice", "authenticated", cl(C, "aal2"), CLIENT);
  } else {
    await same("Agenzia (amministratore)", "authenticated", cl(A, "aal2"), PRO);
    await same("Cliente con il suo viaggio", "authenticated", cl(C, "aal2"), CLIENT);
  }
  await same("Agenzia SENZA secondo passaggio", "authenticated", cl(E, "aal1"), PUB);
  await same("Viaggiatore SENZA secondo passaggio", "authenticated", cl(D, "aal1"), PUB);
  await same("Visitatore non collegato", "anon", JSON.stringify({ role: "anon" }), PUB);
  await same("Server con chiave di servizio", "service_role", JSON.stringify({ role: "service_role" }));
  if (has2fa) {
    await neu.exec("update public.security_settings set mfa_required_pro = true");
    await none("Agenzia SENZA secondo passaggio, obbligatorio", "authenticated", cl(E, "aal1"));
    await same("Viaggiatore SENZA secondo passaggio (non è un professionista)", "authenticated", cl(D, "aal1"), PUB);
    await same("Agenzia CON secondo passaggio, dopo il codice", "authenticated", cl(A, "aal2"), PRO);
    await neu.exec("update public.security_settings set mfa_required_pro = false");
    console.log("== Controlli puntuali (verifica in due passaggi)");
    await runFile(neu, "mfa_aal2_checks.sql");
  }
  if (has0098) {
    console.log("== Pagina pubblica del viaggio (0098)");
    await runFile(neu, "public_trip_checks.sql");
  }
  console.log("== Pulizia dei file");
  await runFile(neu, "storage_cleanup_checks.sql");
  if ((await neu.query("select to_regclass('public.photo_library') is not null as ok")).rows[0].ok) {
    console.log("== Archivio delle foto (0101)");
    await runFile(neu, "photo_library_checks.sql");
  }
  if (has0102) {
    console.log("== Dati interni del viaggio nascosti al cliente (0102)");
    await runFile(neu, "client_trip_checks.sql");
  }
  if (has0103) {
    console.log("== Note della scheda cliente e profili dei professionisti (0103)");
    await runFile(neu, "private_data_checks.sql");
  }
  if (has0104) {
    console.log("== Profilo dell'agenzia visto dal cliente (0104)");
    await runFile(neu, "client_agency_checks.sql");
  }
  if ((await neu.query("select to_regprocedure('public.profiles_account_guard()') is not null as ok")).rows[0].ok) {
    console.log("== Il tipo di account non si cambia da soli (0106)");
    await runFile(neu, "account_guard_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0107"))) {
    console.log("== Due schede cliente con la stessa email (0107)");
    await runFile(neu, "claim_client_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0108"))) {
    console.log("== Fasi di vendita dei preventivi (0108)");
    await runFile(neu, "trip_sales_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0109"))) {
    console.log("== Lingua dei dispositivi per le notifiche (0109)");
    await runFile(neu, "push_langs_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0110"))) {
    console.log("== Database più veloce, stessi permessi (0110)");
    const before = await build("0109_zzz", false), after = await build("0110_zzz", false);
    // Le regole devono dire la stessa cosa: tolto «(select …)» attorno alle funzioni, il testo è identico
    const FN = "(?:auth\\.uid|my_company|my_team_role|is_team_member|is_platform_admin|is_current_user_professional)\\(\\)";
    const plain = (s) => (s ?? "").replace(new RegExp(`\\( ?SELECT (${FN}) AS \\w+\\)`, "gi"), "$1");
    const rules = async (db, norm = plain) => (await db.query("select tablename || '.' || policyname as k, permissive, roles::text as roles, cmd, qual, with_check from pg_policies where schemaname = 'public' order by 1")).rows
      .map((r) => [r.k, [r.permissive, r.roles, r.cmd, norm(r.qual), norm(r.with_check)].join(" | ")]);
    const REWRITTEN = ["trip_payments.trip_payments_select_as_client", "documents.documents_select_as_client"];
    const a = await rules(before), b = new Map(await rules(after));
    const changed = a.filter(([k, v]) => b.get(k) !== v && !REWRITTEN.includes(k)).map(([k]) => k);
    say(a.length === b.size && !changed.length, `Le ${a.length} regole di accesso dicono la stessa cosa di prima` + (changed.length ? ": cambiate " + changed.join(", ") : ""));
    const once = JSON.stringify(await rules(after, (s) => s));
    await after.exec(sqlOf(path.join(MIG, "0110_faster_database.sql")));
    say(once === JSON.stringify(await rules(after, (s) => s)), "Eseguirla due volte non cambia nulla");
    await runFile(neu, "database_speed_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0111"))) {
    console.log("== Lingua dell'email «Password dimenticata» (0111)");
    await runFile(neu, "mail_lang_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0112"))) {
    console.log("== Riconferme e risposte dei fornitori (0112)");
    await runFile(neu, "reconfirm_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0113"))) {
    console.log("== Preventivo rapido (0113)");
    await runFile(neu, "quick_quotes_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0114"))) {
    console.log("== Budget del cliente e totale della pratica (0114)");
    await runFile(neu, "trip_money_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0115"))) {
    console.log("== Contatti della carta intestata (0115)");
    await runFile(neu, "print_contacts_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0116"))) {
    console.log("== Quando richiamare il cliente (0116)");
    await runFile(neu, "trip_callbacks_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0118"))) {
    console.log("== Zefiro impara (0118)");
    await runFile(neu, "zefiro_learns_checks.sql");
    await runFile(neu, "web_finds_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0120"))) {
    console.log("== Casella Gmail collegata (0120)");
    await runFile(neu, "gmail_links_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0121"))) {
    console.log("== L'email del profilo segue quella di accesso (0121)");
    await runFile(neu, "login_email_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0122"))) {
    console.log("== Cronologia delle ricerche su internet (0122)");
    await runFile(neu, "web_history_checks.sql");
  }
  if (fs.readdirSync(MIG).some((f) => f.startsWith("0123"))) {
    console.log("== Risposte approvate, senza scadenza (0123)");
    await runFile(neu, "web_kept_checks.sql");
  }
  console.log(fails ? `${fails} controlli NON superati.` : "Fatto: tutti i test superati.");
  process.exit(fails ? 1 : 0);
})();
