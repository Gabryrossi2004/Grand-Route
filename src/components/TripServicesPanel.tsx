"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, ClipboardList, Handshake, Inbox, Mail, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import OrderForm from "@/components/orders/OrderForm";
import { PHASES, orderPhase, type OrderPartner } from "@/lib/orders/shared";
import type { PaymentDirection, Supplier, TripPayment, TripService } from "@/lib/types";
import { serviceStatusOptions, serviceStatuses } from "@/lib/serviceStatus";
import { formatEuro } from "@/lib/price";
import { parseSupplierReply } from "@/lib/replyParser";
import Modal from "@/components/Modal";
import SubmitButton from "@/components/SubmitButton";
import {
  addTripPayment,
  addTripService,
  deleteTripPayment,
  deleteTripService,
  toggleTripPaymentPaid,
  updateTripPayment,
  updateTripService,
} from "@/app/dashboard/trips/[id]/actions";
import DateField from "@/components/DateField";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import { SERVICES_TEXTS } from "./TripServicesPanel.texts";

type ActivityOption = { id: string; label: string };

// Ordine della Rete collegato a un servizio del viaggio
export type NetworkServiceOrder = {
  id: string;
  status: string;
  penalty_amount: number | null;
  service_date: string;
  end_date: string | null;
  invoice_id: string | null;
  buyer_service_id: string | null;
};

