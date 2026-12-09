"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import type { Supplier, SupplierCategory, SupplierPriceListItem } from "@/lib/types";
import { supplierCategoryOptions } from "@/lib/serviceStatus";
import { fill, type TFn } from "@/lib/i18n/texts";
import Modal from "@/components/Modal";
import SubmitButton from "@/components/SubmitButton";
import DropzoneUpload from "@/components/DropzoneUpload";
import {
  createPriceListItem,
  deletePriceListItem,
  extractPriceListFromFile,
  savePriceListItems,
  updatePriceListItem,
} from "@/app/dashboard/suppliers/actions";
import DateField from "@/components/DateField";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { SUPPLIERS_TEXTS } from "./suppliers.texts";

type ProposedItem = {
  category: SupplierCategory;
  title: string;
  description: string | null;
  price: number | null;
  unit: string | null;
  valid_from: string | null;
  valid_to: string | null;
  notes: string | null;
};

function formatValidity(item: SupplierPriceListItem, t: TFn<typeof SUPPLIERS_TEXTS>, locale: string) {
  if (!item.valid_from && !item.valid_to) return null;
  const d = (v: string) => new Date(v).toLocaleDateString(locale);
  if (item.valid_from && item.valid_to) return fill(t("validFromTo"), { from: d(item.valid_from), to: d(item.valid_to) });
  return item.valid_from ? fill(t("validFrom"), { date: d(item.valid_from) }) : fill(t("validTo"), { date: d(item.valid_to!) });
}

