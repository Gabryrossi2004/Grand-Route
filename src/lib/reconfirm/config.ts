// Riconferme inviate dal sito, con la risposta che torna qui. Si accende solo quando su Vercel ci sono tutte le impostazioni
// (docs/RISPOSTE-FORNITORI.md); senza, il pulsante «Email» apre il programma di posta come sempre.

/** Dominio che riceve le risposte, es. risposte.grandroute.it. */
export function replyDomain(): string | null {
  const domain = (process.env.RECONFIRM_REPLY_DOMAIN ?? "").trim().toLowerCase();
  const ready = domain && process.env.RESEND_API_KEY && process.env.RESEND_WEBHOOK_SECRET && process.env.CRON_SECRET;
  return ready && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain) ? domain : null;
}

export const replyAddress = (token: string, domain: string) => `r-${token}@${domain}`;

/** Il codice della richiesta, dagli indirizzi a cui è arrivata la risposta. */
export function tokenFrom(addresses: string[], domain: string): string | null {
  for (const a of addresses) {
    const m = /<?r-([0-9a-f]{32})@([a-z0-9.-]+)>?\s*$/i.exec(a.trim());
    if (m && m[2].toLowerCase() === domain) return m[1].toLowerCase();
  }
  return null;
}
