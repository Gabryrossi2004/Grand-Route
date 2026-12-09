import { Fragment } from "react";

// Testo tradotto con parti in grassetto: "Si annulla fino al <b>{date}</b>" → «Si annulla fino al **3 mag**».
// Così la frase resta intera nei testi (l'ordine delle parole cambia tra italiano e inglese).
export default function Bold({ text }: { text: string }) {
  const parts = text.split(/<b>(.*?)<\/b>/);
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}
