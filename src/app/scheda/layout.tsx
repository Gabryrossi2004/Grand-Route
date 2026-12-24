import type { ReactNode } from "react";
import VisitorLang from "@/components/VisitorLang";

export default function SharedSheetLayout({ children }: { children: ReactNode }) {
  return <VisitorLang>{children}</VisitorLang>;
}
