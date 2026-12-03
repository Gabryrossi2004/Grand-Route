"use client";

import { useEffect, useState } from "react";
import { BellRing, BellOff } from "lucide-react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/lib/actions/push";
import { useI18n } from "@/components/I18nProvider";
import { isNativeApp } from "@/lib/nativeApp";
import { nativeAppFromUserAgent } from "@/lib/nativePush";
import { disableNativePush, enableNativePush, nativePushAvailable, nativePushStatus } from "@/lib/nativePushClient";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

type Status = "checking" | "unsupported" | "denied" | "off" | "on";

export default function PushNotificationToggle() {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>("checking");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testMsg, setTestMsg] = useState<string | null>(null);

  const native = typeof window !== "undefined" && isNativeApp();

  useEffect(() => {
    async function checkStatus() {
      // dentro l'app per Android/iPhone: notifiche native (Firebase), non quelle del browser
      if (isNativeApp()) {
        if (!(await nativePushAvailable())) {
          setStatus("unsupported");
          return;
        }
        setStatus(await nativePushStatus().catch(() => "off" as const));
        return;
      }
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
        setStatus("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setStatus("denied");
        return;
      }
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const existing = await registration?.pushManager.getSubscription();
      setStatus(existing ? "on" : "off");
    }
    checkStatus();
  }, []);

  async function enable() {
    setPending(true);
    setError(null);
    if (native) {
      const r = await enableNativePush().catch(() => ({ ok: false, error: "x" }));
      setPending(false);
      if (r.ok) setStatus("on");
      else if (r.error === "denied") setStatus("denied");
      else setError(t("push.enableError"));
      return;
    }
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      });
      const { error: saveError } = await savePushSubscription(subscription.toJSON() as never);
      if (saveError) {
        setError(saveError);
        return;
      }
      setStatus("on");
    } catch {
      setError(t("push.enableError"));
    } finally {
      setPending(false);
    }
  }

  async function disable() {
    setPending(true);
    setError(null);
    if (native) {
      await disableNativePush().catch(() => {});
      setStatus("off");
      setPending(false);
      return;
    }
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setStatus("off");
    } finally {
      setPending(false);
    }
  }

  if (status === "checking") return null;

  if (status === "unsupported") {
    return <p className="text-xs text-slate-500">{t(native ? "push.appSoon" : "push.unsupported")}</p>;
  }

  if (status === "denied") {
    return (
      <p className="text-xs text-slate-500">
        {t("push.denied")}
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={status === "on" ? disable : enable}
        disabled={pending}
        className="flex items-center gap-2 rounded-lg border border-[#e6d7bb] bg-white px-3 py-2 text-sm font-medium text-[#233c5e] transition hover:bg-[#faf3e6] disabled:opacity-60"
      >
        {status === "on" ? <BellOff size={16} /> : <BellRing size={16} />}
        {pending ? t("common.wait") : status === "on" ? t("push.disable") : t("push.enable")}
      </button>
      {status === "on" && (
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setTestMsg(null);
            setPending(true);
            const r = await sendTestPush().catch(() => ({ ok: false, sent: 0, error: "Non è stato possibile inviarla." }));
            setPending(false);
            setTestMsg(r.ok ? "Notifica inviata: dovrebbe arrivare tra pochi secondi." : (r.error ?? "Errore"));
          }}
          className="mt-2 block text-xs font-medium text-[#233c5e] underline disabled:opacity-60"
        >
          Invia una notifica di prova
        </button>
      )}
      {status === "on" && native && (
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setTestMsg(null);
            setPending(true);
            const app = nativeAppFromUserAgent(navigator.userAgent);
            const r = await sendTestPush(app === "viaggi" ? "client" : "pro").catch(() => ({ ok: false, sent: 0, error: "Non è stato possibile inviarla." }));
            setPending(false);
            setTestMsg(r.ok ? "Notifica inviata solo a quest'app: dovrebbe arrivare tra pochi secondi." : (r.error ?? "Errore"));
          }}
          className="mt-1 block text-xs font-medium text-[#233c5e] underline disabled:opacity-60"
        >
          Prova una notifica solo per quest&apos;app
        </button>
      )}
      {testMsg && <p className="mt-1 text-xs text-slate-600">{testMsg}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
