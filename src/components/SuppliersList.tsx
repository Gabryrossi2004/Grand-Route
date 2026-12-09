"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Pencil, Search, Trash2 } from "lucide-react";
import type { Supplier, SupplierCategory, SupplierPriceListItem } from "@/lib/types";
import { supplierCategoryOptions } from "@/lib/serviceStatus";
import { fill } from "@/lib/i18n/texts";
import Modal from "@/components/Modal";
import SubmitButton from "@/components/SubmitButton";
import SupplierPriceList from "@/components/SupplierPriceList";
import SupplierPlacesField from "@/components/SupplierPlacesField";
import { countryNameIn, flagOf, nameItOfCode } from "@/lib/geo/countryCodes";
import { createSupplier, deleteSupplier, updateSupplier } from "@/app/dashboard/suppliers/actions";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { SUPPLIERS_TEXTS } from "./suppliers.texts";

function SupplierForm({ supplier, onDone }: { supplier?: Supplier; onDone: () => void }) {
  const t = useTexts(SUPPLIERS_TEXTS);
  const isEdit = Boolean(supplier);
  const action = isEdit ? updateSupplier.bind(null, supplier!.id) : createSupplier;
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
        <label htmlFor="full_name" className="mb-1 block text-sm font-medium text-slate-700">
          {t("supplierName")}
        </label>
        <input
          id="full_name"
          name="full_name"
          required
          defaultValue={supplier?.full_name ?? ""}
          placeholder={t("supplierNamePh")}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>
      <div>
        <label htmlFor="category" className="mb-1 block text-sm font-medium text-slate-700">
          {t("category")}
        </label>
        <select
          id="category"
          name="category"
          defaultValue={supplier?.category ?? "altro"}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
        >
          {supplierCategoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {t(`cat_${option.value as SupplierCategory}` as const)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
            {t("email")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={supplier?.email ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1 block text-sm font-medium text-slate-700">
            {t("phone")}
          </label>
          <input
            id="phone"
            name="phone"
            defaultValue={supplier?.phone ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
      </div>
      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">
          {t("notes")}
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          defaultValue={supplier?.notes ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>
      <SupplierPlacesField initialCountries={supplier?.countries ?? []} initialRegions={supplier?.regions ?? []} />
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
          {isEdit ? t("saveChanges") : t("addSupplier")}
        </SubmitButton>
      </div>
    </form>
  );
}

export default function SuppliersList({
  suppliers,
  itemsBySupplier,
}: {
  suppliers: Supplier[];
  itemsBySupplier: Record<string, SupplierPriceListItem[]>;
}) {
  const t = useTexts(SUPPLIERS_TEXTS);
  const { lang } = useI18n();
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<"new" | Supplier | null>(null);
  const [priceListSupplier, setPriceListSupplier] = useState<Supplier | null>(null);

  const filtered = suppliers.filter((supplier) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const haystack = `${supplier.full_name} ${supplier.email ?? ""} ${supplier.phone ?? ""} ${(supplier.countries ?? []).map((c) => `${nameItOfCode(c)} ${countryNameIn(c, lang)}`).join(" ")}`.toLowerCase();
    return haystack.includes(q);
  });

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {suppliers.length > 0 && (
          <div className="relative w-full max-w-sm">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPh")}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => setModal("new")}
          className="shrink-0 rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark"
        >
          {t("newSupplierBtn")}
        </button>
      </div>

      {suppliers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-500">{t("noSuppliers")}</p>
          <p className="mt-1 text-sm text-slate-500">
            Hotel, compagnie di trasporto, guide: aggiungili qui per collegarli ai servizi dei tuoi viaggi.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-500">{t("noMatch")}</p>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-gr-line bg-white">
          {filtered.map((supplier) => (
            <div key={supplier.id} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium text-slate-900">{supplier.full_name}</p>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    {t(`cat_${supplier.category as SupplierCategory}` as const)}
                  </span>
                </div>
                {(supplier.email || supplier.phone) && (
                  <p className="truncate text-sm text-slate-500">
                    {[supplier.email, supplier.phone].filter(Boolean).join(" · ")}
                  </p>
                )}
                {(supplier.countries ?? []).length > 0 && (
                  <p className="truncate text-xs text-slate-500">
                    {(supplier.countries ?? []).map((c) => `${flagOf(c)} ${countryNameIn(c, lang)}`).join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPriceListSupplier(supplier)}
                  title={t("priceList")}
                  className="flex items-center gap-1 rounded-md px-2 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <ClipboardList size={15} />
                  {(itemsBySupplier[supplier.id]?.length ?? 0) > 0 && (
                    <span className="rounded-full bg-gr-sand px-1.5 text-[10px] font-semibold text-gr-muted">
                      {itemsBySupplier[supplier.id].length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setModal(supplier)}
                  title={t("editSupplier")}
                  className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <Pencil size={15} />
                </button>
                <form action={deleteSupplier.bind(null, supplier.id)}>
                  <SubmitButton
                    pendingLabel="…"
                    aria-label={t("deleteSupplier")}
                    className="rounded-md p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 size={15} />
                  </SubmitButton>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal
          title={modal === "new" ? t("newSupplier") : fill(t("editTitle"), { name: modal.full_name })}
          onClose={() => setModal(null)}
        >
          <SupplierForm supplier={modal === "new" ? undefined : modal} onDone={() => setModal(null)} />
        </Modal>
      )}

      {priceListSupplier && (
        <SupplierPriceList
          supplier={priceListSupplier}
          items={itemsBySupplier[priceListSupplier.id] ?? []}
          onClose={() => setPriceListSupplier(null)}
        />
      )}
    </div>
  );
}
