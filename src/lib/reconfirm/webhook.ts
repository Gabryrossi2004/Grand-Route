import { createHmac, timingSafeEqual } from "node:crypto";

type SvixHeaders = { id: string | null; timestamp: string | null; signature: string | null };
const TOLERANCE_S = 300;

/**
 * Controlla che l'avviso arrivi davvero da Resend (firma Svix: HMAC-SHA256 di «id.timestamp.corpo»).
 * `raw` è il corpo così com'è arrivato: rileggerlo e riscriverlo come JSON cambierebbe la firma.
 */
export function verifyWebhook(raw: string, h: SvixHeaders, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  if (!secret || !h.id || !h.timestamp || !h.signature) return false;
  const ts = Number(h.timestamp);
  if (!Number.isInteger(ts) || Math.abs(nowSeconds - ts) > TOLERANCE_S) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  if (!key.length) return false;
  const expected = createHmac("sha256", key).update(`${h.id}.${h.timestamp}.${raw}`).digest();
  return h.signature.split(" ").some((part) => {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
