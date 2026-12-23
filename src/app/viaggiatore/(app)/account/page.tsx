import { getCachedUser } from "@/lib/supabase/server";
import AccountView from "@/components/AccountView";
import { travelerSignOut } from "../../actions";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(TRAVELER_TEXTS)).t("accountTitle") };
}

export default async function TravelerAccountPage() {
  const { t } = await getProTexts(TRAVELER_TEXTS);
  const user = await getCachedUser();
  return (
    <AccountView
      email={user?.email}
      labels={{
        title: t("accountTitle"),
        notifications: t("notifications"),
        notificationsHint: t("notificationsHint"),
        security: t("securityTitle"),
        securityHint: t("securityHint"),
        delete: t("deleteTitle"),
        deleteHint: t("deleteHint"),
      }}
      signOut={
        <form action={travelerSignOut}>
          <button type="submit" className="rounded-full border border-gr-line bg-white px-6 py-2.5 text-sm font-semibold text-gr-muted transition hover:text-gr-primary">
            {t("logout")}
          </button>
        </form>
      }
    />
  );
}
