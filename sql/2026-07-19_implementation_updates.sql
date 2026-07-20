-- Riwayat update implementasi & evaluasi per solusi (program kerja).
-- Setiap kali user menyimpan perubahan tracking (status/progress/realisasi/
-- catatan evaluasi) dari halaman Implementation, satu baris snapshot dicatat di
-- sini — sehingga tersedia timeline "siapa mengubah apa, kapan". Server-only.
CREATE TABLE IF NOT EXISTS public.bpc_implementation_updates (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solution_id   uuid NOT NULL REFERENCES public.bpc_solutions(id)   ON DELETE CASCADE,
  engagement_id uuid NOT NULL REFERENCES public.bpc_engagements(id) ON DELETE CASCADE,
  actor_user_id uuid,
  actor_name    text,
  impl_status   text,           -- snapshot status setelah perubahan
  progress      integer,        -- snapshot progress (0–100) setelah perubahan
  actual_result text,           -- snapshot realisasi setelah perubahan
  eval_note     text,           -- snapshot catatan evaluasi setelah perubahan
  note          text,           -- ringkasan human-readable perubahan
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bpc_impl_updates_solution_idx   ON public.bpc_implementation_updates (solution_id, created_at DESC);
CREATE INDEX IF NOT EXISTS bpc_impl_updates_engagement_idx ON public.bpc_implementation_updates (engagement_id, created_at DESC);

ALTER TABLE public.bpc_implementation_updates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_implementation_updates FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_impl_updates_service ON public.bpc_implementation_updates;
CREATE POLICY bpc_impl_updates_service ON public.bpc_implementation_updates
  FOR ALL TO service_role USING (true) WITH CHECK (true);
