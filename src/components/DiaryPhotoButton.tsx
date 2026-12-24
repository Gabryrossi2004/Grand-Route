"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/shrinkImage";
import { useTexts } from "@/components/I18nProvider";
import { DIARY_PHOTO_TEXTS } from "@/app/client/client.texts";
import { addCountryPhoto, listCountryPhotos, type CountryPhoto } from "@/lib/actions/clientPhotos";

const MAX_FILES = 12;
const slug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "foto";

// Foto di oggi dalla pagina del diario (aperta dalla notifica della sera): finiscono nella bacheca
// dei ricordi del paese, con il luogo del giorno come didascalia.
export default function DiaryPhotoButton({
  userId,
  country,
  tripId,
  place,
}: {
  userId: string;
  country: string;
  tripId: string;
  place: string | null;
}) {
  const t = useTexts(DIARY_PHOTO_TEXTS);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState<CountryPhoto[]>([]);

  async function loadToday() {
    const res = await listCountryPhotos(country);
    if (!res.ok) return;
    const day = new Date().toDateString();
    setToday(res.photos.filter((p) => new Date(p.createdAt).toDateString() === day));
  }

  useEffect(() => {
    let alive = true;
    listCountryPhotos(country).then((res) => {
      if (!alive || !res.ok) return;
      const day = new Date().toDateString();
      setToday(res.photos.filter((p) => new Date(p.createdAt).toDateString() === day));
    });
    return () => {
      alive = false;
    };
  }, [country]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_FILES);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);
    const supabase = createClient();
    let failed = 0;
    let lastError = "";
    for (let i = 0; i < files.length; i++) {
      setBusy(t("uploading", { n: i + 1, total: files.length }));
      try {
        if (!files[i].type.startsWith("image/")) throw new Error(t("notPhoto"));
        const blob = await shrinkImage(files[i]);
        const path = `${userId}/${slug(country)}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from("client-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw new Error(t("uploadFailed"));
        const saved = await addCountryPhoto({ country, path, tripId, caption: place });
        if (!saved.ok) throw new Error(saved.error);
      } catch (err) {
        failed++;
        lastError = err instanceof Error && err.message !== "formato" && err.message !== "canvas" ? err.message : t("unreadable");
      }
    }
    setBusy(null);
    if (failed > 0) setError(failed === files.length ? lastError : `${t("someFailed", { n: failed, total: files.length })} ${lastError}`);
    await loadToday();
  }

  return (
    <div className="rounded-2xl border border-gr-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy !== null}
          className="flex items-center gap-2 rounded-full border border-gr-primary px-4 py-2 text-sm font-semibold text-gr-primary hover:bg-gr-primary hover:text-white disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
          {busy ?? t("add")}
        </button>
        <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={onPick} />
        <p className="min-w-0 flex-1 basis-48 text-xs text-slate-500">
          {place ? t("privatePlace", { place }) : t("private")}
        </p>
      </div>
      {error && <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}
      {today.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-medium text-slate-600">
            {today.length === 1 ? t("one") : t("many", { n: today.length })}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {today.slice(0, 12).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} src={p.url} alt={p.caption ?? t("alt")} className="h-16 w-16 rounded-lg object-cover" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
