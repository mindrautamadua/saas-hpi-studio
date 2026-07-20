-- BPC: Monitoring & Review KPI per orang.
-- Sudah diterapkan ke project HPI-DEV (ojhjtcbrroxhmuykxeyk) via migration
-- `bpc_person_kpis_and_reviews`. File ini disimpan sebagai catatan skema.

-- 1) RPC per-orang: semua KPI tiap pegawai dalam satu job function (opsional
--    di-scope divisi), pada periode terakhir yang punya skor. Mengikuti pola
--    bpc_engagement_participants tetapi TANPA filter kode KPI (ambil semua).
CREATE OR REPLACE FUNCTION public.bpc_person_kpis(
  p_company_id uuid,
  p_job_function text,
  p_divisions text[] DEFAULT NULL::text[]
)
 RETURNS TABLE(
   nik_sap text, nama text, jabatan text, divisi text,
   kode_kpi text, kpi text, satuan text, perspektif text, polaritas text,
   tahun integer, bulan integer,
   sasaran numeric, realisasi numeric, achievement numeric
 )
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  with parts as (
    select e.nik_sap, e.nama, e.position_name as jabatan
    from employees e
    where e.company_id = p_company_id and e.job_function = p_job_function
  ),
  base as (
    select k.*, p.nama as p_nama, p.jabatan as p_jabatan
    from kpi_scorecard k
    join parts p on p.nik_sap = k.nik_sap
    where (p_divisions is null or k.divisi = any(p_divisions))
  ),
  yr as (select max(tahun) y from base),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.skor is not null)
  select distinct on (b.nik_sap, b.kode_kpi)
    b.nik_sap, b.p_nama, b.p_jabatan, b.divisi,
    b.kode_kpi, b.kpi, b.satuan_kpi, b.perspektif, b.polaritas,
    (select y from yr)::int, (select m from mo)::int,
    b.sasaran, b.realisasi,
    round((case when b.polaritas = 'MIN'
                then case when coalesce(b.realisasi,0)=0 then 100 when coalesce(b.sasaran,0)=0 then 0 else b.sasaran/b.realisasi*100 end
                else case when coalesce(b.sasaran,0)=0 then 100 else b.realisasi/b.sasaran*100 end end)::numeric, 2)
  from base b, yr, mo
  where b.tahun = yr.y and b.bulan = mo.m and b.skor is not null
  order by b.nik_sap, b.kode_kpi, b.p_nama;
$function$;

-- 2) Tabel review KPI per orang. Satu review "aktif" per (company, nik).
CREATE TABLE IF NOT EXISTS public.bpc_kpi_reviews (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    uuid NOT NULL,
  nik_sap       text NOT NULL,
  nama          text,
  jabatan       text,
  divisi        text,
  job_function  text,
  period_year   integer,
  period_month  integer,
  status        text NOT NULL DEFAULT 'watch'
                CHECK (status IN ('on_track','watch','at_risk')),
  note          text,
  ai_insight    jsonb,
  reviewer      text,
  avg_achievement numeric,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, nik_sap)
);

CREATE INDEX IF NOT EXISTS bpc_kpi_reviews_company_jf_idx
  ON public.bpc_kpi_reviews (company_id, job_function);

-- Akses HANYA lewat server (service_role). Anon/authenticated tidak boleh baca/tulis
-- langsung — enforcement tenant dilakukan di route API (requireCompany).
ALTER TABLE public.bpc_kpi_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_kpi_reviews FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_kpi_reviews_service ON public.bpc_kpi_reviews;
CREATE POLICY bpc_kpi_reviews_service ON public.bpc_kpi_reviews
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.bpc_kpi_reviews_touch()
 RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_bpc_kpi_reviews_touch ON public.bpc_kpi_reviews;
CREATE TRIGGER trg_bpc_kpi_reviews_touch
  BEFORE UPDATE ON public.bpc_kpi_reviews
  FOR EACH ROW EXECUTE FUNCTION public.bpc_kpi_reviews_touch();
