// In stampa resta solo l'elemento indicato (una finestra aperta sopra la pagina): il resto sparisce davvero, senza lasciare fogli
// bianchi. I contenitori della finestra tornano normali, altrimenti il browser la ripete uguale su ogni foglio.
export default function PrintOnly({ selector: s }: { selector: string }) {
  return (
    <style>{`@media print {
      body *:not(:has(${s})):not(${s}):not(${s} *) { display: none !important; }
      body *:has(${s}) { display: block !important; position: static !important; margin: 0 !important; padding: 0 !important; max-width: none !important; min-height: 0 !important; background: none !important; backdrop-filter: none !important; }
      ${s} { display: block !important; max-width: none !important; max-height: none !important; overflow: visible !important; box-shadow: none !important; border-radius: 0 !important; }
      ${s} .overflow-y-auto { overflow: visible !important; }
    }`}</style>
  );
}
