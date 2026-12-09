import { getCachedUser } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import AccountView from "@/components/AccountView";
import LanguageSwitch from "@/components/LanguageSwitch";
import { ClientSignOutForm } from "@/components/ClientOfflineSupport";
import { clientSignOut } from "../actions";

export const metadata = { title: "Il mio account" };

export default async function ClientAccountPage() {
  const { t } = await getT();
  const user = await getCachedUser();
  return (
    <AccountView
      email={user?.email}
      labels={{
        title: t("account.title"),
        notifications: t("account.notifications"),
        notificationsHint: t("account.notificationsHint"),
        security: t("account.security"),
        securityHint: t("account.securityHint"),
        delete: t("account.delete"),
        deleteHint: t("account.deleteHint"),
      }}
      extra={
        <div className="mt-3 flex justify-end">
          <LanguageSwitch />
        </div>
      }
      signOut={
        <ClientSignOutForm
          action={clientSignOut}
          label={t("common.logout")}
          className="rounded-full border border-gr-line bg-white px-6 py-2.5 text-sm font-semibold text-gr-muted transition hover:text-gr-primary"
        />
      }
    />
  );
}
