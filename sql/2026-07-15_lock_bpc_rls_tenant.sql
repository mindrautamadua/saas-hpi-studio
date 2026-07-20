-- BPC Multi-tenancy (P0) — kunci akses tabel data agar HANYA lewat server.
-- Sebelumnya policy `*_all` = USING(true) untuk anon/authenticated → tidak ada
-- isolasi tenant (siapa pun dgn anon key bisa baca/tulis semua perusahaan).
-- Sekarang: cabut akses anon/authenticated, akses hanya via service_role
-- (route API ber-guard requireCompany/requireEngagement yang men-scope company_id).
--
-- Prasyarat: seluruh data.ts sudah dimigrasi ke route server (tidak ada lagi
-- anon browser client). Flow publik isian memakai service client.

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['bpc_engagements','bpc_solutions','bpc_rca_assessments','bpc_participants']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_all', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_service', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)', t || '_service', t);
  END LOOP;
END $$;
