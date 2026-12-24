import type { ReactNode } from "react";
import VisitorLang from "@/components/VisitorLang";

export default function ReferralLayout({ children }: { children: ReactNode }) {
  return <VisitorLang>{children}</VisitorLang>;
}