function ItemForm({
  supplierId,
  item,
  onDone,
}: {
  supplierId: string;
  item?: SupplierPriceListItem;
  onDone: () => void;
}) {
  const t = useTexts(SUPPLIERS_TEXTS);
  const isEdit = Boolean(item);
  const action = isEdit ? updatePriceListItem.bind(null, item!.id) : createPriceListItem.bind(null, supplierId);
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
          <label htmlFor="title" className="mb-1 block text-sm font-medium text-slate-700">
            {t("serviceName")}
          </label>
          <input
            id="title"
            name="title"
            required
            defaultValue={item?.title ?? ""}
            placeholder={t("serviceNamePh")}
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
            defaultValue={item?.category ?? "altro"}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            {supplierCategoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(`cat_${option.value as SupplierCategory}` as const)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="description" className="mb-1 block text-sm font-medium text-slate-700">
          {t("description")}
        </label>
        <textarea
          id="description"
          name="description"
          rows={2}
          defaultValue={item?.description ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className="mb-1 block text-sm font-medium text-slate-700">
            {t("price")}
          </label>
          <input
            id="price"
            name="price"
            type="number"
            step="0.01"
            defaultValue={item?.price ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
        <div>
          <label htmlFor="unit" className="mb-1 block text-sm font-medium text-slate-700">
            {t("unit")}
          </label>
          <input
            id="unit"
            name="unit"
            placeholder={t("unitPh")}
            defaultValue={item?.unit ?? ""}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="valid_from" className="mb-1 block text-sm font-medium text-slate-700">
            {t("validFromLabel")}
          </label>
          <DateField id="valid_from" name="valid_from" defaultValue={item?.valid_from ?? ""} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent" />
        </div>
        <div>
          <label htmlFor="valid_to" className="mb-1 block text-sm font-medium text-slate-700">
            {t("validToLabel")}
          </label>
          <DateField id="valid_to" name="valid_to" defaultValue={item?.valid_to ?? ""} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent" />
        </div>
      </div>
      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">
          {t("conditions")}
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          defaultValue={item?.notes ?? ""}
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
          pendingLabel={isEdit ? t("saving") : t("adding")}
          className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {isEdit ? t("saveChanges") : t("addItem")}
        </SubmitButton>
      </div>
    </form>
  );
}

// Carica un listino (Excel/CSV/testo): l'AI propone le voci, ma non viene
// salvato nulla finché l'agente non rivede e confirma — un'estrazione
// imprecisa non deve mai finire in rubrica senza controllo.
function ImportPanel({ supplierId, onSaved }: { supplierId: string; onSaved: () => void }) {
  const t = useTexts(SUPPLIERS_TEXTS);
  const [proposed, setProposed] = useState<ProposedItem[] | null>(null);
  const [extractState, runExtract, extracting] = useActionState(
    async (_prev: { error: string | null }, formData: FormData) => {
      const result = await extractPriceListFromFile(formData);
      if ("error" in result) return { error: result.error };
      setProposed(result.items);
      return { error: null };
    },
    { error: null },
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!proposed || proposed.length === 0) return;
    setSaving(true);
    await savePriceListItems(supplierId, proposed);
    setSaving(false);
    setProposed(null);
    onSaved();
  }

  function updateProposed(index: number, patch: Partial<ProposedItem>) {
    setProposed((prev) => (prev ? prev.map((item, i) => (i === index ? { ...item, ...patch } : item)) : prev));
  }

  function removeProposed(index: number) {
    setProposed((prev) => (prev ? prev.filter((_, i) => i !== index) : prev));
  }

  if (proposed) {
    return (
      <div className="rounded-lg border border-gr-line bg-gr-paper p-4">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <Sparkles size={14} className="text-gr-accent" /> {fill(t("foundItems"), { n: proposed.length })}
          </h4>
          <button
            type="button"
            onClick={() => setProposed(null)}
            className="text-xs font-medium text-slate-500 hover:underline"
          >
            {t("cancelImport")}
          </button>
        </div>
        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {proposed.map((item, index) => (
            <div key={index} className="flex items-start gap-2 rounded-md border border-slate-200 bg-white p-2.5">
              <div className="grid min-w-0 flex-1 gap-1.5 sm:grid-cols-[1fr_auto_auto]">
                <input
                  value={item.title}
                  onChange={(e) => updateProposed(index, { title: e.target.value })}
                  className="min-w-0 rounded border border-slate-300 px-2 py-1 text-sm outline-none focus:border-gr-accent"
                />
                <select
                  value={item.category}
                  onChange={(e) => updateProposed(index, { category: e.target.value as SupplierCategory })}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-gr-accent"
                >
                  {supplierCategoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(`cat_${option.value as SupplierCategory}` as const)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={item.price ?? ""}
                  onChange={(e) => updateProposed(index, { price: e.target.value ? Number(e.target.value) : null })}
                  placeholder={t("pricePh")}
                  className="w-24 rounded border border-slate-300 px-2 py-1 text-sm outline-none focus:border-gr-accent"
                />
              </div>
              <button
                type="button"
                onClick={() => removeProposed(index)}
                title={t("removeItem")}
                className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-500"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || proposed.length === 0}
            className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
          >
            {saving ? t("saving") : fill(t("saveN"), { n: proposed.length })}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={runExtract} className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
      <h4 className="mb-2 text-sm font-semibold text-slate-700">{t("importFromFile")}</h4>
      <DropzoneUpload name="file" accept=".xlsx,.csv,.txt,.md" label={t("uploadPriceList")} autoSubmit={false} />
      {extractState.error && <p className="mt-2 text-sm text-red-600">{extractState.error}</p>}
      <div className="mt-3 flex justify-end">
        <SubmitButton
          pendingLabel={t("readingPriceList")}
          className="flex items-center gap-1.5 rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          <Sparkles size={14} /> {t("letZefiroRead")}
        </SubmitButton>
      </div>
      {extracting && <p className="mt-1 text-xs text-slate-500">{t("mayTake")}</p>}
    </form>
  );
}

export default function SupplierPriceList({
  supplier,
  items,
  onClose,
}: {
  supplier: Supplier;
  items: SupplierPriceListItem[];
  onClose: () => void;
}) {
  const t = useTexts(SUPPLIERS_TEXTS);
  const { locale } = useI18n();
  const [itemModal, setItemModal] = useState<"new" | SupplierPriceListItem | null>(null);
  const router = useRouter();

  return (
    <Modal title={fill(t("priceListOf"), { name: supplier.full_name })} onClose={onClose} wide>
      <div className="flex flex-col gap-5">
        <ImportPanel supplierId={supplier.id} onSaved={() => router.refresh()} />

        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-700">{fill(t("itemsInList"), { n: items.length })}</h4>
          <button
            type="button"
            onClick={() => setItemModal("new")}
            className="flex items-center gap-1 rounded-md border border-gr-primary/30 px-3 py-1.5 text-xs font-medium text-gr-primary hover:bg-gr-primary/5"
          >
            <Plus size={13} /> {t("addManually")}
          </button>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-slate-500">{t("noItems")}</p>
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-gr-line bg-white">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                      {t(`cat_${item.category}` as const)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {[
                      item.price != null ? `€${item.price.toFixed(2)}${item.unit ? ` ${item.unit}` : ""}` : null,
                      formatValidity(item, t, locale),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setItemModal(item)}
                    title={t("editItem")}
                    className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Pencil size={14} />
                  </button>
                  <form action={deletePriceListItem.bind(null, item.id)}>
                    <SubmitButton
                      pendingLabel="…"
                      className="rounded-md p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 size={14} />
                    </SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {itemModal && (
        <Modal
          title={itemModal === "new" ? t("newItem") : fill(t("editTitle"), { name: itemModal.title })}
          onClose={() => setItemModal(null)}
        >
          <ItemForm
            supplierId={supplier.id}
            item={itemModal === "new" ? undefined : itemModal}
            onDone={() => setItemModal(null)}
          />
        </Modal>
      )}
    </Modal>
  );
}
