import ModuleOffNotice from "@/components/ModuleOffNotice";

// Se la funzione è spenta (Impostazioni → Funzioni del gestionale) la pagina si apre lo stesso, con un avviso in cima
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ModuleOffNotice id="community" />
      {children}
    </>
  );
}
