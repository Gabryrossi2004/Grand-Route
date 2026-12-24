import type { ReactNode } from "react";
import { I18nProvider } from "@/components/I18nProvider";
import { clientAppMetadata } from "@/lib/appIdentity";

export const metadata = clientAppMetadata;

// Pagina pubblica del viaggio: per ora solo in italiano, come i testi dell'itinerario.
export default function PublicTripLayout({ children }: { children: ReactNode }) {
  return <I18nProvider lang="it">{children}</I18nProvider>;
}
