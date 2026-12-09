"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/shrinkImage";
import { MEDIA_BUCKET, mediaUrl } from "@/lib/network/media";
import { addTravelerPhoto, removeTravelerPhoto, setTravelerCover } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { SHOWCASE_TEXTS } from "../settings.texts";

const MAX = 6;
const btn = "inline-flex items-center gap-1.5 rounded-full border border-gr-primary px-4 py-2 text-sm font-semibold text-gr-primary hover:bg-gr-primary hover:text-white disabled:opacity-60";

// Copertina e foto della vetrina per i viaggiatori. Se mancano, i viaggiatori vedono quelle della vetrina nella Rete.
export default function TravelerPhotos({ userId, cover, gallery, fallbackCover }: { userId: string; cover: string | null; gallery: string[]; fallbackCover: string | null }) {
  const t = useTexts(SHOWCASE_TEXTS);
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  async function upload(file: File, maxSide: number) {
    if (!file.type.startsWith("image/")) throw new Error(t("notPhoto"));
    const blob = await shrinkImage(file, maxSide);
    const path = `${userId}/viaggiatori-${crypto.randomUUID()}.jpg`;
    const up = await createClient().storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (up.error) throw new Error(t("uploadFail"));
    return path;
  }

  async function run(label: string, fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    setBusy(label);
    try {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else router.refresh();
    } catch (e) {
      setError(e instanceof Error && e.message.length < 120 ? e.message : t("cantRead"));
    }
    setBusy(null);
  }

  async function onCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await run(t("uploadingCover"), async () => setTravelerCover(await upload(file, 1800)));
  }
  async function onGallery(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX - gallery.length);
    e.target.value = "";
    for (let i = 0; i < files.length; i++) {
      await run(t("uploadingN", { i: i + 1, n: files.length }), async () => addTravelerPhoto(await upload(files[i], 1400)));
    }
  }

  const shownCover = mediaUrl(cover ?? fallbackCover, 960);
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-gr-line bg-white p-5">
      <div>
        <h2 className="font-semibold text-gr-primary">{t("photosTitle")}</h2>
        <p className="text-sm text-slate-600">
          {t("photosHint", { max: MAX })}
        </p>
      </div>
      <div>
        <div
          className="flex h-36 items-end rounded-xl bg-cover bg-center p-3 sm:h-44"
          style={shownCover ? { backgroundImage: `url("${shownCover}")` } : { background: "linear-gradient(135deg, #233c5e, #17283f)" }}
        >
          {!cover && <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs text-slate-600">{fallbackCover ? t("coverFromNetwork") : t("noCover")}</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={!!busy} onClick={() => coverInput.current?.click()} className={btn}>
            <ImagePlus size={15} /> {cover ? t("changeCover") : t("addCover")}
          </button>
          {cover && (
            <button type="button" disabled={!!busy} onClick={() => run(t("removingCover"), () => setTravelerCover(null))} className="text-sm font-medium text-slate-500 hover:text-red-600">
              {t("remove")}
            </button>
          )}
        </div>
        <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={onCover} />
      </div>
      <div>
        <ul className="flex flex-wrap gap-2">
          {gallery.map((p) => (
            <li key={p} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(p, 330) ?? ""} alt="" className="h-20 w-28 rounded-lg object-cover" />
              <button
                type="button"
                disabled={!!busy}
                onClick={() => run(t("removingPhoto"), () => removeTravelerPhoto(p))}
                aria-label={t("removePhoto")}
                className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-600 shadow hover:text-red-600"
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
        {gallery.length < MAX && (
          <button type="button" disabled={!!busy} onClick={() => galleryInput.current?.click()} className={`${btn} mt-2`}>
            <ImagePlus size={15} /> {t("addPhotos", { n: gallery.length, max: MAX })}
          </button>
        )}
        <input ref={galleryInput} type="file" accept="image/*" multiple className="hidden" onChange={onGallery} />
      </div>
      {busy && (
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 size={15} className="animate-spin" /> {busy}
        </p>
      )}
      {error && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}
    </section>
  );
}
