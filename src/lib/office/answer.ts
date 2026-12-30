import { getProTexts } from "@/lib/i18n/server";
import { OFFICE_TEXTS } from "./office.texts";

// Come arriva il file nel browser: da scaricare, con un nome leggibile. Se qualcosa non va, una pagina che lo dice.

export const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const EXCEL = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const EMAIL = "message/rfc822";

/** Un nome di file che va bene anche su Windows. */
export function fileName(parts: (string | null | undefined)[], ext: "docx" | "xlsx" | "eml"): string {
  const name = parts
    .map((p) => (p ?? "").normalize("NFC").replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" - ");
  return `${[...name].slice(0, 110).join("").replace(/[. ]+$/, "") || "Grand Route"}.${ext}`;
}

export function sendFile(data: Buffer, type: string, name: string): Response {
  const plain = name.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\%]/g, "") || "documento";
  const full = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": type, "Content-Length": String(data.length), "Content-Disposition": `attachment; filename="${plain}"; filename*=UTF-8''${full}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export async function sendProblem(what: "missing" | "failed"): Promise<Response> {
  const { t, lang } = await getProTexts(OFFICE_TEXTS);
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Grand Route</title><body style="font:16px/1.5 system-ui,sans-serif;background:#faf3e6;color:#233c5e;margin:0;padding:15vh 24px;text-align:center"><p style="font-size:20px;font-weight:600">${t(what)}</p>${what === "failed" ? `<p>${t("failedHint")}</p>` : ""}<p><a href="/dashboard" style="color:#8a5a12">${t("back")}</a></p></body></html>`;
  return new Response(html, { status: what === "missing" ? 404 : 500, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" } });
}

export const isId = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
