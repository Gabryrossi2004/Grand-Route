import AgencyLogo from "@/components/AgencyLogo";
import type { Lang } from "@/lib/i18n";
import type { Letterhead } from "@/lib/letterhead";
import Balloon from "./Balloon";

// Carta intestata «Classica» delle stampe: logo dell'agenzia (senza logo, la mongolfiera), nome, contatti e doppia riga oro.
// Niente fasce colorate, per non sprecare inchiostro. In fondo a ogni foglio ci sono il nome e il numero di pagina.

/** Titoli del foglio, uguali in tutte le stampe. */
export const SHEET_KIND = "text-xs font-medium text-[#8a5a12]";
export const SHEET_TITLE = "break-words font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight text-[#233c5e]";

// Il nome finisce dentro un foglio di stile: tutto ciò che non è una lettera o un numero si scrive in codice
const cssText = (s: string) => `"${s.replace(/[^\p{L}\p{N} ]/gu, (c) => `\\${c.codePointAt(0)!.toString(16)} `)}"`;

function pageStyle(name: string, lang: Lang, landscape: boolean) {
  const [page, of] = lang === "en" ? ["Page ", " of "] : ["Pagina ", " di "];
  const foot = "border-top: .2mm solid #c58f2d; padding-top: 2mm; vertical-align: top; font: 8pt sans-serif; color: #4d5a6d;";
  return `@media print { @page { ${landscape ? "size: A4 landscape; margin: 8mm 8mm 14mm;" : "margin: 12mm 14mm 17mm;"}
    @bottom-left { content: ${cssText(name)}; width: 70%; text-align: left; ${foot} }
    @bottom-right { content: "${page}" counter(page) "${of}" counter(pages); width: 30%; text-align: right; ${foot} } } }`;
}

export default function PrintLetterhead({
  head,
  lang,
  landscape = false,
  mode = "print",
  className = "",
}: {
  head: Letterhead;
  lang: Lang;
  landscape?: boolean;
  /** print: solo in stampa · both: anche sullo schermo · preview: solo un esempio, senza cambiare il foglio */
  mode?: "print" | "both" | "preview";
  className?: string;
}) {
  return (
    <div data-letterhead className={`${mode === "print" ? "hidden print:block" : ""} bg-white font-[family-name:var(--font-ui)] ${className}`}>
      {mode !== "preview" && <style>{pageStyle(head.name, lang, landscape)}</style>}
      <div className="flex items-center gap-5">
        {head.logoUrl ? <AgencyLogo src={head.logoUrl} shape={head.logoShape} size={68} className="!max-w-[45mm]" /> : <Balloon size={72} />}
        <p className="min-w-0 flex-1 break-words font-[family-name:var(--font-display)] text-[25px] font-semibold leading-tight text-[#233c5e]">{head.name}</p>
        {head.contacts && <p className="max-w-[45%] whitespace-pre-line text-right text-[11px] leading-relaxed text-[#4d5a6d] [overflow-wrap:anywhere]">{head.contacts}</p>}
      </div>
      <div aria-hidden className="mb-7 mt-4 h-[5px] border-b border-t-2 border-[#c58f2d]" />
    </div>
  );
}
