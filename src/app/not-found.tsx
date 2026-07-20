import Link from "next/link";
import { Compass, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20">
          <Compass className="h-6 w-6 text-blue-400" />
        </div>
        <p className="nums text-5xl font-bold tracking-tight text-[var(--foreground)]">404</p>
        <h1 className="mt-3 text-lg font-semibold text-[var(--foreground)]">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa kembali tautannya,
          atau kembali ke dashboard untuk melanjutkan.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-blue-600 active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Dashboard
        </Link>
      </div>
    </main>
  );
}
