import type { TKey } from "@/lib/i18n";

const LINK = /\[([^\]\n]{1,120})\]\((https:\/\/[^\s)]+)\)|https:\/\/[^\s<>"'«»]+/g;

function linkLabel(url: string, t: (key: TKey) => string) {
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname === "maps.app.goo.gl" || (hostname === "goo.gl" && pathname.startsWith("/maps"))) return t("map.google");
    if (/(^|\.)google\.[a-z.]+$/.test(hostname) && (hostname.startsWith("maps.") || pathname.startsWith("/maps"))) return t("map.google");
    return hostname.replace(/^www\./, "");
  } catch {
    return t("map.link");
  }
}

// Testo di una risposta di Zefiro (o di un dettaglio del programma): gli indirizzi web diventano link da toccare (solo https), il resto resta testo semplice.
export default function ChatText({ text, t, linkClassName = "font-medium text-gr-primary underline underline-offset-2" }: { text: string; t: (key: TKey) => string; linkClassName?: string }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const raw = m[2] ?? m[0];
    const url = m[2] ? raw : raw.replace(/[.,;:!?)\]]+$/, "");
    const end = m[2] ? m.index + m[0].length : m.index + url.length;
    out.push(text.slice(last, m.index));
    out.push(
      <a key={m.index} href={url} target="_blank" rel="noopener noreferrer" className={linkClassName}>
        {m[1] ?? linkLabel(url, t)}
      </a>,
    );
    last = end;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}
