"use client";

// Condividere un link, salvare o aprire un file: nel browser si usano le funzioni del browser, dentro le app
// (Android/iPhone, cartella mobile/) quelle del telefono. Nella WebView di Android infatti navigator.share non c'è
// e i file creati dalla pagina (Excel, foto, PDF salvati) non si possono «scaricare».
import { Share } from "@capacitor/share";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { isNativeApp } from "@/lib/nativeApp";

type AndroidTools = { print?: (title: string) => void; openFile?: (path: string, mime: string) => boolean };
const androidTools = (): AndroidTools | null =>
  typeof window === "undefined" ? null : ((window as unknown as { GrandRouteAndroid?: AndroidTools }).GrandRouteAndroid ?? null);

const isAbort = (err: unknown) => {
  const e = err as { name?: string; message?: string } | null;
  return e?.name === "AbortError" || /cancel/i.test(e?.message ?? "");
};

export type ShareResult = "shared" | "cancelled" | "unsupported";

// C'è un modo per condividere un link con le app del telefono (WhatsApp, Telegram…)?
export function canShareLinks(): boolean {
  if (typeof window === "undefined") return false;
  return isNativeApp() || typeof navigator.share === "function";
}

export async function shareLink(d: { title?: string; text?: string; url: string }): Promise<ShareResult> {
  try {
    if (isNativeApp()) {
      await Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: "Condividi" });
      return "shared";
    }
    if (typeof navigator.share === "function") {
      await navigator.share(d);
      return "shared";
    }
  } catch (err) {
    if (isAbort(err)) return "cancelled";
  }
  return "unsupported";
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ""));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const safeName = (name: string) => name.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 120) || "file";

// Nelle app il file va prima scritto nella memoria dell'app, poi si passa al telefono
async function writeNative(blob: Blob, name: string): Promise<string> {
  const { uri } = await Filesystem.writeFile({
    path: `condivisi/${Date.now()}-${safeName(name)}`,
    data: await toBase64(blob),
    directory: Directory.Cache,
    recursive: true,
  });
  return uri;
}

// Il file creato dalla pagina: nel browser si scarica; nelle app si apre il menu del telefono per salvarlo o mandarlo
export async function saveFile(blob: Blob, name: string): Promise<ShareResult> {
  if (isNativeApp()) {
    try {
      const uri = await writeNative(blob, name);
      await Share.share({ title: name, files: [uri], dialogTitle: "Salva o invia" });
      return "shared";
    } catch (err) {
      return isAbort(err) ? "cancelled" : "unsupported";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "shared";
}

// Condividere un file (una foto per Instagram…): nelle app con il menu del telefono, nel browser se lo permette
export async function shareFile(file: File, d: { title?: string; text?: string }): Promise<ShareResult> {
  try {
    if (isNativeApp()) {
      const uri = await writeNative(file, file.name);
      await Share.share({ title: d.title, text: d.text, files: [uri], dialogTitle: "Condividi" });
      return "shared";
    }
    if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], ...d });
      return "shared";
    }
  } catch (err) {
    if (isAbort(err)) return "cancelled";
  }
  return "unsupported";
}

// Aprire un file (un biglietto salvato senza rete): nelle app con l'app giusta del telefono (lettore PDF, Foto…)
export async function openFile(blob: Blob, name: string): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const uri = await writeNative(blob, name);
      const tools = androidTools();
      if (tools?.openFile?.(uri, blob.type || "application/octet-stream")) return true;
      await Share.share({ title: name, files: [uri] });
      return true;
    } catch (err) {
      return isAbort(err);
    }
  }
  window.open(URL.createObjectURL(blob), "_blank");
  return true;
}

// window.print() dentro l'app Android non fa nulla: lo si collega alla stampa di Android (che offre anche «Salva come PDF»)
export function connectNativePrint() {
  const tools = androidTools();
  if (!tools?.print) return;
  window.print = () => tools.print?.(document.title);
}
