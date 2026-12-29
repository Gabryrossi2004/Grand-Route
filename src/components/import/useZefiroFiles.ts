"use client";

import { useEffect, useRef } from "react";
import { takeFiles } from "@/lib/zefiroFile";

/** Arrivando da Zefiro sul computer (?da=zefiro) il file è già scelto: lo si apre subito. */
export function useZefiroFiles(onFiles: (files: File[]) => void) {
  const use = useRef(onFiles);
  useEffect(() => {
    use.current = onFiles;
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("da") !== "zefiro") return;
    // ricaricando la pagina il file non c'è più: si torna alla scelta normale
    url.searchParams.delete("da");
    window.history.replaceState(window.history.state, "", url);
    takeFiles().then((files) => files.length && use.current(files), () => {});
  }, []);
}
