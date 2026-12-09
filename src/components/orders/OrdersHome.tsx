import Link from "next/link";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import OrdersBoard from "@/components/orders/OrdersBoard";
import type { OrderPartner, OrderRow } from "@/lib/orders/shared";
import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "./orders.texts";

// Pagina degli ordini, per chi svolge i servizi («lavori») e per chi li compra («ordini»)
export default async function OrdersHome({ role, base, invoiceBase, switchHref }: { role: "seller" | "buyer"; base: string; invoiceBase: string; switchHref?: { href: string; label: string } }) {
  const { t } = await getProTexts(ORDERS_TEXTS);
  const user = await getNetworkUser();
  if (!user) redirect(`/professionisti?next=${base}`);
  const supabase = await createClient();
  const [{ data, error }, { data: partners }, { data: settings }, { data: profile }] = await Promise.all([
    supabase.rpc("network_orders_list", { p_role: "all" }),
    supabase.rpc("network_order_partners"),
    role === "seller" ? supabase.from("network_billing_settings").select("user_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("network_profiles").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  if (error)
    return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("dbUpdate")}</p>;
  const orders = (data ?? []) as OrderRow[];
  return (
    <div>
      {switchHref && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <Link href={switchHref.href} className="rounded-full border border-gr-line bg-white px-3 py-1.5 font-medium text-gr-primary hover:border-gr-accent-strong">{switchHref.label}</Link>
        </div>
      )}
      {role === "seller" && !profile && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("completeProfile")} <Link href="/rete/profilo" className="font-semibold underline">{t("yourProfile")}</Link>.
        </p>
      )}
      {role === "seller" && profile && !settings && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-gr-cream px-4 py-3 text-sm text-slate-700">
          <Settings size={16} className="text-gr-accent-strong" /> {t("billingOnce")}
          <Link href="/rete/fatture/impostazioni" className="font-semibold text-gr-primary underline">{t("billingSettings")}</Link>
        </p>
      )}
      <OrdersBoard role={role} orders={orders} me={user.id} partners={(partners ?? []) as OrderPartner[]} invoiceBase={invoiceBase} />
    </div>
  );
}
