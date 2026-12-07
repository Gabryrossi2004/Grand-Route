import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import HeaderAutoHide from "@/components/HeaderAutoHide";
import { Globe2, Luggage, Plus, Store, UserRound } from "lucide-react";
import MobileTabBar from "@/components/MobileTabBar";
import { travelerSignOut } from "../actions";
import { redirectIfSuspended } from "@/lib/suspension";

export const metadata = { title: "Area viaggiatori" };

// Area dei viaggiatori privati. Chi non lo è viene rimandato alla sua area.
export default async function TravelerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCachedUser();
  if (!user) redirect("/clienti?next=/viaggiatore");
  const supabase = await createClient();
  const [, { data: profile }] = await Promise.all([
    redirectIfSuspended(),
    supabase.from("profiles").select("is_traveler, is_professional").eq("id", user.id).maybeSingle(),
  ]);
  if (profile && !profile.is_traveler) redirect(profile.is_professional ? "/dashboard" : "/client");

  const link = "rounded-full px-3 py-1.5 font-medium text-[#6b5f4a] transition hover:bg-[#faf3e6] hover:text-[#233c5e]";
  return (
    <div data-ui="client" className="relative min-h-screen bg-gradient-to-br from-[#faf3e6] via-[#f7efdd] to-[#edddb8]">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 left-[-8%] h-96 w-96 rounded-full bg-[#233c5e]/10 blur-3xl" />
        <div className="absolute bottom-[-15%] right-[-8%] h-96 w-96 rounded-full bg-[#cda876]/20 blur-3xl" />
      </div>
      <HeaderAutoHide className="bg-[#faf3e6]/80 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-3 sm:px-4 sm:py-4">
          <Link href="/viaggiatore" className="flex shrink-0 items-center gap-2 text-[#233c5e]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#cda876]" />
            <span className="font-[family-name:var(--font-display)] text-base font-semibold tracking-wide sm:text-xl">Grand Route</span>
          </Link>
          <form action={travelerSignOut} className="sm:hidden">
            <button type="submit" className="rounded-full border border-[#e6d7bb] bg-white px-3 py-1.5 text-[13px] font-medium text-[#756548] hover:text-[#233c5e]">
              Esci
            </button>
          </form>
          <nav className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#e6d7bb] bg-white p-1 text-sm sm:flex">
            <Link href="/viaggiatore" className={link}>
              Viaggi
            </Link>
            <Link href="/viaggiatore/agenzie" className={link}>
              Agenzie
            </Link>
            <Link href="/viaggiatore/mappamondo" className={link}>
              Mappamondo
            </Link>
            <Link href="/viaggiatore/nuovo" className={link}>
              Nuovo
            </Link>
            <Link href="/viaggiatore/account" className={link}>
              Account
            </Link>
            <form action={travelerSignOut}>
              <button type="submit" className="rounded-full px-3 py-1.5 font-medium text-[#756548] transition hover:bg-[#faf3e6] hover:text-[#233c5e]">
                Esci
              </button>
            </form>
          </nav>
        </div>
      </HeaderAutoHide>
      <MobileTabBar
        items={[
          { href: "/viaggiatore", label: "Viaggi", icon: <Luggage size={19} />, exact: true, also: ["/viaggiatore/viaggi"] },
          { href: "/viaggiatore/agenzie", label: "Agenzie", icon: <Store size={19} /> },
          { href: "/viaggiatore/mappamondo", label: "Mappamondo", icon: <Globe2 size={19} /> },
          { href: "/viaggiatore/nuovo", label: "Nuovo", icon: <Plus size={19} /> },
          { href: "/viaggiatore/account", label: "Account", icon: <UserRound size={19} /> },
        ]}
      />
      <main className="relative mx-auto max-w-4xl px-3 pb-28 pt-4 sm:px-4 sm:pb-16">
        {children}
        <p className="mt-10 text-center text-xs text-slate-400 print:hidden">
          <Link href="/sicurezza" className="underline underline-offset-2 hover:text-[#233c5e]">Sicurezza dell&apos;account: verifica in due passaggi</Link>
        </p>
      </main>
    </div>
  );
}
