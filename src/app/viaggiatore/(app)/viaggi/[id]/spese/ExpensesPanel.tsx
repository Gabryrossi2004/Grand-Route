"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserPlus, X } from "lucide-react";
import { Bars } from "@/components/StatsCharts";
import DateField from "@/components/DateField";
import { addTripExpense, addTripPerson, deleteTripExpense, removeTripPerson, setTripBudget } from "@/app/viaggiatore/tripActions";
import { balances, euroFromCents, settle } from "@/lib/splitExpenses";
import { toAmount } from "@/lib/toAmount";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { EXPENSES_TEXTS } from "./ExpensesPanel.texts";

export type PersonRow = { id: string; name: string };
export type ExpenseRow = { id: string; description: string; amount: number; category: string; paid_by: string; shared_with: string[]; expense_date: string | null; created_at: string };

const CATEGORIES = ["Alloggio", "Cibo", "Trasporti", "Attività", "Shopping", "Altro"] as const;
const field = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

export default function ExpensesPanel({
  tripId,
  notReady,
  people,
  expenses,
  budget,
  budgetReady,
  myName,
}: {
  tripId: string;
  notReady: boolean;
  people: PersonRow[];
  expenses: ExpenseRow[];
  budget: number | null;
  budgetReady: boolean;
  myName: string;
}) {
  const t = useTexts(EXPENSES_TEXTS);
  const { locale } = useI18n();
  const euro = (n: number) => n.toLocaleString(locale, { style: "currency", currency: "EUR" });
  const categoryLabel = (c: string) => (`cat.${c}` in EXPENSES_TEXTS ? t(`cat.${c}` as keyof typeof EXPENSES_TEXTS) : c);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [newPerson, setNewPerson] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[1]);
  const [paidBy, setPaidBy] = useState("");
  const [shared, setShared] = useState<string[] | null>(null); // null = tutti
  const [date, setDate] = useState("");
  const [budgetText, setBudgetText] = useState(budget !== null ? String(budget) : "");

  const nameOf = useMemo(() => new Map(people.map((p) => [p.id, p.name])), [people]);
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = useMemo(
    () => balances(people, expenses.map((e) => ({ id: e.id, amount: e.amount, paid_by: e.paid_by, shared_with: e.shared_with, category: e.category }))),
    [people, expenses],
  );
  const settlements = useMemo(() => settle(rows), [rows]);
  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of expenses) m.set(e.category, (m.get(e.category) ?? 0) + e.amount);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  }, [expenses]);

  if (notReady) {
    return <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("notReady")}</p>;
  }

  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>, then?: () => void) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error);
      else {
        then?.();
        router.refresh();
      }
    });
  }

  // se una persona viene tolta, chi ha pagato e tra chi si divide si aggiornano da soli
  const payer = people.some((p) => p.id === paidBy) ? paidBy : (people[0]?.id ?? "");
  const sharedIds = shared ? shared.filter((id) => nameOf.has(id)) : people.map((p) => p.id);

  function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const value = toAmount(amount);
    if (!description.trim() || value === null || !payer || sharedIds.length === 0) {
      setError(t("errExpense"));
      return;
    }
    run(
      () => addTripExpense(tripId, { description: description.trim(), amount: value, category, paidBy: payer, sharedWith: sharedIds, date: date || null }),
      () => {
        setDescription("");
        setAmount("");
        setShared(null);
        setDate("");
      },
    );
  }

  const spentPct = budget && budget > 0 ? Math.min(100, (total / budget) * 100) : 0;

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border border-gr-line bg-white p-4">
        <h2 className="mb-1 font-semibold text-gr-primary">{t("who")}</h2>
        <p className="mb-3 text-sm text-slate-600">{t("whoText")}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {people.map((p) => (
            <span key={p.id} className="flex items-center gap-1 rounded-full border border-gr-line bg-gr-cream py-1 pl-3 pr-1.5 text-sm text-gr-primary">
              {p.name}
              <button type="button" aria-label={t("removePerson", { name: p.name })} disabled={pending} onClick={() => run(() => removeTripPerson(tripId, p.id))} className="-my-1 rounded-full p-1.5 text-slate-400 hover:text-red-600">
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPerson.trim()) return;
            run(() => addTripPerson(tripId, newPerson), () => setNewPerson(""));
          }}
          className="mt-3 flex flex-wrap gap-2"
        >
          <input value={newPerson} onChange={(e) => setNewPerson(e.target.value)} maxLength={40} placeholder={t("name")} className={`${field} min-w-0 flex-1 sm:max-w-xs`} />
          <button type="submit" disabled={pending || !newPerson.trim()} className="flex items-center gap-1 rounded-full border border-gr-primary px-4 py-2 text-sm font-semibold text-gr-primary hover:bg-gr-primary hover:text-white disabled:opacity-50">
            <UserPlus size={14} /> {t("add")}
          </button>
          {people.length === 0 && myName && (
            <button type="button" disabled={pending} onClick={() => run(() => addTripPerson(tripId, myName))} className="rounded-full px-3 py-2 text-sm font-medium text-gr-primary underline">
              {t("addMe", { name: myName })}
            </button>
          )}
        </form>
      </section>

      {people.length > 0 && (
        <form onSubmit={submitExpense} className="flex flex-col gap-3 rounded-2xl border border-gr-line bg-white p-4">
          <h2 className="font-semibold text-gr-primary">{t("newExpense")}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={120} placeholder={t("whatPh")} className={field} />
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder={t("amountPh")} className={field} />
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t("category")} className={field}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
            <select value={payer} onChange={(e) => setPaidBy(e.target.value)} aria-label={t("whoPaid")} className={field}>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {t("paidOption", { name: p.name })}
                </option>
              ))}
            </select>
            <DateField name="expense_date" value={date} onChange={setDate} placeholder={t("dayPh")} className={`${field} w-full`} />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-slate-600">{t("splitBetween")}</p>
            <div className="flex flex-wrap gap-1.5">
              {people.map((p) => {
                const on = sharedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setShared(on ? sharedIds.filter((x) => x !== p.id) : [...sharedIds, p.id])}
                    className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-slate-500"}`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="submit" disabled={pending} className="flex w-fit items-center gap-1 rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
            <Plus size={14} /> {t("addExpense")}
          </button>
        </form>
      )}
      {error && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}

      {budgetReady && (
        <section className="rounded-2xl border border-gr-line bg-white p-4">
          <h2 className="mb-1 font-semibold text-gr-primary">{t("budget")}</h2>
          {budget === null && <p className="mb-2 text-sm text-slate-600">{t("budgetText")}</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const v = budgetText.trim() === "" ? null : toAmount(budgetText);
              if (v === null && budgetText.trim() !== "") return setError(t("errAmount"));
              run(() => setTripBudget(tripId, v));
            }}
            className="flex gap-2"
          >
            <input value={budgetText} onChange={(e) => setBudgetText(e.target.value)} inputMode="decimal" placeholder={t("budgetPh")} className={`${field} min-w-0 flex-1`} />
            <button type="submit" disabled={pending} className="rounded-full border border-gr-primary px-4 py-2 text-sm font-semibold text-gr-primary hover:bg-gr-primary hover:text-white disabled:opacity-60">
              {t("save")}
            </button>
          </form>
          {budget !== null && budget > 0 && (
            <>
              <div className="mt-3 h-2.5 rounded-full bg-[#f1ead9]">
                <div className={`h-2.5 rounded-full ${total > budget ? "bg-red-500" : "bg-emerald-600"}`} style={{ width: `${spentPct}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-slate-700">
                {total > budget ? (
                  <>
                    {t("over")} <strong className="text-red-600">{euro(total - budget)}</strong>
                  </>
                ) : (
                  <Bold text={t("left", { left: euro(budget - total), total: euro(budget) })} />
                )}
              </p>
            </>
          )}
        </section>
      )}

      {expenses.length > 0 && (
        <>
          <section className="rounded-2xl border border-gr-line bg-white p-4">
            <h2 className="mb-1 font-semibold text-gr-primary">{t("settleTitle")}</h2>
            {settlements.length === 0 ? (
              <p className="text-sm text-slate-600">{t("even")}</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                {settlements.map((s, i) => (
                  <li key={i} className="rounded-xl bg-gr-cream px-3 py-2 text-slate-800">
                    <Bold text={t("owes", { from: nameOf.get(s.from), to: nameOf.get(s.to), amount: euroFromCents(s.cents, locale) })} />
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-[13px] sm:text-sm">
                <thead className="text-xs text-slate-500">
                  <tr>
                    <th className="py-1 pr-2 font-medium sm:pr-3">{t("person")}</th>
                    <th className="py-1 pr-2 text-right font-medium sm:pr-3">{t("paid")}</th>
                    <th className="py-1 pr-2 text-right font-medium sm:pr-3">{t("share")}</th>
                    <th className="py-1 text-right font-medium">{t("balance")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-[#f4ecdb]">
                      <td className="max-w-[6rem] truncate py-1.5 pr-2 font-medium text-slate-800 sm:pr-3">{r.name}</td>
                      <td className="py-1.5 pr-2 text-right sm:pr-3">{euroFromCents(r.paid, locale)}</td>
                      <td className="py-1.5 pr-2 text-right sm:pr-3">{euroFromCents(r.owed, locale)}</td>
                      <td className={`py-1.5 text-right font-medium ${r.balance > 0 ? "text-emerald-700" : r.balance < 0 ? "text-red-600" : "text-slate-500"}`}>
                        {r.balance > 0 ? "+" : ""}
                        {euroFromCents(r.balance, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-gr-line bg-white p-4">
            <h2 className="mb-1 font-semibold text-gr-primary">{t("total", { amount: euro(total) })}</h2>
            <p className="mb-3 text-xs text-slate-500">{people.length > 0 ? t("each", { amount: euro(total / people.length) }) : ""}</p>
            <Bars rows={byCategory.map((r) => ({ ...r, label: categoryLabel(r.label) }))} format={(n) => euro(n)} />
          </section>

          <section className="rounded-2xl border border-gr-line bg-white p-4">
            <h2 className="mb-2 font-semibold text-gr-primary">{t("list")}</h2>
            <ul className="flex flex-col">
              {expenses.map((e) => (
                <li key={e.id} className="group flex items-start gap-3 border-b border-[#f4ecdb] py-2 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800">{e.description}</p>
                    <p className="text-xs text-slate-500">
                      {categoryLabel(e.category)} · {t("paidBy", { name: nameOf.get(e.paid_by) ?? "?" })} ·{" "}
                      {t("among", { names: e.shared_with.length === people.length ? t("everyone") : e.shared_with.map((id) => nameOf.get(id) ?? "?").join(", ") })}
                      {e.expense_date ? ` · ${new Date(`${e.expense_date}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short" })}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-gr-primary">{euro(e.amount)}</span>
                  <button
                    type="button"
                    aria-label={t("remove", { item: e.description })}
                    onClick={() => {
                      if (window.confirm(t("confirmRemove", { item: e.description }))) run(() => deleteTripExpense(tripId, e.id));
                    }}
                    className="-m-1.5 shrink-0 p-1.5 text-slate-300 hover:text-red-600 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus:opacity-100"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
