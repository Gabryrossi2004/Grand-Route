"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, ImagePlus, Loader2, Share2, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import JournalPanel from "@/components/JournalPanel";
import { shrinkImage } from "@/lib/shrinkImage";
import { addCountryPhoto, deleteCountryPhoto, listCountryPhotos, setPhotoCaption, type CountryPhoto } from "@/lib/actions/clientPhotos";
import { saveFile, shareFile } from "@/lib/nativeShare";
import { usePathname } from "next/navigation";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { BOARD_TEXTS } from "@/components/memories.texts";

export type BoardTrip = { id: string; title: string; from: string | null; status: "done" | "current" | "upcoming" };

const MAX_FILES = 12;

const monthYear = (iso: string | null, locale: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(locale, { month: "long", year: "numeric" }) : "");
const slug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "foto";

// La bacheca dei ricordi di un paese visitato: foto private del cliente, che può condividerle sui social
export default function CountryBoard({
  country,
  nameIt,
  userId,
  trips,
  place = null,
  onClose,
  onCountChange,
}: {
  country: string;
  nameIt: string;
  userId: string;
  trips: BoardTrip[];
  place?: string | null;
  onClose: () => void;
  onCountChange: (count: number) => void;
}) {
  const tx = useTexts(BOARD_TEXTS);
  const { locale } = useI18n();
  // la bacheca si apre sia nell'area clienti sia in quella dei viaggiatori: il link porta al viaggio nella stessa area
  const tripBase = usePathname().startsWith("/viaggiatore") ? "/viaggiatore/viaggi" : "/client/trips";
  const [photos, setPhotos] = useState<CountryPhoto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tripId, setTripId] = useState<string>(trips.length === 1 ? trips[0].id : "");
  const [open, setOpen] = useState<number | null>(null);
  const [tab, setTab] = useState<"photos" | "diary">(place ? "diary" : "photos");
  const [diaryCount, setDiaryCount] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await listCountryPhotos(country);
    if (res.ok) {
      setPhotos(res.photos);
      onCountChange(res.photos.length);
    } else {
      setError(res.error);
      setPhotos([]);
    }
  }, [country, onCountChange]);

  useEffect(() => {
    let alive = true;
    listCountryPhotos(country).then((res) => {
      if (!alive) return;
      if (res.ok) {
        setPhotos(res.photos);
        onCountChange(res.photos.length);
      } else {
        setError(res.error);
        setPhotos([]);
      }
    });
    return () => {
      alive = false;
    };
  }, [country, onCountChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (open !== null) setOpen(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_FILES);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);
    const supabase = createClient();
    let failed = 0;
    let lastError = "";
    for (let i = 0; i < files.length; i++) {
      setBusy(tx("uploading", { n: i + 1, total: files.length }));
      try {
        if (!files[i].type.startsWith("image/")) throw new Error(tx("notPhoto"));
        const blob = await shrinkImage(files[i]);
        const path = `${userId}/${slug(country)}/${crypto.randomUUID()}.jpg`;
        const up = await supabase.storage.from("client-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw new Error(tx("uploadFail"));
        const saved = await addCountryPhoto({ country, path, tripId: tripId || null, caption: null });
        if (!saved.ok) throw new Error(saved.error);
      } catch (err) {
        failed++;
        lastError = err instanceof Error && err.message !== "formato" && err.message !== "canvas" ? err.message : tx("cantRead");
      }
    }
    setBusy(null);
    if (failed > 0) setError(failed === files.length ? lastError : tx("someFailed", { failed, total: files.length, reason: lastError }));
    await load();
  }

  const current = open !== null && photos ? photos[open] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={tx("boardOf", { country: nameIt })}>
      <button type="button" aria-label={tx("close")} onClick={onClose} className="absolute inset-0 bg-[#0b1626]/70 backdrop-blur-sm" />
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-gr-cream text-gr-primary-ink shadow-2xl sm:rounded-3xl">
        <div className="flex items-start gap-3 border-b border-gr-line px-5 pb-3 pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-gr-accent-text">{tx("kicker")}</p>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight text-gr-primary">{nameIt}</h2>
            {trips.length > 0 && (
              <p className="mt-1 text-sm text-slate-600">
                {trips.map((t, i) => (
                  <span key={t.id}>
                    {i > 0 && " · "}
                    <a href={`${tripBase}/${t.id}`} className="underline decoration-gr-accent-strong underline-offset-2 hover:text-gr-primary">
                      {t.title}
                    </a>
                    <span className="text-slate-500"> ({tx(`status.${t.status}`)}{t.from ? `, ${monthYear(t.from, locale)}` : ""})</span>
                  </span>
                ))}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label={tx("closeBoard")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-black/5">
            <X size={20} />
          </button>
        </div>

        <div className="flex gap-1 border-b border-gr-line px-5 pt-2">
          {(
            [
              ["photos", `${tx("photos")}${photos ? ` (${photos.length})` : ""}`],
              ["diary", `${tx("diary")}${diaryCount ? ` (${diaryCount})` : ""}`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`-mb-px rounded-t-lg border-b-2 px-4 py-2 text-sm font-semibold ${tab === key ? "border-gr-primary text-gr-primary" : "border-transparent text-slate-500 hover:text-gr-primary"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "diary" && (
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <JournalPanel country={country} trips={trips} initialPlace={place} onCountChange={setDiaryCount} />
          </div>
        )}

        <div className={`flex-1 overflow-y-auto px-5 py-4 ${tab === "diary" ? "hidden" : ""}`}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={busy !== null}
              className="flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-strong disabled:opacity-60"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
              {busy ?? tx("addPhotos")}
            </button>
            <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={onPick} />
            {trips.length > 1 && (
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                aria-label={tx("whichTrip")}
                className="rounded-full border border-gr-line bg-white px-3 py-2 text-sm"
              >
                <option value="">{tx("noTrip")}</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            )}
          </div>
          {error && <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}

          {photos === null ? (
            <p className="flex items-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin" /> {tx("loading")}
            </p>
          ) : photos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-6 text-center text-sm text-slate-600">
              {tx("empty")}
              <br />
              {tx("private")}
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((p, i) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setOpen(i)} className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-[#efe3c8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.caption || tx("photoOf", { country: nameIt })} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-slate-500">{tx("footer")}</p>
        </div>
      </div>

      {current && photos && open !== null && (
        <Lightbox
          key={current.id}
          photo={current}
          nameIt={nameIt}
          index={open}
          total={photos.length}
          onPrev={() => setOpen((open - 1 + photos.length) % photos.length)}
          onNext={() => setOpen((open + 1) % photos.length)}
          onClose={() => setOpen(null)}
          onDeleted={async () => {
            setOpen(null);
            await load();
          }}
          onCaption={(text) => setPhotos((list) => list?.map((p) => (p.id === current.id ? { ...p, caption: text || null } : p)) ?? list)}
        />
      )}
    </div>
  );
}

function Lightbox({
  photo,
  nameIt,
  index,
  total,
  onPrev,
  onNext,
  onClose,
  onDeleted,
  onCaption,
}: {
  photo: CountryPhoto;
  nameIt: string;
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onDeleted: () => void;
  onCaption: (text: string) => void;
}) {
  const tx = useTexts(BOARD_TEXTS);
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [note, setNote] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<File | null>(null);

  // Prepara già il file, così la condivisione parte subito al tocco (i telefoni la vogliono immediata)
  useEffect(() => {
    let alive = true;
    fetch(photo.url)
      .then((r) => r.blob())
      .then((b) => {
        if (alive) fileRef.current = new File([b], `${slug(nameIt)}.jpg`, { type: "image/jpeg" });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [photo.url, nameIt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.tagName === "INPUT";
      if (typing) return;
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPrev, onNext]);

  async function getFile(): Promise<File | null> {
    if (fileRef.current) return fileRef.current;
    try {
      const blob = await (await fetch(photo.url)).blob();
      fileRef.current = new File([blob], `${slug(nameIt)}.jpg`, { type: "image/jpeg" });
      return fileRef.current;
    } catch {
      return null;
    }
  }

  async function download() {
    const file = await getFile();
    if (!file) {
      setNote(tx("cantDownload"));
      return;
    }
    await saveFile(file, file.name);
  }

  async function share() {
    setNote(null);
    const file = await getFile();
    if (!file) {
      setNote(tx("cantPrepare"));
      return;
    }
    const text = caption.trim() || nameIt;
    const res = await shareFile(file, { title: nameIt, text });
    if (res !== "unsupported") return; // condivisa, o ha chiuso lui la finestra di condivisione
    // Computer o browser senza condivisione di file: si scarica la foto, da caricare poi sul social
    await download();
    setNote(tx("noShare"));
  }

  async function saveCaption() {
    const text = caption.trim();
    if (text === (photo.caption ?? "")) return;
    const res = await setPhotoCaption(photo.id, text);
    if (res.ok) onCaption(text);
    else setNote(res.error);
  }

  async function remove() {
    setBusy(true);
    const res = await deleteCountryPhoto(photo.id);
    setBusy(false);
    if (res.ok) onDeleted();
    else setNote(res.error);
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0b1626]/95" role="dialog" aria-modal="true" aria-label={tx("photo")}>
      <div className="flex items-center justify-between px-4 py-3 text-white/80">
        <span className="text-sm">
          {index + 1} / {total}
        </span>
        <button type="button" onClick={onClose} aria-label={tx("closePhoto")} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
          <X size={20} />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.caption || tx("photoOf", { country: nameIt })} className="max-h-full max-w-full rounded-lg object-contain" />
        {total > 1 && (
          <>
            <button type="button" onClick={onPrev} aria-label={tx("prev")} className="absolute left-2 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white hover:bg-black/60">
              <ChevronLeft size={22} />
            </button>
            <button type="button" onClick={onNext} aria-label={tx("next")} className="absolute right-2 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white hover:bg-black/60">
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>
      <div className="mx-auto w-full max-w-xl space-y-2 px-4 pb-5 pt-3">
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={saveCaption}
          maxLength={300}
          placeholder={tx("captionPh")}
          className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/50 focus:border-gr-accent-strong focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={share} className="flex items-center gap-2 rounded-full bg-gr-accent-strong px-4 py-2 text-sm font-semibold text-[#14233a] hover:bg-[#d49a35]">
            <Share2 size={16} /> {tx("share")}
          </button>
          <button type="button" onClick={download} className="flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">
            <Download size={16} /> {tx("download")}
          </button>
          <span className="flex-1" />
          {confirmDelete ? (
            <span className="flex items-center gap-2 text-sm text-white">
              {tx("deleteQ")}
              <button type="button" onClick={remove} disabled={busy} className="rounded-full bg-red-600 px-3 py-1.5 text-sm font-semibold hover:bg-red-700 disabled:opacity-60">
                {tx("deleteYes")}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full border border-white/25 px-3 py-1.5 text-sm hover:bg-white/10">
                {tx("no")}
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} aria-label={tx("deletePhoto")} className="grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
              <Trash2 size={18} />
            </button>
          )}
        </div>
        {note && <p className="text-xs text-amber-200">{note}</p>}
      </div>
    </div>
  );
}
