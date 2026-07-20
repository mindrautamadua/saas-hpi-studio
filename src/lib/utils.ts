import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format skor/capaian KPI dengan 2 digit di belakang koma (mis. 87.28). */
export function fmtScore(v: unknown): string {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}

/** Tone warna gap KANONIK (dipakai lintas halaman agar konsisten): ≥25 berat, ≥10 sedang, ≥3 ringan. */
export function gapTextColor(gap: number): string {
  return gap >= 25 ? "text-red-400" : gap >= 10 ? "text-amber-400" : gap >= 3 ? "text-yellow-400" : "text-emerald-400";
}
export function gapBarColor(gap: number): string {
  return gap >= 25 ? "bg-red-500" : gap >= 10 ? "bg-amber-500" : gap >= 3 ? "bg-yellow-500" : "bg-emerald-500";
}

/**
 * Apakah KPI dengan frekuensi ini "diukur" pada bulan tsb.
 * BULANAN/tidak diketahui = tiap bulan; TRIWULAN = kelipatan 3 (B3/6/9/12);
 * TAHUNAN = akhir tahun (B12). Skor bulanan hanya dihitung dari KPI yang diukur.
 */
export function isMeasuredMonth(frekuensi: string | null, bulan: number): boolean {
  const f = (frekuensi ?? "").trim().toUpperCase();
  if (f.startsWith("TRIWULAN")) return bulan % 3 === 0;
  if (f.startsWith("SEMESTER")) return bulan % 6 === 0;
  if (f.startsWith("TAHUN")) return bulan === 12;
  return true;
}
