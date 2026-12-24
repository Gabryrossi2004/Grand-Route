import type { ReactNode } from "react";
import VisitorLang from "@/components/VisitorLang";
import { clientAppMetadata } from "@/lib/appIdentity";

export const metadata = clientAppMetadata;

// Pagina pubblica del viaggio: le etichette seguono la lingua di chi guarda, il programma resta come l'ha scritto l'agenzia.
export default function PublicTripLayout({ children }: { children: ReactNode }) {
  return <VisitorLang>{children}</VisitorLang>;
}
