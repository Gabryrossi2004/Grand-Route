// Invia un'email con Outlook classico, dalla casella dell'agenzia: solo quando chi usa Zefiro ha riletto il testo e premuto Invia.
// Si parla con Outlook come fa Office, attraverso il PowerShell che c'è in ogni Windows. Il nuovo Outlook non lo permette:
// in quel caso si risponde «no» e la pagina apre il programma di posta con il testo già scritto.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const WAIT = 90_000; // Outlook chiuso: si deve aprire, collegare e inviare

// I dati stanno in un file e non nel comando: così un testo non può diventare un'istruzione.
// Dopo Send() qualsiasi errore vuol dire «in uscita», mai «no»: altrimenti l'email verrebbe riproposta e partirebbe due volte.
// Se Outlook era chiuso si aspetta che la Posta in uscita si svuoti, perché quando finiamo si richiude.
const SCRIPT = `
$ErrorActionPreference = 'Stop'
$sent = $false
try {
  $d = [IO.File]::ReadAllText($env:GR_EMAIL, [Text.Encoding]::UTF8) | ConvertFrom-Json
  $open = [bool](Get-Process OUTLOOK -ErrorAction SilentlyContinue)
  $outlook = New-Object -ComObject Outlook.Application
  $session = $outlook.Session
  $mail = $outlook.CreateItem(0)
  $mail.To = $d.to
  $mail.Subject = $d.subject
  $mail.HTMLBody = $d.html
  if (-not $mail.Recipients.ResolveAll()) { throw 'destinatario non accettato' }
  [IO.File]::WriteAllText($env:GR_EMAIL + '.invio', '1')
  $mail.Send()
  $sent = $true
  $out = $session.GetDefaultFolder(4)
  if (-not $open) { $session.SendAndReceive($false) }
  $tries = if ($open) { 20 } else { 100 }
  while ($out.Items.Count -gt 0 -and $tries -gt 0) { Start-Sleep -Milliseconds 500; $tries-- }
  if ($out.Items.Count -gt 0) { exit 3 }
} catch { [Console]::Error.WriteLine($_.Exception.Message); if ($sent) { exit 3 } else { exit 1 } }
exit 0
`;

const ADDRESS = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

/** Solo quello che serve, e scritto bene: qualunque cosa chieda la pagina. */
function cleanMail(m) {
  const to = m?.to;
  if (!Array.isArray(to) || !to.length || to.length > 10 || !to.every((a) => typeof a === "string" && a.length <= 254 && ADDRESS.test(a))) return null;
  if (typeof m.subject !== "string" || typeof m.text !== "string" || !m.text.trim() || m.text.length > 20_000) return null;
  const safe = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const lines = m.text.replace(/\r\n?/g, "\n").trim().split("\n").map((l) => `<p style="margin:0">${safe(l.trim()) || "&nbsp;"}</p>`);
  return { to: to.join("; "), subject: m.subject.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, 200), html: `<html><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt">${lines.join("")}</body></html>` };
}

function run(command, env) {
  return new Promise((done) => {
    // il percorso intero: un «powershell.exe» messo altrove non viene usato
    const exe = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const child = spawn(exe, ["-NoProfile", "-NonInteractive", "-Command", command], { windowsHide: true, timeout: WAIT, env: { ...process.env, ...env }, stdio: ["ignore", "ignore", "pipe"] });
    let why = "";
    child.stderr.on("data", (d) => (why = (why + d).slice(0, 2000)));
    child.on("error", (e) => done({ code: 1, why: e.message }));
    child.on("close", (code) => done({ code, why }));
  });
}

/** «sent», «queued» (è in uscita), «unsure» (interrotta a metà), «no» (non è partito niente). «before» serve solo alle prove. */
async function sendMail(raw, before = "") {
  const mail = cleanMail(raw);
  if (!mail || process.platform !== "win32") return "no";
  let dir = null;
  try {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "zefiro-email-"));
    const facts = path.join(dir, "email.json");
    fs.writeFileSync(facts, JSON.stringify(mail));
    const { code, why } = await run(before + SCRIPT, { GR_EMAIL: facts });
    if (code === 0) return "sent";
    console.warn("[outlook]", code, why.trim());
    if (code === 3) return "queued";
    // arrivati al momento dell'invio non si può più dire che non è partita
    return fs.existsSync(`${facts}.invio`) ? "unsure" : "no";
  } catch (e) {
    console.warn("[outlook]", e.message);
    return "no";
  } finally {
    if (dir) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

module.exports = { cleanMail, sendMail };
