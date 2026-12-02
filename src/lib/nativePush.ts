// Le iscrizioni alle notifiche delle app native stanno nella stessa tabella di quelle del browser (push_subscriptions),
// con l'indirizzo «fcm:<codice del dispositivo>»: così tutte le funzioni che trovano i destinatari valgono anche per le app.
export const NATIVE_ENDPOINT_PREFIX = "fcm:";
export const NATIVE_TOKEN_RE = /^[A-Za-z0-9:_\-.]{20,4096}$/;
