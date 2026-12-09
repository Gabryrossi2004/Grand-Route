"use client";

import { useState } from "react";
import type { PriceMode, Trip } from "@/lib/types";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

export default function TripPriceFields({ trip }: { trip: Trip }) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const [priceMode, setPriceMode] = useState<PriceMode>(trip.price_mode);

  return (
    <div className="rounded-lg bg-slate-50 p-4 sm:col-span-2">
      <label htmlFor="price_mode" className="mb-1 block text-sm font-medium text-slate-700">
        {t("priceMode")}
      </label>
      <select
        id="price_mode"
        name="price_mode"
        value={priceMode}
        onChange={(e) => setPriceMode(e.target.value as PriceMode)}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent sm:w-auto"
      >
        <option value="nessuno">{t("priceNone")}</option>
        <option value="lordo">{t("priceGross")}</option>
        <option value="commissioni">{t("priceCommission")}</option>
      </select>

      {priceMode === "lordo" && (
        <div className="mt-3 max-w-xs">
          <label htmlFor="price_amount" className="mb-1 block text-xs font-medium text-slate-600">
            {t("priceTotal")}
          </label>
          <input
            id="price_amount"
            name="price_amount"
            type="number"
            step="0.01"
            min="0"
            defaultValue={trip.price_amount ?? ""}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
      )}

      {priceMode === "commissioni" && (
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <div>
            <label htmlFor="price_net" className="mb-1 block text-xs font-medium text-slate-600">
              {t("priceNet")}
            </label>
            <input
              id="price_net"
              name="price_net"
              type="number"
              step="0.01"
              min="0"
              defaultValue={trip.price_net ?? ""}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
            />
          </div>
          <div>
            <label htmlFor="price_commission" className="mb-1 block text-xs font-medium text-slate-600">
              {t("priceYourCommission")}
            </label>
            <input
              id="price_commission"
              name="price_commission"
              type="number"
              step="0.01"
              min="0"
              defaultValue={trip.price_commission ?? ""}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
            />
          </div>
        </div>
      )}
    </div>
  );
}
