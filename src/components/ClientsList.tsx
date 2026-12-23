"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Client } from "@/lib/types";
import { useTexts } from "@/components/I18nProvider";
import { CLIENTS_TEXTS } from "@/components/clients.texts";

export type ClientListItem = Pick<Client, "id" | "full_name" | "email" | "phone">;

// con migliaia di clienti l'elenco intero rallenterebbe la pagina: si mostrano i primi e si cerca
const SHOWN = 200;

export default function ClientsList({ clients }: { clients: ClientListItem[] }) {
  const t = useTexts(CLIENTS_TEXTS);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((client) => {
      const haystack = `${client.full_name} ${client.email ?? ""} ${client.phone ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [clients, query]);

  return (
    <div>
      {clients.length > 0 && (
        <div className="relative mb-5 max-w-sm">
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

      {clients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-500">{t("noClients")}</p>
          <Link href="/dashboard/clients/new" className="mt-3 inline-block text-sm font-medium text-gr-primary hover:underline">
            {t("addFirst")}
          </Link>
          <Link href="/dashboard/importa" className="mt-2 block text-sm font-medium text-gr-primary hover:underline">
            {t("importFirst")}
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-500">{t("noMatch")}</p>
      ) : (
        <>
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-gr-line bg-white">
          {filtered.slice(0, SHOWN).map((client) => (
            <Link
              key={client.id}
              href={`/dashboard/clients/${client.id}`}
              className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-sm font-semibold text-white">
                  {client.full_name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{client.full_name}</p>
                  {client.email && <p className="truncate text-sm text-slate-500">{client.email}</p>}
                </div>
              </div>
              {client.phone && <p className="shrink-0 text-sm text-slate-500">{client.phone}</p>}
            </Link>
          ))}
        </div>
        {filtered.length > SHOWN && (
          <p className="mt-3 text-sm text-slate-500">{t("showingFirst", { n: SHOWN, total: filtered.length })}</p>
        )}
        </>
      )}
    </div>
  );
}
