import { clientAppMetadata } from "@/lib/appIdentity";

// Area viaggiatori (chi organizza da solo): fa parte dell'app dei clienti
export const metadata = clientAppMetadata;

export default function TravelerRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
