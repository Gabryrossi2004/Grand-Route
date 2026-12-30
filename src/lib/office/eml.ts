// Un'email pronta da aprire in Outlook: destinatario, oggetto, testo e allegato. Con «X-Unsent: 1» si apre come bozza da inviare.
// Solo caratteri ASCII: il nuovo Outlook perde testo e allegati se il file contiene lettere accentate scritte così come sono.
// Niente mittente e niente Message-ID: li mette Outlook, con la casella dell'agenzia.

export type Draft = { to?: string | null; subject: string; text: string; attachment?: { name: string; type: string; data: Buffer } | null };

const base64 = (data: Buffer) => data.toString("base64").replace(/.{76}/g, "$&\r\n").trimEnd();

/** Un indirizzo solo e scritto bene, altrimenti niente: lo mette l'agenzia. */
export function oneAddress(raw: string | null | undefined): string | null {
  const a = (raw ?? "").trim();
  return a.length <= 254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(a) ? a : null;
}

/** L'oggetto, a pezzi di 75 caratteri al massimo come chiede lo standard (RFC 2047), senza spezzare una lettera. */
function header(raw: string): string {
  const words: string[] = [];
  let part = "";
  for (const c of raw.replace(/[\p{Cc}\s]+/gu, " ").trim()) {
    if (Buffer.byteLength(part + c) > 42) {
      words.push(part);
      part = "";
    }
    part += c;
  }
  return [...words, part].map((w) => `=?utf-8?B?${Buffer.from(w).toString("base64")}?=`).join("\r\n ");
}

/** Il nome dell'allegato senza accenti: così lo leggono tutti i programmi di posta. */
function plainName(name: string): string {
  const ext = name.match(/\.\w+$/)?.[0] ?? "";
  const stem = name.slice(0, name.length - ext.length).normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "").replace(/\s+/g, " ").replace(/^[\s-]+|[\s-]+$/g, "");
  return `${stem || "Grand Route"}${ext}`;
}

const html = (text: string) =>
  `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt">${text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => `<p style="margin:0">${l.trim() ? l.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[^\x20-\x7e]/gu, (c) => `&#${c.codePointAt(0)};`) : "&nbsp;"}</p>`)
    .join("")}</body></html>`;

export function outlookDraft({ to, subject, text, attachment }: Draft): Buffer {
  const address = oneAddress(to);
  const edge = "=_grandroute_bozza"; // «=_» non può comparire in un testo base64
  const file = attachment && { ...attachment, name: plainName(attachment.name) };
  return Buffer.from(
    [
      ...(address ? [`To: ${address}`] : []),
      `Subject: ${header(subject)}`,
      "X-Unsent: 1",
      "MIME-Version: 1.0",
      `Content-Type: multipart/mixed; boundary="${edge}"`,
      "",
      `--${edge}`,
      'Content-Type: text/html; charset="utf-8"',
      "Content-Transfer-Encoding: base64",
      "",
      base64(Buffer.from(html(text))),
      ...(file
        ? [`--${edge}`, `Content-Type: ${file.type};`, ` name="${file.name}"`, "Content-Transfer-Encoding: base64", "Content-Disposition: attachment;", ` filename="${file.name}"`, "", base64(file.data)]
        : []),
      `--${edge}--`,
      "",
    ].join("\r\n"),
    "latin1",
  );
}
