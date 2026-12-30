import { lookup } from "node:dns";
import { get } from "node:https";
import { BlockList, isIP } from "node:net";

// Scaricare una pagina scelta da una ricerca su internet: l'indirizzo non è nostro, quindi si accettano solo siti pubblici in
// https. Il controllo è sull'indirizzo a cui ci si collega davvero (non solo sul nome), rifatto a ogni rinvio.

const PRIVATE = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]] as const)
  PRIVATE.addSubnet(net, bits, "ipv4");
const PUBLIC_V6 = new BlockList();
PUBLIC_V6.addSubnet("2000::", 3, "ipv6");
const HIDDEN_V6 = new BlockList(); // indirizzi che ne nascondono uno IPv4 o riservati alla documentazione
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) HIDDEN_V6.addSubnet(net, bits, "ipv6");

export function isPublicAddress(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) return !PRIVATE.check(ip, "ipv4");
  return kind === 6 && PUBLIC_V6.check(ip, "ipv6") && !HIDDEN_V6.check(ip, "ipv6");
}
export function isPublicUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (isIP(host) ? !isPublicAddress(host) : !host.includes(".") || /\.(?:local|internal|localhost|arpa)\.?$/i.test(host)) return null;
    return url;
  } catch {
    return null;
  }
}

type Page = { url: string; type: string; body: Buffer };
/** Null se il sito non è pubblico, non risponde, manda altro o è troppo grande. «cut»: oltre il limite si tiene l'inizio (per le pagine). */
export async function safeFetch(raw: string, opts: { accept: RegExp; max: number; cut?: boolean; until?: number; hops?: number }): Promise<Page | null> {
  const url = isPublicUrl(raw);
  const { accept, max, cut = false, until = Date.now() + 8000, hops = 3 } = opts;
  if (!url || Date.now() >= until) return null;
  const answer = await new Promise<Page | { to: string } | null>((done) => {
    const request = get(
      url,
      {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)", Accept: "text/html,image/*;q=0.9,*/*;q=0.5", "Accept-Encoding": "identity", "Accept-Language": "en,it;q=0.8" },
        lookup: (host, options, found) =>
          lookup(host, { ...options, all: true }, (error, list) => {
            const ok = !error && list.length > 0 && list.every((a) => isPublicAddress(a.address));
            if (!ok) return found(error ?? Object.assign(new Error("indirizzo non pubblico"), { code: "ENOTPUBLIC" }), "", 4);
            if (options.all) return (found as unknown as (e: null, l: typeof list) => void)(null, list);
            found(null, list[0].address, list[0].family);
          }),
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const type = String(response.headers["content-type"] ?? "").toLowerCase();
        if (status >= 300 && status < 400 && response.headers.location) {
          response.destroy();
          try {
            return done({ to: new URL(response.headers.location, url).toString() });
          } catch {
            return done(null);
          }
        }
        if (status !== 200 || !accept.test(type) || (response.headers["content-encoding"] ?? "identity") !== "identity") {
          response.destroy();
          return done(null);
        }
        const parts: Buffer[] = [];
        let size = 0;
        const finish = () => done({ url: url.toString(), type, body: Buffer.concat(parts) });
        response.on("data", (part: Buffer) => {
          parts.push(part);
          size += part.length;
          if (size <= max) return;
          response.destroy();
          if (cut) finish();
          else done(null);
        });
        response.on("end", finish);
        response.on("error", () => done(null));
      },
    );
    const timer = setTimeout(() => request.destroy(new Error("tempo scaduto")), until - Date.now());
    request.on("close", () => clearTimeout(timer));
    request.on("error", () => done(null));
  });
  if (!answer || !("to" in answer)) return answer;
  return hops > 0 ? safeFetch(answer.to, { accept, max, cut, until, hops: hops - 1 }) : null;
}
