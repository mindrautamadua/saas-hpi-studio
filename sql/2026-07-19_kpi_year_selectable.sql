-- Tahun data KPI dapat DIPILIH saat membuat engagement RCA.
-- Sebelumnya RPC selalu memakai tahun TERBARU (max(tahun)) secara diam-diam,
-- sehingga konsultan tak tahu/tak bisa menentukan data tahun berapa yang dianalisa.
--
-- Perubahan: tambah param p_tahun (nullable). NULL = tahun terbaru (perilaku lama,
-- backward-compatible); diisi = kunci ke tahun tsb. Bulan tetap otomatis (bulan
-- terakhir yang punya realisasi pada tahun terpilih).
--
-- Diterapkan ke DB LOKAL (127.0.0.1:54322).

-- Menambah parameter mengubah signature fungsi → DROP dulu agar tidak menyisakan
-- overload lama (uuid,text,text[]) yang bikin pemanggilan 3-arg jadi ambigu.
DROP FUNCTION IF EXISTS public.bpc_own_job_function_kpis(uuid, text, text[]);
DROP FUNCTION IF EXISTS public.bpc_own_engagement_participants(uuid, text, text[], text[]);

-- 1) KPI job function — kini dapat di-scope ke tahun tertentu (p_tahun).
CREATE OR REPLACE FUNCTION public.bpc_own_job_function_kpis(
  p_company_id uuid, p_job_function text, p_divisions text[] DEFAULT NULL, p_tahun int DEFAULT NULL
)
 RETURNS TABLE(kode_kpi text, kpi text, satuan text, perspektif text, polaritas text, frekuensi text, tahun integer, bulan integer,
               avg_sasaran numeric, avg_realisasi numeric, achievement numeric, n_pengemban integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  with base as (
    select e.id emp_id, e.divisi, k.*
    from bpc_kpi_entries k join bpc_employees e on e.id = k.employee_id
    where e.company_id = p_company_id and e.job_function = p_job_function
      and (p_divisions is null or e.divisi = any(p_divisions))
  ),
  yr as (select coalesce(p_tahun, max(tahun)) y from base),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.realisasi is not null),
  rows as (
    select b.kode_kpi, b.kpi, b.satuan, b.perspektif, b.polaritas, b.emp_id, b.sasaran, b.realisasi,
           public.bpc_own_ach(b.polaritas, b.sasaran, b.realisasi) ach
    from base b, yr, mo where b.tahun = yr.y and b.bulan = mo.m and b.realisasi is not null
  )
  select r.kode_kpi, min(r.kpi), min(r.satuan), min(r.perspektif), min(r.polaritas), null::text,
         (select y from yr)::int, (select m from mo)::int,
         round(avg(r.sasaran)::numeric,2), round(avg(r.realisasi)::numeric,2), round(avg(r.ach)::numeric,2), count(distinct r.emp_id)::int
  from rows r group by r.kode_kpi order by round(avg(r.ach)::numeric,2) asc;
$$;

-- 2) Peserta engagement — ikut tahun engagement (p_tahun) agar isian karyawan konsisten
--    dengan tahun yang dianalisa, bukan selalu tahun terbaru.
CREATE OR REPLACE FUNCTION public.bpc_own_engagement_participants(
  p_company_id uuid, p_job_function text, p_divisions text[], p_kpi_codes text[], p_tahun int DEFAULT NULL
)
 RETURNS TABLE(nik_sap text, nama text, jabatan text, divisi text, kode_kpi text, kpi text, satuan text, sasaran numeric, realisasi numeric, achievement numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  with base as (
    select e.id emp_id, e.nik, e.nama, e.jabatan, e.divisi, k.*
    from bpc_kpi_entries k join bpc_employees e on e.id = k.employee_id
    where e.company_id = p_company_id and e.job_function = p_job_function
      and (p_divisions is null or e.divisi = any(p_divisions))
  ),
  yr as (select coalesce(p_tahun, max(tahun)) y from base),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.realisasi is not null)
  select distinct on (b.nik, b.kode_kpi)
    b.nik, b.nama, b.jabatan, b.divisi, b.kode_kpi, b.kpi, b.satuan, b.sasaran, b.realisasi,
    public.bpc_own_ach(b.polaritas, b.sasaran, b.realisasi)
  from base b, yr, mo
  where b.tahun = yr.y and b.bulan = mo.m and b.realisasi is not null and b.kode_kpi = any(p_kpi_codes)
  order by b.nik, b.kode_kpi;
$$;

-- 3) Daftar tahun data KPI tersedia untuk sebuah company (untuk dropdown pemilih tahun).
CREATE OR REPLACE FUNCTION public.bpc_own_kpi_years(p_company_id uuid)
 RETURNS TABLE(tahun integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  select distinct k.tahun
  from bpc_kpi_entries k join bpc_employees e on e.id = k.employee_id
  where e.company_id = p_company_id
  order by k.tahun desc;
$$;

-- 4) Kunci hak EXECUTE (konsisten dgn 2026-07-15_lock_bpc_rpc_execute.sql): cabut dari
--    PUBLIC/anon/authenticated, beri ke service_role. Menangkap SEMUA overload nama berikut.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN (
      'bpc_own_job_function_kpis', 'bpc_own_engagement_participants', 'bpc_own_kpi_years'
    )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;
