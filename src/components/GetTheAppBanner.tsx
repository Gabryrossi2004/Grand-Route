"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { isNativeApp } from "@/lib/nativeApp";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const HIDE_KEY = "gr-app-banner-hidden";

// Invito a scaricare l'app Grand Route per chi apre un viaggio condiviso (amici, compagni di viaggio).
// Con i link degli store (variabili PLAY_STORE_URL_VIAGGI e APP_STORE_URL_VIAGGI su Vercel) porta allo store giusto;
// finché non ci sono, installa l'app dal sito (icona nella schermata Home). Dentro l'app o già installata non compare.
export default function GetTheAppBanner({ playUrl, appStoreUrl }: { playUrl: string | null; appStoreUrl: string | null }) {
  const [show, setShow] = useState(false);
  const [platform, setPlatform] = useState<"android" | "ios" | "other">("other");
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (isNativeApp()) return;
    const nav = navigator as Navigator & { standalone?: boolean };
    if (window.matchMedia("(display-mode: standalone)").matches || nav.standalone) return;
    try {
      if (localStorage.getItem(HIDE_KEY) === "1") return;
    } catch {
      /* senza memoria locale si mostra sempre */
    }
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- si sa solo nel browser, dopo il primo disegno
    setPlatform(ios ? "ios" : /android/i.test(ua) ? "android" : "other");
    setShow(true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => setShow(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!show) return null;

  function hide() {
    setShow(false);
    try {
      localStorage.setItem(HIDE_KEY, "1");
    } catch {
      /* ok */
    }
  }

  async function install() {
    if (evt) {
      await evt.prompt();
      const choice = await evt.userChoice;
      setEvt(null);
      if (choice.outcome === "accepted") setShow(false);
      return;
    }
    setHelp((h) => !h);
  }

  const storeUrl = platform === "android" ? playUrl : platform === "ios" ? appStoreUrl : null;
  const button = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-gr-accent px-4 text-sm font-semibold text-gr-primary-dark active:scale-[0.97]";

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 print:hidden" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}>
      <div className="mx-auto max-w-lg rounded-2xl bg-gr-primary p-3.5 text-white shadow-2xl shadow-gr-primary-dark/40">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/client-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Scarica l&apos;app Grand Route</p>
            <p className="mt-0.5 text-xs text-white/80">Gratis: organizzi i tuoi viaggi, tieni il diario con le foto e il mappamondo dei posti dove sei stato.</p>
          </div>
          <button type="button" onClick={hide} aria-label="Non ora" className="-m-1 shrink-0 rounded-full p-1.5 text-white/60 hover:text-white">
            <X size={16} />
          </button>
        </div>
        <div className="mt-3 flex justify-end">
          {storeUrl ? (
            <a href={storeUrl} target="_blank" rel="noopener noreferrer" className={button}>
              <Download size={15} aria-hidden /> Scarica l&apos;app
            </a>
          ) : (
            <button type="button" onClick={install} aria-expanded={help} className={button}>
              <Download size={15} aria-hidden /> Scarica l&apos;app
            </button>
          )}
        </div>
        {help && (
          <ol className="mt-3 list-decimal space-y-1 rounded-xl bg-white/10 py-2.5 pl-8 pr-3 text-xs text-white/90">
            {platform === "ios" ? (
              <>
                <li>Apri questa pagina con <strong>Safari</strong>.</li>
                <li>Tocca <strong>Condividi</strong> <Share size={12} className="inline align-text-bottom" aria-hidden /> in basso.</li>
                <li>Scegli <strong>Aggiungi alla schermata Home</strong>: l&apos;icona di Grand Route compare tra le tue app.</li>
              </>
            ) : (
              <>
                <li>Apri il <strong>menu del browser</strong> (i tre puntini in alto).</li>
                <li>Scegli <strong>Installa app</strong> o <strong>Aggiungi a schermata Home</strong>.</li>
                <li>Conferma: l&apos;icona di Grand Route compare tra le tue app.</li>
              </>
            )}
          </ol>
        )}
      </div>
    </div>
  );
}
