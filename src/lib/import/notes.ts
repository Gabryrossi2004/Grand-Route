// Note di un viaggio importato (viste solo dall'agenzia): una per riga, «• …», precedute dal nome del file da cui arrivano.

export const importedNotes = (notes: string | null) => /^• (?:Dal file|From the file) «/.test(notes ?? "");

export function toNotes(lines: string[], fileName: string, lang: "it" | "en"): string | null {
  const list = lines.map((l) => l.replace(/^•\s*/, "").trim()).filter(Boolean);
  return list.length ? [`${lang === "en" ? "From the file" : "Dal file"} «${fileName}»`, ...list].map((l) => `• ${l}`).join("\n") : null;
}
