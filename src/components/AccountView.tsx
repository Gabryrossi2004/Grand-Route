import Link from "next/link";
import { Bell, ChevronRight, ShieldCheck, Trash2 } from "lucide-react";
import PushNotificationToggle from "@/components/PushNotificationToggle";

// «Il mio account» per clienti e viaggiatori (e per l'app): notifiche, sicurezza, eliminazione dell'account, esci.
// Le scritte arrivano già tradotte dalla pagina.
export type AccountViewLabels = {
  title: string;
  notifications: string;
  notificationsHint: string;
  security: string;
  securityHint: string;
  delete: string;
  deleteHint: string;
};

export default function AccountView({ email, labels, signOut, extra }: { email?: string | null; labels: AccountViewLabels; signOut: React.ReactNode; extra?: React.ReactNode }) {
  const row = "flex items-center gap-3 rounded-2xl border border-gr-line bg-white p-4 shadow-sm transition active:scale-[0.99]";
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{labels.title}</h1>
      {email && <p className="mt-1 break-all text-sm text-slate-500">{email}</p>}

      <section className="mt-5 rounded-2xl border border-gr-line bg-white p-4 shadow-sm" aria-labelledby="acc-notif">
        <h2 id="acc-notif" className="flex items-center gap-2 text-base font-semibold text-gr-primary">
          <Bell size={18} className="text-gr-accent-strong" aria-hidden /> {labels.notifications}
        </h2>
        <p className="mb-3 mt-1 text-sm text-slate-600">{labels.notificationsHint}</p>
        <PushNotificationToggle />
      </section>

      {extra}

      <div className="mt-3 space-y-3">
        <Link href="/sicurezza" className={row}>
          <ShieldCheck size={20} className="shrink-0 text-gr-primary" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold text-gr-primary">{labels.security}</span>
            <span className="block text-sm text-slate-600">{labels.securityHint}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-slate-400" aria-hidden />
        </Link>
        <Link href="/sicurezza#elimina" className={row}>
          <Trash2 size={20} className="shrink-0 text-[#b0413e]" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold text-[#b0413e]">{labels.delete}</span>
            <span className="block text-sm text-slate-600">{labels.deleteHint}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-slate-400" aria-hidden />
        </Link>
      </div>

      <div className="mt-6 flex justify-center">{signOut}</div>
    </div>
  );
}
