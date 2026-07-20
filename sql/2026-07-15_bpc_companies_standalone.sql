-- BPC P1 — registry COMPANY milik BPC sendiri (standalone).
-- Melepaskan ketergantungan pada tabel `companies` (master ter-sync HPI/IHCMIS).
-- BPC mengelola company-nya sendiri (CRUD oleh super-admin). Tenant identity
-- di seluruh BPC = bpc_companies.id.
--
-- Kompatibilitas: seed dari company yang SUDAH direferensikan BPC (membership/
-- engagement) dengan MEMPERTAHANKAN id — sehingga data existing tetap resolve,
-- dan fitur KPI (RPC yang mem-filter employees.company_id) tetap jalan untuk
-- company itu. Company baru = uuid baru milik BPC.

CREATE TABLE IF NOT EXISTS public.bpc_companies (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama          text NOT NULL,
  kode          text,
  singkatan     text,
  status_aktif  boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bpc_companies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_companies FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_companies_service ON public.bpc_companies;
CREATE POLICY bpc_companies_service ON public.bpc_companies
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.bpc_companies_touch()
 RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS trg_bpc_companies_touch ON public.bpc_companies;
CREATE TRIGGER trg_bpc_companies_touch
  BEFORE UPDATE ON public.bpc_companies
  FOR EACH ROW EXECUTE FUNCTION public.bpc_companies_touch();

-- Seed: company yang sudah dipakai BPC (pertahankan id agar FK-by-value cocok).
INSERT INTO public.bpc_companies (id, nama, kode, singkatan)
SELECT c.id, c.nama_perusahaan, c.kode_perusahaan, c.singkatan_perusahaan
FROM public.companies c
WHERE c.id IN (
  SELECT company_id FROM public.bpc_user_companies
  UNION
  SELECT company_id FROM public.bpc_engagements WHERE company_id IS NOT NULL
)
ON CONFLICT (id) DO NOTHING;
