"use client";

import { useState, useTransition } from "react";
import { Route } from "lucide-react";
import { saveRouting, type RoutingInput } from "@/app/dashboard/interni/actions";
import { DEPARTMENTS } from "@/lib/mail/shared";
import { useTexts } from "@/components/I18nProvider";
import { TEAM_TEXTS } from "./team.texts";

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

// Smistamento: dove vanno riconferme, richieste di servizio, fatture e messaggi generali (solo titolari)
export default function RoutingCard({ initial, people }: { initial: RoutingInput; people: { id: string; name: string }[] }) {
  const t = useTexts(TEAM_TEXTS);
  const [pending, start] = useTransition();
  const [mode, setMode] = useState(initial.mode);
  const [person, setPerson] = useState(initial.person);
  const [copy, setCopy] = useState(initial.copy);
  const [orders, setOrders] = useState(initial.orders);
  const [invoices, setInvoices] = useState(initial.invoices);
  const [general, setGeneral] = useState(initial.general);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const targetOptions = (
    <>
      <option value="general">{t("generalInbox")}</option>
      <optgroup label={t("aDepartment")}>
        {DEPARTMENTS.map((d) => (
          <option key={d.id} value={`dept:${d.id}`}>
            {t("departmentX", { dept: t(`dept_${d.id}` as const) })}
          </option>
        ))}
      </optgroup>
      <optgroup label={t("aPerson")}>
        {people.map((p) => (
          <option key={p.id} value={`person:${p.id}`}>
            {p.name}
          </option>
        ))}
      </optgroup>
    </>
  );

  const save = () =>
    start(async () => {
      setMsg(null);
      const r = await saveRouting({ mode, person, copy, orders, invoices, general });
      setMsg("error" in r ? { kind: "err", text: r.error } : { kind: "ok", text: t("routingSaved") });
    });

  return (
    <section id="smistamento" className="rounded-2xl border border-gr-line bg-white p-5 shadow-sm">
      <h2 className="mb-1 flex items-center gap-2 text-xl font-medium text-gr-primary">
        <Route size={18} aria-hidden /> {t("routing")}
      </h2>
      <p className="mb-4 border-b border-gr-line pb-3 text-sm text-slate-600">
        {t("routingIntro")}
      </p>

      <div className="flex flex-col gap-5">
        <fieldset className="rounded-xl bg-gr-cream p-4">
          <legend className="px-1 text-sm font-semibold text-slate-900">{t("reconfirmTitle")}</legend>
          <div className="mt-2 flex flex-col gap-2 text-sm text-slate-700">
            <label className="flex items-start gap-2">
              <input type="radio" name="reconfirm" checked={mode === "own"} onChange={() => setMode("own")} className="mt-0.5 h-4 w-4 accent-gr-primary" />
              <span>{t("modeOwn")}</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="reconfirm" checked={mode === "person"} onChange={() => setMode("person")} className="mt-0.5 h-4 w-4 accent-gr-primary" />
              <span>{t("modePerson")}</span>
            </label>
          </div>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{mode === "person" ? t("whoIsDesignated") : t("fallbackDesignated")}</span>
            <select value={person} onChange={(e) => setPerson(e.target.value)} className={field}>
              <option value="">{mode === "person" ? t("choose") : t("noneToOwners")}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} disabled={!person} className="mt-0.5 h-4 w-4 accent-gr-primary" />
            <span>
              {mode === "person" ? t("copyHandler") : t("copyDesignated")}
              {!person && <span className="block text-xs text-slate-500">{t("chooseFirst")}</span>}
            </span>
          </label>
          <p className="mt-2 text-xs text-slate-500">{t("reconfirmHint")}</p>
        </fieldset>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-900">{t("newOrders")}</span>
          <select value={orders} onChange={(e) => setOrders(e.target.value)} className={field}>
            {targetOptions}
          </select>
          <span className="mt-1 block text-xs text-slate-500">{t("newOrdersHint")}</span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-900">{t("invoices")}</span>
          <select value={invoices} onChange={(e) => setInvoices(e.target.value)} className={field}>
            {targetOptions}
          </select>
          <span className="mt-1 block text-xs text-slate-500">{t("invoicesHint")}</span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-900">{t("general")}</span>
          <select value={general} onChange={(e) => setGeneral(e.target.value)} className={field}>
            {targetOptions}
          </select>
          <span className="mt-1 block text-xs text-slate-500">{t("generalHint")}</span>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={pending || (mode === "person" && !person)} className="rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
          {t("saveRouting")}
        </button>
        {msg && <span className={`text-sm ${msg.kind === "ok" ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
      </div>
    </section>
  );
}
