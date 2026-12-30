// L'invio con Outlook, su un Windows vero ma senza Outlook: al suo posto un finto Outlook scritto in PowerShell, che annota
// quello che riceve e non spedisce niente. Uso: node prova/outlook.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const { cleanMail, sendMail } = createRequire(import.meta.url)("../outlook.cjs");

const mail = { to: ["mario@example.com", "anna@example.com"], subject: "Perù 🎈 $(calc)", text: "Perché no?\n\n'È' \"pronto\" <b> `$x`" };
const clean = cleanMail(mail);
assert.equal(clean.to, "mario@example.com; anna@example.com");
assert.match(clean.html, /<p style="margin:0">Perché no\?<\/p><p style="margin:0">&nbsp;<\/p><p style="margin:0">'È' &#34;pronto&#34; &#60;b&#62; `\$x`<\/p>/);
assert.equal(cleanMail({ ...mail, subject: "a\r\nBcc: x@y.it" }).subject, "a Bcc: x@y.it");
for (const bad of [null, "x", { ...mail, to: [] }, { ...mail, to: "a@b.it" }, { ...mail, to: ["a@b.it; c@d.it"] }, { ...mail, to: Array(11).fill("a@b.it") }, { ...mail, text: " " }, { ...mail, subject: 3 }]) assert.equal(cleanMail(bad), null);
console.log("✓ la pagina può chiedere solo un'email scritta bene");

if (process.platform !== "win32") {
  assert.equal(await sendMail(mail), "no");
  console.log("Fuori da Windows ci si ferma qui.");
  process.exit(0);
}
const temporary = () => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith("zefiro-email-"));
assert.equal(await sendMail(mail), "no");
assert.deepEqual(temporary(), []);
console.log("✓ senza Outlook classico risponde no, e non lascia file");

const out = path.join(os.tmpdir(), "zefiro-prova-outlook.json");
process.env.GR_PROVA = out;
// «left»: quante email restano in uscita; «send»: cosa succede inviando
const fake = ({ left = 0, send = "", known = "$true" } = {}) => `
function Start-Sleep { }
function New-Object { param($ComObject)
  if ($ComObject -ne 'Outlook.Application') { throw 'altro programma' }
  $r = [pscustomobject]@{}
  $r | Add-Member ScriptMethod ResolveAll { ${known} }
  $m = [pscustomobject]@{ To = ''; Subject = ''; HTMLBody = ''; Recipients = $r }
  $m | Add-Member ScriptMethod Send { ${send}
    [IO.File]::WriteAllText($env:GR_PROVA, ([pscustomobject]@{ to = $this.To; subject = $this.Subject; html = $this.HTMLBody } | ConvertTo-Json)) }
  $s = [pscustomobject]@{}
  $s | Add-Member ScriptMethod GetDefaultFolder { param($n) [pscustomobject]@{ Items = [pscustomobject]@{ Count = ${left} } } }
  $s | Add-Member ScriptMethod SendAndReceive { param($p) }
  $o = [pscustomobject]@{ mail = $m; Session = $s }
  $o | Add-Member ScriptMethod CreateItem { param($k) $this.mail }
  $o
}
`;
for (const [what, how, answer, gone] of [
  ["inviata", {}, "sent", true],
  ["ancora in uscita", { left: 1 }, "queued", true],
  ["errore mentre invia: non si può dire che non è partita", { send: "throw 'rete'" }, "unsure", false],
  ["indirizzo rifiutato da Outlook: non è partito niente", { known: "$false" }, "no", false],
]) {
  fs.rmSync(out, { force: true });
  assert.equal(await sendMail(mail, fake(how)), answer, what);
  assert.equal(fs.existsSync(out), gone, what);
  if (gone) assert.deepEqual(JSON.parse(fs.readFileSync(out, "utf8")), clean);
  console.log(`✓ ${what}`);
}
assert.deepEqual(temporary(), []);
fs.rmSync(out, { force: true });
