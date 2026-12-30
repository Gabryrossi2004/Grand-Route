// Gli indirizzi dei file Word, Excel e delle email per Outlook (src/app/dashboard/scarica): li usano i pulsanti e Zefiro
export const DOWNLOADS = "/dashboard/scarica/";
export const isDownload = (href: string) => href.startsWith(DOWNLOADS);
export const tripWordHref = (id: string) => `${DOWNLOADS}viaggio/${id}`;
/** Senza dire altro è la versione per il cliente, senza netto e commissione. */
export const quoteWordHref = (id: string, opts: { internal?: boolean; notes?: boolean } = {}) => `${DOWNLOADS}preventivo/${id}${opts.internal ? "?interno=1" : opts.notes ? "?note=1" : ""}`;
/** Le email per Outlook, con il Word allegato. Quella del preventivo è sempre per il cliente. */
export const tripEmailHref = (id: string) => `${DOWNLOADS}email/viaggio/${id}`;
export const quoteEmailHref = (id: string, opts: { notes?: boolean } = {}) => `${DOWNLOADS}email/preventivo/${id}${opts.notes ? "?note=1" : ""}`;
export const excelHref = (list: "clienti" | "viaggi" | "preventivi" | "pagamenti") => `${DOWNLOADS}excel/${list}`;
