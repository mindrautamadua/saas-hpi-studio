/**
 * Riwayat update implementasi & evaluasi — dicatat ke bpc_implementation_updates
 * setiap kali kolom tracking sebuah solusi (program kerja) berubah. Fire-and-forget:
 * kegagalan mencatat TIDAK menggagalkan operasi utama (di-swallow), sama seperti audit.
 */
import { getServiceClient } from "./supabase";
import type { AuthUser } from "./authServer";

const STATUS_LABEL: Record<string, string> = {
  not_started: "Belum mulai",
  in_progress: "Berjalan",
  done: "Selesai",
  cancelled: "Dibatalkan",
};

interface TrackFields {
  impl_status?: string | null;
  progress?: number | null;
  work_change?: string | null;
  actual_result?: string | null;
  eval_note?: string | null;
}

/** Normalisasi untuk perbandingan lama-vs-baru (null/undefined → ""). */
const norm = (v: unknown) => (v == null ? "" : String(v));

/**
 * Bandingkan nilai lama vs patch, lalu susun ringkasan human-readable perubahan.
 * Mengembalikan { note, changed } — `changed` false bila tak ada perubahan nyata.
 */
export function diffImplementation(before: TrackFields | null, patch: Record<string, unknown>) {
  const parts: string[] = [];

  if ("impl_status" in patch && norm(patch.impl_status) !== norm(before?.impl_status)) {
    const to = STATUS_LABEL[String(patch.impl_status)] ?? String(patch.impl_status);
    parts.push(`Status → ${to}`);
  }
  if ("progress" in patch && norm(patch.progress) !== norm(before?.progress)) {
    parts.push(`Progress ${norm(before?.progress) || 0}% → ${norm(patch.progress) || 0}%`);
  }
  if ("work_change" in patch && norm(patch.work_change) !== norm(before?.work_change)) {
    parts.push(norm(patch.work_change) ? "Perubahan cara kerja diperbarui" : "Perubahan cara kerja dikosongkan");
  }
  if ("actual_result" in patch && norm(patch.actual_result) !== norm(before?.actual_result)) {
    parts.push(norm(patch.actual_result) ? "Realisasi diperbarui" : "Realisasi dikosongkan");
  }
  if ("eval_note" in patch && norm(patch.eval_note) !== norm(before?.eval_note)) {
    parts.push(norm(patch.eval_note) ? "Catatan evaluasi diperbarui" : "Catatan evaluasi dikosongkan");
  }

  return { changed: parts.length > 0, note: parts.join(" · ") };
}

/**
 * Rekam satu entri riwayat bila ada perubahan tracking. Menyimpan snapshot nilai
 * TERBARU (setelah patch) + ringkasan perubahan + aktor.
 */
export async function recordImplementationUpdate(input: {
  solutionId: string;
  engagementId: string;
  actor?: AuthUser | null;
  before: TrackFields | null;
  patch: Record<string, unknown>;
}): Promise<void> {
  try {
    const { changed, note } = diffImplementation(input.before, input.patch);
    if (!changed) return;

    const merged: TrackFields = { ...(input.before ?? {}) };
    for (const k of ["impl_status", "progress", "work_change", "actual_result", "eval_note"] as const) {
      if (k in input.patch) (merged as Record<string, unknown>)[k] = input.patch[k];
    }

    const sb = getServiceClient();
    await sb.from("bpc_implementation_updates").insert({
      solution_id: input.solutionId,
      engagement_id: input.engagementId,
      actor_user_id: input.actor?.id ?? null,
      actor_name: input.actor?.nama ?? input.actor?.username ?? null,
      impl_status: merged.impl_status ?? null,
      progress: merged.progress ?? null,
      work_change: merged.work_change ?? null,
      actual_result: merged.actual_result ?? null,
      eval_note: merged.eval_note ?? null,
      note,
    });
  } catch {
    // sengaja diabaikan — pencatatan riwayat tak boleh menggagalkan operasi utama
  }
}
