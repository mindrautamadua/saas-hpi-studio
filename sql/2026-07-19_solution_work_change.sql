-- Fase 6 — free text "Perubahan cara kerja" per solusi (program kerja).
-- Melengkapi actual_result/eval_note: mencatat perubahan cara kerja nyata yang
-- diterapkan tim untuk menjalankan solusi (senapas dengan "cara kerja per KPI"
-- di isian karyawan). Snapshot-nya juga direkam di riwayat update.

ALTER TABLE public.bpc_solutions
  ADD COLUMN IF NOT EXISTS work_change text;   -- perubahan cara kerja yang diterapkan

ALTER TABLE public.bpc_implementation_updates
  ADD COLUMN IF NOT EXISTS work_change text;   -- snapshot perubahan cara kerja setelah perubahan
