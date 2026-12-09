import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { getProTexts } from "@/lib/i18n/server";
import { MODULES_TEXTS, type ComingSoonKind } from "@/lib/modules.texts";

// Sezioni riservate a chi ha aperto l'account o ai titolari.
const TITLE_OF: Record<ComingSoonKind, "comingTitle" | "ownerOnlyTitle" | "accountOpenerTitle" | "internalTitle" | "auditTitle"> = {
  coming: "comingTitle",
  ownerOnly: "ownerOnlyTitle",
  accountOpenerInvites: "accountOpenerTitle",
  internalOwner: "internalTitle",
  internalMember: "internalTitle",
  auditNeedsTeam: "auditTitle",
};
const TEXT_OF: Record<ComingSoonKind, "comingText" | "ownerOnlyText" | Exclude<ComingSoonKind, "coming" | "ownerOnly">> = {
  coming: "comingText",
  ownerOnly: "ownerOnlyText",
  accountOpenerInvites: "accountOpenerInvites",
  internalOwner: "internalOwner",
  internalMember: "internalMember",
  auditNeedsTeam: "auditNeedsTeam",
};

export default async function TeamComingSoon({ kind = "coming" }: { kind?: ComingSoonKind }) {
  const { t } = await getProTexts(MODULES_TEXTS);
  const title = t(TITLE_OF[kind]);
  const text = t(TEXT_OF[kind]);
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={15} aria-hidden /> {t("home")}
      </Link>
      <section className="rounded-2xl border border-gr-line bg-white p-6 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gr-cream text-gr-accent-strong">
          <Users size={22} aria-hidden />
        </span>
        <h1 className="mt-3 text-2xl font-medium tracking-tight text-gr-primary">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{text}</p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-hover"
        >
          {t("backHome")}
        </Link>
      </section>
    </div>
  );
}
