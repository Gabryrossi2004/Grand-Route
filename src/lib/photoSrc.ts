// Le foto di Wikimedia si salvano a 1280 px; nelle schede si mostrano a 960 px (misura standard già pronta su Wikimedia),
// quasi la metà dei byte da scaricare con la stessa resa nel riquadro.
export function photoSrc(url: string, width = 960): string {
  return url.replace(/(\/thumb\/.+\/)\d+px-([^/]+)$/, `$1${width}px-$2`);
}

export const isWikimedia = (url: string) => url.startsWith("https://upload.wikimedia.org/");
export const isPexels = (url: string) => url.startsWith("https://images.pexels.com/");
// Foto prese da archivi esterni (Wikimedia, Pexels): già nella misura giusta, si mostrano senza ottimizzazione di Vercel
export const isExternalPhoto = (url: string) => isWikimedia(url) || isPexels(url);

// Versione piccola di una foto esterna (miniature)
export function thumbOf(url: string, width = 500): string {
  if (isWikimedia(url)) return photoSrc(url, width);
  if (isPexels(url)) return `${url.replace(/\?.*$/, "")}?auto=compress&cs=tinysrgb&w=${width}`;
  return url;
}

// Pubblico dominio e CC0 non chiedono di citare l'autore
export const needsCredit = (license: string) => !/public domain|pubblico dominio|^pd\b|cc0/i.test(license);
