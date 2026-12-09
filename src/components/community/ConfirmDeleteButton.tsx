"use client";

import { useTexts } from "@/components/I18nProvider";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";

export default function ConfirmDeleteButton({
  action,
  confirmText,
  label,
}: {
  action: () => Promise<void>;
  confirmText: string;
  label?: string;
}) {
  const t = useTexts(COMMUNITY_TEXTS);
  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm(confirmText)) action();
      }}
      className="text-xs font-medium text-red-500 hover:underline"
    >
      {label ?? t("delete")}
    </button>
  );
}
