-- BPC SECURITY FIX (audit C1 + M2) — cabut hak EXECUTE anon/authenticated/PUBLIC
-- pada RPC SECURITY DEFINER milik BPC yang menerima p_company_id TANPA cek
-- keanggotaan. Tanpa ini, klien anon cukup menyebut company_id untuk membaca
-- roster pegawai + skor KPI perusahaan mana pun (bypass RLS lewat SECURITY DEFINER).
--
-- CATATAN: hak EXECUTE default diberikan ke PUBLIC, jadi revoke HARUS dari PUBLIC
-- (bukan sekadar anon). Server memanggil RPC ini lewat service_role (getServiceClient),
-- jadi GRANT balik ke service_role menjaga route tetap berfungsi.
-- Semua pemanggil terverifikasi memakai service client + guard requireCompany/requireEngagement.
--
-- Diterapkan ke DB LOKAL (127.0.0.1:54322).

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN (
      'bpc_admin_create_user',
      'bpc_engagement_participants',      'bpc_own_engagement_participants',
      'bpc_job_functions',                'bpc_own_job_functions',
      'bpc_job_function_divisions',       'bpc_own_divisions',
      'bpc_job_function_kpis',            'bpc_own_job_function_kpis',
      'bpc_person_kpis',                  'bpc_own_person_kpis'
    )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;
