-- Estimasi biaya & manfaat numerik (Rupiah) untuk tiap solusi terpilih.
-- Melengkapi `how_much` (kualitatif) agar HPI Studio bisa menghitung ROI di
-- halaman Cost-Impact Analysis. cost_idr = total biaya; benefit_idr = manfaat
-- per TAHUN (business value tahunan).

ALTER TABLE public.bpc_solutions
  ADD COLUMN IF NOT EXISTS cost_idr    numeric,
  ADD COLUMN IF NOT EXISTS benefit_idr numeric;

ALTER TABLE public.bpc_solutions
  DROP CONSTRAINT IF EXISTS bpc_solutions_cost_nonneg;
ALTER TABLE public.bpc_solutions
  ADD CONSTRAINT bpc_solutions_cost_nonneg
  CHECK ((cost_idr IS NULL OR cost_idr >= 0) AND (benefit_idr IS NULL OR benefit_idr >= 0));
