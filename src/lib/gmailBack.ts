// L'indirizzo a cui Google rimanda: deve essere identico a quello registrato su Google (docs/GMAIL.md)
export const GMAIL_COOKIE = "gr_gmail";
export const GMAIL_COOKIE_PATH = "/dashboard/gmail";
export function siteOrigin(request: Request): string {
  const pro = process.env.NEXT_PUBLIC_PRO_HOST;
  if (pro) return `https://${pro}`;
  const url = new URL(request.url);
  return `${url.protocol}//${request.headers.get("host") ?? url.host}`;
}
export const backUrl = (request: Request) => `${siteOrigin(request)}${GMAIL_COOKIE_PATH}/ritorno`;
export const cardUrl = (request: Request, how: string) => `${siteOrigin(request)}/dashboard/settings/personalizza?gmail=${how}#gmail`;
