/** Un importo scritto a mano, all'italiana o all'inglese: «3.500,00 €», «1,234.50», «€ 2500», «1.250» (milleduecentocinquanta). */
export function toAmount(raw: string): number | null {
  let s = raw.replace(/[^\d.,-]/g, "");
  if (!/\d/.test(s) || s.startsWith("-")) return null;
  const dec = s.match(/[.,](\d{1,2})$/);
  s = dec ? `${s.slice(0, -dec[0].length).replace(/[.,]/g, "")}.${dec[1]}` : s.replace(/[.,]/g, "");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 10_000_000 ? Math.round(n * 100) / 100 : null;
}