function ServiceForm({
  tripId,
  service,
  suppliers,
  activityOptions,
  onDone,
}: {
  tripId: string;
  service?: TripService;
  suppliers: Supplier[];
  activityOptions: ActivityOption[];
  onDone: () => void;
}) {
  const t = useTexts(SERVICES_TEXTS);
  const isEdit = Boolean(service);
  const action = isEdit ? updateTripService.bind(null, tripId, service!.id) : addTripService.bind(null, tripId);
  const router = useRouter();

  const [, dispatch, pending] = useActionState(async (_prevState: null, formData: FormData) => {
    await action(formData);
    router.refresh();
    onDone();
    return null;
  }, null);

  return (
    <form action={dispatch} className="flex flex-col gap-3">
      <div>
        <label htmlFor="service_title" className="mb-1 block text-sm font-medium text-slate-700">
          {t("service")}
        </label>
        <input
          id="service_title"
          name="title"
          required
          defaultValue={service?.title ?? ""}
          placeholder={t("servicePh")}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="service_supplier_id" className="mb-1 block text-sm font-medium text-slate-700">
            {t("supplier")}
          </label>
          <select
            id="service_supplier_id"
            name="supplier_id"
            defaultValue={service?.supplier_id ?? ""}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            <option value="">{t("none")}</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.full_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="service_status" className="mb-1 block text-sm font-medium text-slate-700">
            {t("status")}
          </label>
          <select
            id="service_status"
            name="status"
            defaultValue={service?.status ?? "da_prenotare"}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            {serviceStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(`st_${option.value}` as const)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activityOptions.length > 0 && (
        <div>
          <label htmlFor="service_activity_id" className="mb-1 block text-sm font-medium text-slate-700">
            {t("linkActivity")}
          </label>
          <select
            id="service_activity_id"
            name="activity_id"
            defaultValue={service?.activity_id ?? ""}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            <option value="">{t("noneF")}</option>
            {activityOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="service_net_cost" className="mb-1 block text-sm font-medium text-slate-700">
            {t("netCost")}
          </label>
          <input
            id="service_net_cost"
            name="net_cost"
            type="number"
            step="0.01"
            min={(service?.net_cost ?? 0) < 0 ? undefined : "0"}
            defaultValue={service?.net_cost ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
        <div>
          <label htmlFor="service_sell_price" className="mb-1 block text-sm font-medium text-slate-700">
            {t("sellPrice")}
          </label>
          <input
            id="service_sell_price"
            name="sell_price"
            type="number"
            step="0.01"
            min={(service?.sell_price ?? 0) < 0 ? undefined : "0"}
            placeholder={t("sellPricePh")}
            defaultValue={service?.sell_price ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
      </div>

      <div>
        <label htmlFor="service_confirmation_number" className="mb-1 block text-sm font-medium text-slate-700">
          {t("confirmationNumber")}
        </label>
        <input
          id="service_confirmation_number"
          name="confirmation_number"
          defaultValue={service?.confirmation_number ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>

      <div>
        <label htmlFor="service_notes" className="mb-1 block text-sm font-medium text-slate-700">
          {t("notes")}
        </label>
        <textarea
          id="service_notes"
          name="notes"
          rows={2}
          defaultValue={service?.notes ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <button
          type="button"
          onClick={onDone}
          disabled={pending}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60"
        >
          {t("cancel")}
        </button>
        <SubmitButton
          pendingLabel={isEdit ? t("saving") : t("creating")}
          className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {isEdit ? t("saveChanges") : t("addService")}
        </SubmitButton>
      </div>
    </form>
  );
}

function PaymentForm({
  tripId,
  payment,
  services,
  onDone,
}: {
  tripId: string;
  payment?: TripPayment;
  services: TripService[];
  onDone: () => void;
}) {
  const t = useTexts(SERVICES_TEXTS);
  const isEdit = Boolean(payment);
  const action = isEdit ? updateTripPayment.bind(null, tripId, payment!.id) : addTripPayment.bind(null, tripId);
  const router = useRouter();

  const [, dispatch, pending] = useActionState(async (_prevState: null, formData: FormData) => {
    await action(formData);
    router.refresh();
    onDone();
    return null;
  }, null);

  return (
    <form action={dispatch} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="payment_direction" className="mb-1 block text-sm font-medium text-slate-700">
            {t("type")}
          </label>
          <select
            id="payment_direction"
            name="direction"
            defaultValue={payment?.direction ?? "incasso"}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            <option value="incasso">{t("incomeFromClient")}</option>
            <option value="pagamento">{t("paymentToSupplier")}</option>
          </select>
        </div>
        <div>
          <label htmlFor="payment_amount" className="mb-1 block text-sm font-medium text-slate-700">
            {t("amount")}
          </label>
          <input
            id="payment_amount"
            name="amount"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={payment?.amount ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
      </div>

      {services.length > 0 && (
        <div>
          <label htmlFor="payment_service_id" className="mb-1 block text-sm font-medium text-slate-700">
            {t("linkService")}
          </label>
          <select
            id="payment_service_id"
            name="service_id"
            defaultValue={payment?.service_id ?? ""}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            <option value="">{t("none")}</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="payment_due_date" className="mb-1 block text-sm font-medium text-slate-700">
          {t("dueDate")}
        </label>
        <DateField id="payment_due_date" name="due_date" defaultValue={payment?.due_date ?? ""} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent" />
      </div>

      <div>
        <label htmlFor="payment_notes" className="mb-1 block text-sm font-medium text-slate-700">
          {t("notes")}
        </label>
        <textarea
          id="payment_notes"
          name="notes"
          rows={2}
          defaultValue={payment?.notes ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <button
          type="button"
          onClick={onDone}
          disabled={pending}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60"
        >
          {t("cancel")}
        </button>
        <SubmitButton
          pendingLabel={isEdit ? t("saving") : t("creating")}
          className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {isEdit ? t("saveChanges") : t("addDue")}
        </SubmitButton>
      </div>
    </form>
  );
}

function formatDate(value: string | null, locale: string) {
  if (!value) return null;
  return new Date(`${value}T00:00:00`).toLocaleDateString(locale);
}

// Costruisce il FormData completo per updateTripService partendo dal
// servizio esistente, con alcuni campi sovrascritti: serve perché l'azione
// aggiorna sempre tutti i campi insieme, e qui modifichiamo solo quelli che
// ci interessano (es. solo lo stato, oppure i dati estratti da una risposta).
function serviceToFormData(service: TripService, overrides: Record<string, string>) {
  const fd = new FormData();
  fd.set("title", service.title);
  fd.set("supplier_id", service.supplier_id ?? "");
  fd.set("activity_id", service.activity_id ?? "");
  fd.set("status", service.status);
  fd.set("net_cost", service.net_cost != null ? String(service.net_cost) : "");
  fd.set("sell_price", service.sell_price != null ? String(service.sell_price) : "");
  fd.set("confirmation_number", service.confirmation_number ?? "");
  fd.set("notes", service.notes ?? "");
  for (const [key, value] of Object.entries(overrides)) fd.set(key, value);
  return fd;
}

function MailComposer({
  tripId,
  service,
  supplierEmail,
  onClose,
}: {
  tripId: string;
  service: TripService;
  supplierEmail: string;
  onClose: () => void;
}) {
  const t = useTexts(SERVICES_TEXTS);
  const [subject, setSubject] = useState(t("mailSubject", { title: service.title }));
  const [body, setBody] = useState(
    t("mailBody", { title: service.title }),
  );
  const router = useRouter();

  const mailtoHref = `mailto:${encodeURIComponent(supplierEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  async function handleOpenMail() {
    if (service.status === "da_prenotare") {
      await updateTripService(tripId, service.id, serviceToFormData(service, { status: "richiesto" }));
      router.refresh();
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg border border-gr-accent/40 bg-gr-cream/60 p-3">
      <p className="text-xs text-slate-500">
        {t("mailInfo")}<span className="font-medium text-slate-700">{supplierEmail}</span>
      </p>
      <input
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={5}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50"
        >
          {t("close")}
        </button>
        <a
          href={mailtoHref}
          onClick={handleOpenMail}
          className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark"
        >
          {t("openInEmail")}
        </a>
      </div>
    </div>
  );
}

function ReplyAnalyzer({
  tripId,
  service,
  onDone,
}: {
  tripId: string;
  service: TripService;
  onDone: () => void;
}) {
  const t = useTexts(SERVICES_TEXTS);
  const { locale } = useI18n();
  const [rawText, setRawText] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [confirmationNumber, setConfirmationNumber] = useState(service.confirmation_number ?? "");
  const [amount, setAmount] = useState(service.net_cost != null ? String(service.net_cost) : "");
  const [status, setStatus] = useState(service.status);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  function analyze() {
    const result = parseSupplierReply(rawText);
    setConfirmationNumber(result.confirmationNumber ?? service.confirmation_number ?? "");
    setAmount(result.amount != null ? String(result.amount) : service.net_cost != null ? String(service.net_cost) : "");
    setStatus(result.suggestedStatus ?? service.status);
    setAnalyzed(true);
  }

  async function apply() {
    setPending(true);
    const stamp = new Date().toLocaleDateString(locale, { timeZone: "Europe/Rome" });
    const notes = service.notes
      ? `${service.notes}\n\n${t("supplierReply", { date: stamp })}\n${rawText}`
      : `${t("supplierReply", { date: stamp })}\n${rawText}`;
    await updateTripService(
      tripId,
      service.id,
      serviceToFormData(service, {
        confirmation_number: confirmationNumber,
        net_cost: amount,
        status,
        notes,
      }),
    );
    router.refresh();
    setPending(false);
    onDone();
  }

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-lg border border-gr-accent/40 bg-gr-cream/60 p-3">
      {!analyzed ? (
        <>
          <label className="text-sm font-medium text-slate-700">
            {t("pasteReply")}
          </label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={5}
            placeholder={t("pasteReplyPh")}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onDone}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={analyze}
              disabled={!rawText.trim()}
              className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
            >
              {t("analyseReply")}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-slate-500">
            {t("replyFound")}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">{t("confirmationNumber2")}</label>
              <input
                value={confirmationNumber}
                onChange={(e) => setConfirmationNumber(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">{t("netCost")}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">{t("serviceStatus")}</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TripService["status"])}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
            >
              {serviceStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(`st_${option.value}` as const)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAnalyzed(false)}
              disabled={pending}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60"
            >
              {t("back")}
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={pending}
              className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
            >
              {pending ? t("applying") : t("applyToService")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function TripServicesPanel({
  tripId,
  services,
  suppliers,
  payments,
  activityOptions,
  networkOrders = [],
  networkPartners = [],
  tripStart = null,
  tripTitle = "",
}: {
  tripId: string;
  services: TripService[];
  suppliers: Supplier[];
  payments: TripPayment[];
  activityOptions: ActivityOption[];
  networkOrders?: NetworkServiceOrder[];
  networkPartners?: OrderPartner[];
  tripStart?: string | null;
  tripTitle?: string;
}) {
  const t = useTexts(SERVICES_TEXTS);
  const tOrd = useTexts(ORDERS_TEXTS);
  const { locale } = useI18n();
  const euro = (v: number) => formatEuro(v, locale);
  const [isOpen, setIsOpen] = useState(false);
  const [orderFor, setOrderFor] = useState<TripService | null>(null);
  // Il fornitore è un partner della Rete? Allora il servizio si può ordinare da qui
  const partnerOf = (supplierId: string | null) => {
    const net = suppliers.find((s) => s.id === supplierId)?.network_user_id;
    return net ? (networkPartners.find((p) => p.user_id === net) ?? null) : null;
  };
  const orderOf = (serviceId: string) =>
    networkOrders.filter((o) => o.buyer_service_id === serviceId && o.status !== "rifiutato").sort((a, b) => (a.status === "annullato" ? 1 : 0) - (b.status === "annullato" ? 1 : 0))[0] ?? null;
  const [tab, setTab] = useState<"servizi" | "pagamenti">("servizi");
  const [serviceFormTarget, setServiceFormTarget] = useState<"new" | TripService | null>(null);
  const [paymentFormTarget, setPaymentFormTarget] = useState<"new" | TripPayment | null>(null);
  const [mailOpenId, setMailOpenId] = useState<string | null>(null);
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);

  const supplierName = (id: string | null) => suppliers.find((s) => s.id === id)?.full_name ?? null;
  const supplierEmail = (id: string | null) => suppliers.find((s) => s.id === id)?.email ?? null;
  const activityLabel = (id: string | null) => activityOptions.find((a) => a.id === id)?.label ?? null;
  const serviceTitle = (id: string | null) => services.find((s) => s.id === id)?.title ?? null;

  const sortedServices = [...services].sort((a, b) => a.service_order - b.service_order);
  const toBookCount = services.filter((s) => s.status === "da_prenotare" || s.status === "richiesto").length;
  const totalMargin = services
    .filter((s) => s.sell_price != null)
    .reduce((sum, s) => sum + (s.sell_price! - (s.net_cost ?? 0)), 0);
  const servicesWithMargin = services.filter((s) => s.sell_price != null).length;

  const sortedPayments = [...payments].sort((a, b) => {
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return a.due_date.localeCompare(b.due_date);
  });
  const sumUnpaid = (direction: PaymentDirection) =>
    payments
      .filter((p) => p.direction === direction && !p.paid_date)
      .reduce((sum, p) => sum + p.amount, 0);
  const daIncassare = sumUnpaid("incasso");
  const daPagare = sumUnpaid("pagamento");

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
      >
        <ClipboardList size={15} />
        {t("title")}
        {toBookCount > 0 && (
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
            {toBookCount}
          </span>
        )}
      </button>

      {isOpen && (
        <Modal title={t("title")} onClose={() => setIsOpen(false)} wide>
          <p className="mb-4 -mt-2 text-sm text-slate-500">
            {t("intro")}
          </p>

          <div className="mb-4 flex gap-1 border-b border-gr-line">
            <button
              type="button"
              onClick={() => setTab("servizi")}
              className={`px-3 py-2 text-sm font-medium transition ${
                tab === "servizi"
                  ? "border-b-2 border-gr-primary text-gr-primary"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t("tabServices")}
            </button>
            <button
              type="button"
              onClick={() => setTab("pagamenti")}
              className={`px-3 py-2 text-sm font-medium transition ${
                tab === "pagamenti"
                  ? "border-b-2 border-gr-primary text-gr-primary"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t("tabPayments")}
            </button>
          </div>

          {tab === "servizi" && (
            <>
              {servicesWithMargin > 0 && (
                <div className="mb-4 rounded-lg bg-green-50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-green-700">
                    {t(servicesWithMargin === 1 ? "totalMarginOne" : "totalMarginMany", { n: servicesWithMargin })}
                  </p>
                  <p className="text-lg font-semibold text-green-700">{euro(totalMargin)}</p>
                </div>
              )}

              {sortedServices.length === 0 && serviceFormTarget !== "new" && (
                <p className="mb-4 text-sm text-slate-500">{t("noServices")}</p>
              )}

              {sortedServices.length > 0 && (
                <ul className="mb-4 flex flex-col gap-2">
                  {sortedServices.map((service) => {
                    const meta = serviceStatuses[service.status];
                    const isEditingThis = serviceFormTarget !== "new" && serviceFormTarget?.id === service.id;
                    return (
                      <li key={service.id} className="rounded-lg border border-gr-line p-3">
                        {isEditingThis ? (
                          <ServiceForm
                            tripId={tripId}
                            service={service}
                            suppliers={suppliers}
                            activityOptions={activityOptions}
                            onDone={() => setServiceFormTarget(null)}
                          />
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium text-slate-900">{service.title}</span>
                                  <span
                                    style={{ color: meta.color, backgroundColor: meta.bg }}
                                    className="rounded-full px-2 py-0.5 text-xs font-medium"
                                  >
                                    {t(`st_${service.status}` as const)}
                                  </span>
                                </div>
                                <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                                  {supplierName(service.supplier_id) && (
                                    <span>{t("supplierX", { name: supplierName(service.supplier_id) ?? "" })}</span>
                                  )}
                                  {service.net_cost != null && <span>{t("netCostX", { amount: euro(service.net_cost) })}</span>}
                                  {service.sell_price != null && <span>{t("saleX", { amount: euro(service.sell_price) })}</span>}
                                  {service.sell_price != null && (
                                    <span className="font-medium text-green-700">
                                      {t("marginX", { amount: euro(service.sell_price - (service.net_cost ?? 0)) })}
                                    </span>
                                  )}
                                  {service.confirmation_number && <span>{t("confirmationX", { code: service.confirmation_number })}</span>}
                                  {activityLabel(service.activity_id) && (
                                    <span>{t("linkedTo", { label: activityLabel(service.activity_id) ?? "" })}</span>
                                  )}
                                </p>
                                {service.notes && (
                                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{service.notes}</p>
                                )}
                                {(() => {
                                  const ord = orderOf(service.id);
                                  const partner = partnerOf(service.supplier_id);
                                  if (ord) {
                                    const ph = PHASES[orderPhase(ord)];
                                    return (
                                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                        <Handshake size={14} className="text-gr-accent-strong" /> {t("networkOrder")}
                                        <span className={`rounded-full px-2 py-0.5 font-semibold ${ph.tone}`}>{tOrd(`ph_${orderPhase(ord)}` as const)}</span>
                                        <Link href="/dashboard/ordini" className="font-medium text-gr-primary underline">{t("openOrders")}</Link>
                                      </p>
                                    );
                                  }
                                  if (partner)
                                    return (
                                      <button type="button" onClick={() => setOrderFor(service)} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gr-accent-strong px-3 py-1 text-xs font-semibold text-gr-accent-deep hover:bg-gr-cream">
                                        <Handshake size={14} /> {t("orderFromPartner")}
                                      </button>
                                    );
                                  return null;
                                })()}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                {supplierEmail(service.supplier_id) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMailOpenId(mailOpenId === service.id ? null : service.id);
                                      setReplyOpenId(null);
                                    }}
                                    title={t("sendRequestEmail")}
                                    className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                                  >
                                    <Mail size={15} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyOpenId(replyOpenId === service.id ? null : service.id);
                                    setMailOpenId(null);
                                  }}
                                  title={t("pasteSupplierReply")}
                                  className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                                >
                                  <Inbox size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setServiceFormTarget(service)}
                                  title={t("editService")}
                                  className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                                >
                                  <Pencil size={15} />
                                </button>
                                <form action={deleteTripService.bind(null, tripId, service.id)}>
                                  <SubmitButton
                                    pendingLabel="…"
                                    className="rounded-md p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-60"
                                  >
                                    <Trash2 size={15} />
                                  </SubmitButton>
                                </form>
                              </div>
                            </div>
                            {mailOpenId === service.id && (
                              <MailComposer
                                tripId={tripId}
                                service={service}
                                supplierEmail={supplierEmail(service.supplier_id)!}
                                onClose={() => setMailOpenId(null)}
                              />
                            )}
                            {replyOpenId === service.id && (
                              <ReplyAnalyzer tripId={tripId} service={service} onDone={() => setReplyOpenId(null)} />
                            )}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {serviceFormTarget === "new" ? (
                <div className="rounded-lg border border-gr-accent/40 bg-gr-cream/60 p-3">
                  <ServiceForm
                    tripId={tripId}
                    suppliers={suppliers}
                    activityOptions={activityOptions}
                    onDone={() => setServiceFormTarget(null)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setServiceFormTarget("new")}
                  className="w-fit rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("newService")}
                </button>
              )}

              {suppliers.length === 0 && (
                <p className="mt-4 text-xs text-slate-500">
                  {t("noSuppliersA")}
                  <a href="/dashboard/suppliers" className="font-medium text-gr-primary hover:underline">
                    {t("createOne")}
                  </a>
                  .
                </p>
              )}
            </>
          )}

          {tab === "pagamenti" && (
            <>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-green-50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-green-700">{t("toCollect")}</p>
                  <p className="text-lg font-semibold text-green-700">{euro(daIncassare)}</p>
                </div>
                <div className="rounded-lg bg-amber-50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-amber-700">{t("toPay")}</p>
                  <p className="text-lg font-semibold text-amber-700">{euro(daPagare)}</p>
                </div>
              </div>

              {sortedPayments.length === 0 && paymentFormTarget !== "new" && (
                <p className="mb-4 text-sm text-slate-500">{t("noPayments")}</p>
              )}

              {sortedPayments.length > 0 && (
                <ul className="mb-4 flex flex-col gap-2">
                  {sortedPayments.map((payment) => {
                    const isEditingThis = paymentFormTarget !== "new" && paymentFormTarget?.id === payment.id;
                    const isIncasso = payment.direction === "incasso";
                    return (
                      <li key={payment.id} className="rounded-lg border border-gr-line p-3">
                        {isEditingThis ? (
                          <PaymentForm
                            tripId={tripId}
                            payment={payment}
                            services={services}
                            onDone={() => setPaymentFormTarget(null)}
                          />
                        ) : (
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-2">
                              <form action={toggleTripPaymentPaid.bind(null, tripId, payment.id, !payment.paid_date)}>
                                <button
                                  type="submit"
                                  title={payment.paid_date ? t("markUndone") : isIncasso ? t("markReceived") : t("markPaid")}
                                  className="mt-0.5 shrink-0 text-slate-500 transition hover:text-gr-primary"
                                >
                                  {payment.paid_date ? (
                                    <CheckCircle2 size={18} className="text-green-600" />
                                  ) : (
                                    <Circle size={18} />
                                  )}
                                </button>
                              </form>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                      isIncasso ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                                    }`}
                                  >
                                    {isIncasso ? t("clientIncome") : t("supplierPayment")}
                                  </span>
                                  <span className="font-medium text-slate-900">{euro(payment.amount)}</span>
                                  {payment.paid_date && (
                                    <span className="text-xs text-green-600">
                                      {isIncasso ? t("receivedOn", { date: formatDate(payment.paid_date, locale) }) : t("paidOn", { date: formatDate(payment.paid_date, locale) })}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                                  {payment.due_date && <span>{t("dueX", { date: formatDate(payment.due_date, locale) })}</span>}
                                  {serviceTitle(payment.service_id) && <span>{t("serviceX", { title: serviceTitle(payment.service_id) ?? "" })}</span>}
                                </p>
                                {payment.notes && <p className="mt-1 text-sm text-slate-600">{payment.notes}</p>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPaymentFormTarget(payment)}
                                title={t("editPayment")}
                                className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Pencil size={15} />
                              </button>
                              <form action={deleteTripPayment.bind(null, tripId, payment.id)}>
                                <SubmitButton
                                  pendingLabel="…"
                                  className="rounded-md p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-60"
                                >
                                  <Trash2 size={15} />
                                </SubmitButton>
                              </form>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {paymentFormTarget === "new" ? (
                <div className="rounded-lg border border-gr-accent/40 bg-gr-cream/60 p-3">
                  <PaymentForm
                    tripId={tripId}
                    services={services}
                    onDone={() => setPaymentFormTarget(null)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPaymentFormTarget("new")}
                  className="w-fit rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("newPayment")}
                </button>
              )}
            </>
          )}
        </Modal>
      )}
      {orderFor && (() => {
        const partner = partnerOf(orderFor.supplier_id);
        if (!partner) return null;
        return (
          <Modal title={t("orderFromPartner")} onClose={() => setOrderFor(null)} wide>
            <OrderForm
              mode="create"
              role="buyer"
              fixedCounterpart={{ id: partner.user_id, name: partner.name, free_cancel_days: partner.free_cancel_days, penalty_pct: partner.penalty_pct, kind: partner.kind, facts: partner.facts ?? null }}
              buyerServiceId={orderFor.id}
              initial={{
                title: orderFor.title,
                service_date: tripStart ?? "",
                unit_price: orderFor.net_cost != null ? String(orderFor.net_cost) : "",
                reference: tripTitle,
                free_cancel_days: String(partner.free_cancel_days),
                penalty_pct: String(partner.penalty_pct),
              }}
              onDone={() => setOrderFor(null)}
            />
          </Modal>
        );
      })()}
    </>
  );
}
