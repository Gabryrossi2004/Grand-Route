"use client";

import { useTexts } from "@/components/I18nProvider";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";
import { useI18n } from "@/components/I18nProvider";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { HelpCircle, ImagePlus, MessageCircle, Star } from "lucide-react";
import RichTextEditor from "@/components/LazyRichTextEditor";
import { countryOptionsIn } from "@/lib/geo/countryCodes";
import type { CommunityPostKind } from "@/lib/types";

const KINDS = [
  { value: "recensione", icon: Star },
  { value: "domanda", icon: HelpCircle },
  { value: "chat", icon: MessageCircle },
] as const satisfies readonly { value: CommunityPostKind; icon: typeof Star }[];

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

export default function PostComposer({
  action,
  placeholder,
  defaultKind = "chat",
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string }>;
  placeholder?: string;
  defaultKind?: CommunityPostKind;
}) {
  const t = useTexts(COMMUNITY_TEXTS);
  const { lang } = useI18n();
  const [state, formAction, pending] = useActionState(action, undefined);
  const [kind, setKind] = useState<CommunityPostKind>(defaultKind);
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(0);
  const [photoCount, setPhotoCount] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const prevStateRef = useRef(state);
  const countries = useMemo(() => countryOptionsIn(lang), [lang]);

  useEffect(() => {
    if (state !== prevStateRef.current && !state?.error) {
      setBody("");
      setRating(0);
      setPhotoCount(0);
      formRef.current?.reset();
    }
    prevStateRef.current = state;
  }, [state]);

  return (
    <form
      ref={formRef}
      action={(formData) => {
        formData.set("body", body);
        formData.set("kind", kind);
        formData.set("rating", String(rating));
        formAction(formData);
      }}
      className="flex flex-col gap-3 rounded-2xl border border-gr-line bg-white p-4 shadow-sm shadow-gr-line/30"
    >
      <div className="flex flex-wrap gap-1.5">
        {KINDS.map((k) => {
          const Icon = k.icon;
          const active = kind === k.value;
          return (
            <button
              key={k.value}
              type="button"
              onClick={() => setKind(k.value)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-muted-2 hover:bg-gr-sand"
              }`}
            >
              <Icon size={14} />
              {t(`kind_${k.value}`)}
            </button>
          );
        })}
      </div>
      <p className="-mt-1 text-xs text-slate-500">{t(`hint_${kind}`)}</p>

      {kind === "recensione" && (
        <>
          <input type="text" name="subject" required placeholder={t("subjectPh")} className={inputClass} />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-0.5" role="radiogroup" aria-label={t("rating")}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={t("nStars", { n })} className="p-0.5">
                  <Star size={22} className={n <= rating ? "fill-gr-accent text-gr-accent" : "text-slate-300"} />
                </button>
              ))}
            </div>
            <select name="country_code" defaultValue="" className="rounded-lg border border-slate-300 px-2 py-2 text-sm">
              <option value="">{t("countryOptional")}</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            <select name="would_resell" defaultValue="" className="rounded-lg border border-slate-300 px-2 py-2 text-sm">
              <option value="">{t("resellQ")}</option>
              <option value="si">{t("resellYes")}</option>
              <option value="no">{t("resellNo")}</option>
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input type="text" name="pros" placeholder={t("pros")} className={inputClass} />
            <input type="text" name="cons" placeholder={t("cons")} className={inputClass} />
          </div>
        </>
      )}

      {kind === "domanda" && <input type="text" name="title" required placeholder={t("questionPh")} className={inputClass} />}

      <RichTextEditor
        value={body}
        onChange={setBody}
        placeholder={
          placeholder ??
          (kind === "recensione" ? t("bodyReview") : kind === "domanda" ? t("bodyQuestion") : t("bodyChat"))
        }
      />

      <p className="text-xs text-slate-500">
        {t("rules")}{" "}
        <a href="/termini#community" className="underline">
          {t("rulesLink")}
        </a>
      </p>

      <div className="flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-gr-muted-2 hover:text-gr-primary">
          <ImagePlus size={16} />
          {photoCount > 0 ? t("photosSelected", { n: photoCount }) : t("attachPhotos")}
          <input
            type="file"
            name="photos"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={(e) => setPhotoCount(e.target.files?.length ?? 0)}
          />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {pending ? t("publishing") : t("publish")}
        </button>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
