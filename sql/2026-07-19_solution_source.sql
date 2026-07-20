-- Jejak asal solusi: 'ai' (rekomendasi AI dari faktor BEM) vs 'manual'
-- (ditambahkan konsultan sendiri). Untuk transparansi laporan ke klien &
-- audit. Data lama diasumsikan 'ai' (default).

ALTER TABLE public.bpc_solutions
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'ai';   -- 'ai' | 'manual'

ALTER TABLE public.bpc_solutions
  DROP CONSTRAINT IF EXISTS bpc_solutions_source_chk;
ALTER TABLE public.bpc_solutions
  ADD CONSTRAINT bpc_solutions_source_chk CHECK (source IN ('ai', 'manual'));
