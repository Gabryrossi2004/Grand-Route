// Sentry nel browser (segnalazione degli errori), caricato SOLO quando serve.
//
// Prima Sentry veniva scaricato all'apertura di ogni pagina: era il file più grande (circa 400 KB su 650 KB di
// JavaScript della pagina iniziale). Ora la pagina si limita ad ascoltare gli errori; al primo errore vero scarica
// Sentry, lo avvia e gli manda gli errori raccolti fino a quel momento. Chi non incontra errori (quasi tutti) non lo
// scarica mai. Gli errori lato server restano segnalati come prima (src/instrumentation.ts).
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && typeof window !== "undefined") {
  const queue: unknown[] = [];
  let loading = false;

  const flush = () => {
    if (loading) return;
    loading = true;
    import("@sentry/nextjs")
      .then((Sentry) => {
        Sentry.init({ dsn, tracesSampleRate: 0 });
        // da qui in poi Sentry ascolta da solo: i nostri ascoltatori si tolgono
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
        for (const err of queue.splice(0)) Sentry.captureException(err);
      })
      .catch(() => {
        /* senza Sentry il sito funziona lo stesso */
      });
  };

  const onError = (event: ErrorEvent) => {
    // errori di caricamento di immagini o script senza un vero errore JavaScript: si ignorano
    if (!event.error) return;
    if (queue.length < 20) queue.push(event.error);
    flush();
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    if (queue.length < 20) queue.push(event.reason);
    flush();
  };

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
}
