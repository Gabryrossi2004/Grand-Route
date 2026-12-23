"use client";

import { BookOpen, Pencil, Sparkles } from "lucide-react";
import GenerateWithZefiro from "@/app/dashboard/trips/new/GenerateWithZefiro";
import { triggerZefiroAction } from "@/components/ZefiroFloating";
import DateField from "@/components/DateField";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { createTravelerTrip } from "../../actions";
import { useActionState, useState } from "react";
import { useTexts } from "@/components/I18nProvider";
import { TRAVELER_NEW_TRIP_TEXTS } from "./TravelerNewTrip.texts";

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

// Tre modi per cominciare: proposte pronte (gratis), Zefiro con l'AI (limitato) o un viaggio vuoto
export default function TravelerNewTrip({ left, total }: { left: number; total: number }) {
  const t = useTexts(TRAVELER_NEW_TRIP_TEXTS);
  const [state, formAction, pending] = useActionState(createTravelerTrip, undefined);
  const [start, setStart] = useState("");
  const noAi = left <= 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("howStart")}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <button
          type="button"
          onClick={() => triggerZefiroAction("new-trip-proposals")}
          className="flex flex-col gap-2 rounded-2xl border-2 border-emerald-600 bg-white p-5 text-left transition hover:bg-emerald-50"
        >
          <span className="flex items-center gap-2 text-lg font-semibold text-emerald-800">
            <BookOpen size={20} /> {t("ideas")}
          </span>
          <span className="text-sm text-slate-600">{t("ideasText")}</span>
          <span className="mt-auto w-fit rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">{t("free")}</span>
        </button>
        <button
          type="button"
          disabled={noAi}
          onClick={() => triggerZefiroAction("new-trip")}
          className="flex flex-col gap-2 rounded-2xl border-2 border-gr-primary bg-white p-5 text-left transition hover:bg-[#eef2f8] disabled:opacity-60"
        >
          <span className="flex items-center gap-2 text-lg font-semibold text-gr-primary">
            <Sparkles size={20} /> {t("tell", { name: ASSISTANT_NAME })}
          </span>
          <span className="text-sm text-slate-600">{t("tellText", { name: ASSISTANT_NAME })}</span>
          <span className="mt-auto w-fit rounded-full bg-gr-primary px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {noAi ? t("usedUp") : t("aiLeft", { left, total })}
          </span>
        </button>
      </div>

      <section className="rounded-2xl border border-gr-line bg-white p-5">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-gr-primary">
          <Pencil size={18} /> {t("emptyTitle")}
        </h2>
        <p className="mb-3 text-sm text-slate-600">{t("emptyText")}</p>
        <form action={formAction} className="grid gap-3 sm:grid-cols-2">
          <input name="title" required minLength={2} maxLength={160} placeholder={t("titlePh")} className={field} />
          <input name="destination" maxLength={120} placeholder={t("destinationPh")} className={field} />
          <label className="text-xs font-medium text-slate-600">
            {t("howManyDays")}
            <input name="days" type="number" inputMode="numeric" min={1} max={30} defaultValue={5} className={`${field} mt-1`} />
          </label>
          <div className="text-xs font-medium text-slate-600">
            <label htmlFor="start_date">{t("departure")}</label>
            <div className="mt-1">
              <DateField id="start_date" name="start_date" value={start} onChange={setStart} placeholder={t("pickDay")} className={field} />
            </div>
          </div>
          {state?.error && <p className="text-sm text-red-600 sm:col-span-2">{state.error}</p>}
          <button type="submit" disabled={pending} className="rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60 sm:col-span-2 sm:w-fit">
            {pending ? t("creating") : t("create")}
          </button>
        </form>
      </section>

      <GenerateWithZefiro clients={[]} promptStyles={[]} showButton={false} traveler={{ left, total }} />
    </div>
  );
}
