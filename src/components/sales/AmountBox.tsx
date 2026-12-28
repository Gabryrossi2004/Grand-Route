"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useI18n } from "@/components/I18nProvider";
import { parseAmount } from "@/lib/quickQuote";

export const BOX = "w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-2 text-sm outline-none focus:border-gr-accent focus:ring-1 focus:ring-gr-accent";

// Una casella con un importo: mentre si scrive mostra il testo così com'è, uscendo il numero in bella copia.
// Entrando il testo non cambia, così i tasti battuti in fretta non si perdono; il primo clic lo seleziona tutto, come fa il tasto Tab.
export default function AmountBox({
  value,
  onChange,
  onKeyDown,
  id,
  label,
  cell,
  calculated = false,
  decimals = 2,
  positive = false,
  whole,
  className = "",
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  id?: string;
  label?: string; // il nome per chi usa un lettore di schermo, se non c'è già una <label>
  cell?: string;
  calculated?: boolean; // in corsivo: l'ha calcolato il sito
  decimals?: 0 | 2; // decimali sempre visibili
  positive?: boolean; // niente numeri sotto zero
  whole?: number; // solo numeri interi, da 1 a questo
  className?: string;
}) {
  const { lang, locale } = useI18n();
  const [draft, setDraft] = useState<string | null>(null);
  const entered = useRef(false);
  const read = (text: string) => {
    const v = parseAmount(text, lang);
    if (v !== null && ((positive && v < 0) || (whole && !(Number.isInteger(v) && v >= 1 && v <= whole)))) return NaN;
    return v;
  };
  const invalid = draft !== null && Number.isNaN(read(draft));
  const shown = value === null ? "" : value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: 2 });
  return (
    <input
      id={id}
      aria-label={label}
      aria-invalid={invalid || undefined}
      data-cell={cell}
      inputMode={whole ? "numeric" : "decimal"}
      autoComplete="off"
      value={draft ?? shown}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = read(e.target.value);
        if (!Number.isNaN(v)) onChange(v);
      }}
      onFocus={() => {
        entered.current = true;
      }}
      onClick={(e) => {
        const box = e.currentTarget;
        if (entered.current && box.selectionStart === box.selectionEnd) box.select();
        entered.current = false;
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={onKeyDown}
      className={`${BOX} text-right tabular-nums ${className} ${calculated && draft === null ? "italic text-slate-600" : ""} ${invalid ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
    />
  );
}
