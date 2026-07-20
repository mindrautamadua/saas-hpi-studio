-- BPC Multi-tenancy (P0) — model HYBRID.
-- Tenant = perusahaan (companies). User (app_users, dipakai bersama HPI) diikat
-- ke company lewat tabel keanggotaan BPC. `app_users.role='admin'` diperlakukan
-- sebagai SUPER-ADMIN platform (akses semua company) untuk kompatibilitas.
--
-- CATATAN: tidak mengubah app_users / app_login / app_session_user (shared HPI).
-- Diterapkan ke DB LOKAL (127.0.0.1:54322). Lihat memory bpc-supabase-local-stack.

-- Peran per-perusahaan. owner/admin: kelola; consultant: kerja diagnosa; viewer: baca.
CREATE TABLE IF NOT EXISTS public.bpc_user_companies (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL,
  company_id  uuid NOT NULL,
  role        text NOT NULL DEFAULT 'consultant'
              CHECK (role IN ('owner','admin','consultant','viewer')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, company_id)
);

CREATE INDEX IF NOT EXISTS bpc_user_companies_user_idx ON public.bpc_user_companies (user_id);
CREATE INDEX IF NOT EXISTS bpc_user_companies_company_idx ON public.bpc_user_companies (company_id);

-- Kunci akses tabel ini ke server (service_role) saja — bukan anon.
ALTER TABLE public.bpc_user_companies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_user_companies FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_user_companies_service ON public.bpc_user_companies;
CREATE POLICY bpc_user_companies_service ON public.bpc_user_companies
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Seed: user 'viewer' (non-admin) dijadikan anggota company yang ada, peran viewer,
-- agar login viewer tetap punya akses saat tenancy dinyalakan. User 'admin' TIDAK
-- perlu di-seed (super-admin lihat semua). Idempoten.
INSERT INTO public.bpc_user_companies (user_id, company_id, role)
SELECT u.id, c.id, 'viewer'
FROM public.app_users u
CROSS JOIN public.companies c
WHERE u.username = 'viewer'
ON CONFLICT (user_id, company_id) DO NOTHING;
