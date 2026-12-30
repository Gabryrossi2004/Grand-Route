"use client";

import { useRef, useState } from "react";
import type { Client } from "@/lib/types";
import ClientDetailsFields from "@/components/ClientDetailsFields";
import DocumentReader from "@/components/clients/DocumentReader";
import { useTexts } from "@/components/I18nProvider";
import { CLIENTS_TEXTS } from "@/components/clients.texts";

const inputClass = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";

/** I campi della scheda cliente nel gestionale, nuova o già salvata, con la lettura da un documento. */
export default function ClientSheetFields({ client }: { client?: Client }) {
  const t = useTexts(CLIENTS_TEXTS);
  const box = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState<Record<string, { value: string; rev: number }>>({});

  // i campi di testo tengono da soli il loro valore: si scrive lì; le date sono del nostro calendario e passano da `filled`
  function fill(values: Record<string, string>) {
    const dates: [string, string][] = [];
    for (const [name, value] of Object.entries(values)) {
      const field = box.current?.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`);
      if (field && field.type !== "hidden") field.value = value;
      else dates.push([name, value]);
    }
    setFilled((was) => ({ ...was, ...Object.fromEntries(dates.map(([name, value]) => [name, { value, rev: (was[name]?.rev ?? 0) + 1 }])) }));
    const details = box.current?.querySelector("details");
    if (details) details.open = true;
  }

  return (
    <div ref={box} className="flex flex-col gap-4">
      <DocumentReader onFill={fill} />
      <div>
        <label htmlFor="full_name" className={labelClass}>
          {t(client ? "fullName" : "fullNameReq")}
        </label>
        <input id="full_name" name="full_name" required defaultValue={client?.full_name ?? ""} className={inputClass} />
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>
          {t("email")}
        </label>
        <input id="email" name="email" type="email" defaultValue={client?.email ?? ""} className={inputClass} />
      </div>
      <div>
        <label htmlFor="phone" className={labelClass}>
          {t("phone")}
        </label>
        <input id="phone" name="phone" defaultValue={client?.phone ?? ""} className={inputClass} />
      </div>
      <div>
        <label htmlFor="notes" className={labelClass}>
          {t("notes")}
        </label>
        <textarea id="notes" name="notes" rows={3} defaultValue={client?.notes ?? ""} className={inputClass} />
      </div>
      <ClientDetailsFields client={client} agency filled={filled} />
    </div>
  );
}
