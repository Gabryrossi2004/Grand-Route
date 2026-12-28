// Riconferme inviate dal sito, con la risposta che torna qui. Si accende solo quando su Vercel ci sono tutte le impostazioni
// (docs/RISPOSTE-FORNITORI.md); senza, il pulsante «Email» apre il programma di posta come sempre.

/** Dominio che riceve le risposte, es. abc.resend.app. */
export function replyDomain(): string | null {
  const domain = (process.env.RECONFIRM_REPLY_DOMAIN ?? "").trim().toLowerCase();
  const ready = domain && process.env.RESEND_API_KEY && process.env.RESEND_WEBHOOK_SECRET && process.env.CRON_SECRET;
  return ready && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain) ? domain : null;
}

/** Col nome dell'agenzia davanti: chi preme «Rispondi» vede quello, non il codice. Senza i segni che spezzerebbero l'indirizzo. */
export function replyAddress(token: string, domain: string, name: string): string {
  const clean = name.replace(/[\p{Cc}"<>()[\]\\,;:@]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  const address = `r-${token}@${domain}`;
  return clean ? `${clean} <${address}>` : address;
}

/**
 * Il codice della richiesta, dagli indirizzi a cui è arrivata la risposta. Vale anche l'indirizzo già pronto di Resend: il nostro
 * dominio è un rimando (CNAME) a quello, e qualche programma di posta scrive l'indirizzo d'arrivo al posto del nostro.
 */
export function tokenFrom(addresses: string[], domain: string): string | null {
  for (const a of addresses) {
    const m = /(?:^|[<\s])r-([0-9a-f]{32})@([a-z0-9.-]+)>?\s*$/i.exec(a.trim());
    const at = m?.[2].toLowerCase();
    if (m && at && (at === domain || /^[a-z0-9-]+\.resend\.app$/.test(at))) return m[1].toLowerCase();
  }
  return null;
}
