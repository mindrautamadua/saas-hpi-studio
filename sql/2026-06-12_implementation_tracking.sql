-- Fase 6 (Implementation & Evaluation) — kolom tracking pelaksanaan pada
-- solusi terpilih. Solusi (dengan 5W1H) = item program kerja; kolom ini
-- merekam status eksekusi, progres, realisasi, dan catatan evaluasi.

ALTER TABLE public.bpc_solutions
  ADD COLUMN IF NOT EXISTS impl_status   text    NOT NULL DEFAULT 'not_started',  -- not_started | in_progress | done | cancelled
  ADD COLUMN IF NOT EXISTS progress      integer NOT NULL DEFAULT 0,              -- 0–100 (%)
  ADD COLUMN IF NOT EXISTS actual_result text,                                    -- realisasi vs success_indicator
  ADD COLUMN IF NOT EXISTS eval_note     text;                                    -- catatan evaluasi formatif/sumatif

-- Jaga progress dalam rentang 0–100.
ALTER TABLE public.bpc_solutions
  DROP CONSTRAINT IF EXISTS bpc_solutions_progress_range;
ALTER TABLE public.bpc_solutions
  ADD CONSTRAINT bpc_solutions_progress_range CHECK (progress BETWEEN 0 AND 100);
