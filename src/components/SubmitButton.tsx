"use client";

import { useFormStatus } from "react-dom";

export default function SubmitButton({
  children,
  pendingLabel,
  className,
  "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className?: string;
  "aria-label"?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={className} aria-label={ariaLabel}>
      {pending ? pendingLabel : children}
    </button>
  );
}
