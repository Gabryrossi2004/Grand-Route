"use client";

import { useState } from "react";
import { setClientUploadsAllowed } from "@/lib/actions/clientUploads";

// Permettere ai clienti di caricare una copia dei documenti nella loro scheda (di base spento)
export default function ClientUploadsCard({ initiallyOn }: { initiallyOn: boolean }) {
  const [on, setOn] = useState(initiallyOn);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setOn(next);
    setSaving(true);
    setMessage(null);
    try {
      const r = await setClientUploadsAllowed(next);
      if (!r.ok) {
        setOn(!next);
        setMessage(r.error);
      }
    } catch {
      setOn(!next);
      setMessage("Non è stato possibile salvare. Riprova.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-[#e6d7bb] bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-[#233c5e]">Documenti caricati dai clienti</h2>
      <p className="mb-3 text-xs text-slate-500">
        Se lo attivi, i clienti con un account possono caricare dalla loro area una copia del passaporto o della carta d&apos;identità
        (PDF o foto, fino a 8 file da 5 MB). Il file compare nella scheda di quel cliente e lo vedono solo il cliente, tu e il tuo team.
        Puoi eliminarlo quando vuoi, e lo può eliminare anche il cliente. Grand Route ospita i file per tuo conto: tu resti il titolare di
        questi dati, quindi chiedi solo ciò che ti serve davvero e cancella le copie quando la pratica è chiusa.
      </p>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={on} disabled={saving} onChange={(e) => toggle(e.target.checked)} />
        Permetti ai clienti di caricare i documenti
      </label>
      {message && <p className="mt-2 text-sm text-red-700">{message}</p>}
    </section>
  );
}
