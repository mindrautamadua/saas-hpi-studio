"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Mendaftarkan service worker (PWA) dan menampilkan tombol "Pasang Aplikasi"
 * ringkas saat browser mengizinkan (event beforeinstallprompt). Dipasang di root
 * layout agar berlaku di seluruh halaman, termasuk /login.
 */
export function PwaRegister() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    // Di DEV, service worker + HMR Turbopack menimbulkan stale chunk
    // ("module factory is not available"): SW menyajikan bundel lama.
    // Jadi JANGAN daftarkan di dev — malah bersihkan SW & cache yang terlanjur ter-install.
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
      if (typeof caches !== "undefined") caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
      return;
    }

    const register = () => { navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {}); };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    setDeferred(null);
  }

  if (!deferred || dismissed) return null;

  return (
    <div className="fixed bottom-5 left-5 z-[60] flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-elevated dark:border-white/10 dark:bg-[#0d1426]">
      <div className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192x192.png" alt="HPI Studio" className="w-full h-full object-cover" />
      </div>
      <div className="min-w-0 pr-1">
        <p className="text-[12px] font-semibold leading-tight text-slate-900 dark:text-white">Pasang HPI Studio</p>
        <p className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">Akses cepat seperti aplikasi.</p>
      </div>
      <button
        onClick={install}
        className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-blue-500 shrink-0"
      >
        <Download className="w-3.5 h-3.5" /> Pasang
      </button>
      <button
        onClick={() => setDismissed(true)}
        aria-label="Tutup"
        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
