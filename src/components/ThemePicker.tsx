import { themeOptions } from "@/lib/themes";
import { getProTexts } from "@/lib/i18n/server";
import { EDITOR_BITS_TEXTS } from "./editorBits.texts";
import type { TripTheme } from "@/lib/types";
import { updateTripTheme } from "@/app/dashboard/trips/[id]/actions";

export default async function ThemePicker({ tripId, current }: { tripId: string; current: TripTheme }) {
  const { t } = await getProTexts(EDITOR_BITS_TEXTS);
  return (
    <form action={updateTripTheme.bind(null, tripId)} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {themeOptions.map((theme) => {
        const isActive = theme.id === current;
        return (
          <button
            key={theme.id}
            type="submit"
            name="theme"
            value={theme.id}
            title={t(`theme_${theme.id}_d` as const)}
            className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-center transition ${
              isActive ? "border-[#d3b589] bg-gr-cream" : "border-gr-line bg-white hover:bg-slate-50"
            }`}
          >
            <span
              className="h-8 w-8 rounded-full border border-black/5"
              style={{ background: `linear-gradient(135deg, ${theme.swatchFrom}, ${theme.swatchTo})` }}
            />
            <span className="text-xs font-medium text-slate-700">{t(`theme_${theme.id}` as const)}</span>
          </button>
        );
      })}
    </form>
  );
}
