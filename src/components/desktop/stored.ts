"use client";

import { useCallback, useState } from "react";

// Quello che Zefiro tiene solo su questo computer (promemoria, domande di prima, ora del riepilogo). Uscendo dall'account
// il programma cancella tutto.
export function useStored<T>(name: string, userId: string, empty: T): [T, (change: (now: T) => T) => void] {
  const key = `zefiro:desktop:${name}:${userId}`;
  const [value, setValue] = useState<T>(() => {
    try {
      return (JSON.parse(window.localStorage.getItem(key) ?? "null") as T) ?? empty;
    } catch {
      return empty;
    }
  });
  const change = useCallback(
    (next: (now: T) => T) =>
      setValue((now) => {
        const after = next(now);
        try {
          window.localStorage.setItem(key, JSON.stringify(after));
        } catch {}
        return after;
      }),
    [key],
  );
  return [value, change];
}
