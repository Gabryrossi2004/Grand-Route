import { getCachedUser } from "@/lib/supabase/server";
import AccountView from "@/components/AccountView";
import { travelerSignOut } from "../../actions";

export const metadata = { title: "Il mio account" };

export default async function TravelerAccountPage() {
  const user = await getCachedUser();
  return (
    <AccountView
      email={user?.email}
      labels={{
        title: "Il mio account",
        notifications: "Notifiche",
        notificationsHint: "Ricevi un avviso sul telefono per i tuoi viaggi e per i messaggi delle agenzie.",
        security: "Sicurezza e accesso",
        securityHint: "Verifica in due passaggi con un'app di autenticazione.",
        delete: "Elimina l'account",
        deleteHint: "Cancella il tuo accesso, i tuoi viaggi e i tuoi dati, quando vuoi.",
      }}
      signOut={
        <form action={travelerSignOut}>
          <button type="submit" className="rounded-full border border-[#e6d7bb] bg-white px-6 py-2.5 text-sm font-semibold text-[#756548] transition hover:text-[#233c5e]">
            Esci
          </button>
        </form>
      }
    />
  );
}
