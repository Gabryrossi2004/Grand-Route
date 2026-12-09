"use client";

import { useEffect, useState } from "react";
import { BellRing, Download, Share, Smartphone } from "lucide-react";
import PushNotificationToggle from "@/components/PushNotificationToggle";
import { isNativeApp } from "@/lib/nativeApp";
import { useTexts } from "@/components/I18nProvider";
import { INSTALL_TEXTS } from "@/components/network/collab.texts";
import Bold from "@/lib/i18n/Bold";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// «Metti Grand Route sul telefono»: installazione come app (icona nella schermata Home, schermo intero) e notifiche
// (avvisi dall'agenzia, richieste, documenti in scadenza). Su iPhone le notifiche funzionano solo dopo l'installazione.
export default function InstallApp() {
  const t = useTexts(INSTALL_TEXTS);
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [done, setDone] = useState(false);
  const [native, setNative] = useState(false);

  useEffect(() => {
    // dentro l'app di Google Play / App Store non c'è niente da installare: restano solo le notifiche
    if (isNativeApp()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- si sa solo nel browser, dopo il primo disegno
      setNative(true);
      return;
    }
    const nav = navigator as Navigator & { standalone?: boolean };
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || !!nav.standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDone(true);
      setEvt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // il service worker serve anche per le notifiche; non salva mai le pagine dell'area professionisti
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!evt) return;
    await evt.prompt();
    const choice = await evt.userChoice;
    if (choice.outcome === "accepted") setDone(true);
    setEvt(null);
  }

  if (native)
    return (
      <section className="rounded-2xl border border-gr-line bg-white p-4 print:hidden">
        <p className="mb-1.5 flex items-center gap-2 text-base font-semibold text-gr-primary"><BellRing size={18} aria-hidden /> {t("notifications")}</p>
        <PushNotificationToggle />
        <p className="mt-1.5 text-xs text-slate-500">{t("notifNote")}</p>
      </section>
    );

  return (
    <section className="rounded-2xl border border-gr-line bg-white p-4 print:hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 text-left">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gr-cream text-gr-primary"><Smartphone size={20} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-gr-primary">{t("title")}</span>
          <span className="block text-sm text-slate-600">{t("intro")}</span>
        </span>
        <span className="text-sm font-semibold text-gr-muted">{open ? t("close") : t("open")}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-4 text-sm text-slate-700">
          <div>
            <p className="mb-1.5 font-semibold text-gr-primary">{t("step1")}</p>
            {installed ? (
              <p className="text-emerald-700">{done ? t("done") : ""}{t("alreadyApp")}</p>
            ) : evt ? (
              <button type="button" onClick={install} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gr-primary px-4 font-semibold text-white active:scale-[0.97]">
                <Download size={16} aria-hidden /> {t("install")}
              </button>
            ) : ios ? (
              <ol className="list-decimal space-y-1 pl-5 text-slate-600">
                <li><Bold text={t("ios1")} /></li>
                <li><Bold text={t("ios2pre")} /> <Share size={14} className="inline align-text-bottom" aria-hidden />{t("ios2post")}</li>
                <li><Bold text={t("ios3")} /></li>
                <li>{t("ios4")}</li>
              </ol>
            ) : (
              <ol className="list-decimal space-y-1 pl-5 text-slate-600">
                <li><Bold text={t("and1")} /></li>
                <li><Bold text={t("and2")} /></li>
                <li>{t("and3")}</li>
              </ol>
            )}
          </div>
          <div>
            <p className="mb-1.5 font-semibold text-gr-primary">{t("step2")}</p>
            {ios && !installed ? (
              <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-900"><BellRing size={16} className="mt-0.5 shrink-0" aria-hidden /> {t("iosAfter")}</p>
            ) : (
              <PushNotificationToggle />
            )}
            <p className="mt-1.5 text-xs text-slate-500">{t("notifNote")}</p>
          </div>
        </div>
      )}
    </section>
  );
}
