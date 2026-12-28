"use client";

import { useState, useSyncExternalStore } from "react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import AmountBox, { BOX } from "@/components/sales/AmountBox";
import { formatEuro } from "@/lib/price";
import { budgetTotal } from "@/lib/tripMoney";
import { MONEY_TEXTS } from "./money.texts";

export type Budget = { budget: number | null; budget_people: number | null };

const never = () => () => {};
const LABEL = "mb-1 block text-sm font-medium text-slate-700";

// Il budget del cliente, in tutto o a persona. I valori viaggiano anche con il modulo che lo contiene (budget, budget_people).
export default function BudgetFields({ value, onChange }: { value: Budget; onChange: (v: Budget) => void }) {
  const t = useTexts(MONEY_TEXTS);
  const { locale } = useI18n();
  const perPerson = value.budget_people !== null;
  // il testo della casella: si può svuotare per riscriverlo, intanto vale l'ultimo numero buono
  const [people, setPeople] = useState<string | null>(null);
  const total = budgetTotal(value);
  // finché la pagina non è pronta le caselle sono spente: quello che si scrive prima andrebbe perso senza accorgersene
  const ready = useSyncExternalStore(never, () => true, () => false);
  return (
    <fieldset disabled={!ready} className="min-w-0">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40">
          <label htmlFor="budget_box" className={LABEL}>{t("budget")}</label>
          <AmountBox id="budget_box" value={value.budget} positive onChange={(budget) => onChange({ ...value, budget })} />
        </div>
        <div>
          <label htmlFor="budget_for" className={LABEL}>{t("budgetFor")}</label>
          <select id="budget_for" value={perPerson ? "persona" : "tutto"} onChange={(e) => onChange({ ...value, budget_people: e.target.value === "persona" ? 2 : null })} className={BOX}>
            <option value="tutto">{t("inTotal")}</option>
            <option value="persona">{t("perPerson")}</option>
          </select>
        </div>
        {perPerson && (
          <div className="w-20">
            <label htmlFor="budget_n" className={LABEL}>{t("people")}</label>
            <input
              id="budget_n"
              type="number"
              min={1}
              max={999}
              step={1}
              required
              value={people ?? String(value.budget_people)}
              onChange={(e) => {
                setPeople(e.target.value);
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 1 && n <= 999) onChange({ ...value, budget_people: n });
              }}
              onBlur={() => setPeople(null)}
              className={BOX}
            />
          </div>
        )}
      </div>
      {perPerson && total !== null && <p className="mt-1.5 text-sm text-slate-600">{t("budgetAll", { amount: formatEuro(total, locale) })}</p>}
      <input type="hidden" name="budget" value={value.budget ?? ""} />
      <input type="hidden" name="budget_people" value={value.budget === null ? "" : (value.budget_people ?? "")} />
    </fieldset>
  );
}
