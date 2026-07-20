-- BPC P1 — sumber data PEGAWAI & KPI milik BPC sendiri (standalone dari HPI).
-- Company baru bisa punya data KPI-per-orang sendiri. Tenant = bpc_companies.id.
--   bpc_employees   : roster pegawai per company (nik, nama, jabatan, divisi, job_function)
--   bpc_kpi_entries : capaian KPI per pegawai per periode (sasaran/realisasi + polaritas)

CREATE TABLE IF NOT EXISTS public.bpc_employees (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    uuid NOT NULL,
  nik           text NOT NULL,
  nama          text NOT NULL,
  jabatan       text,
  divisi        text,
  job_function  text,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, nik)
);
CREATE INDEX IF NOT EXISTS bpc_employees_company_idx ON public.bpc_employees (company_id, job_function);

CREATE TABLE IF NOT EXISTS public.bpc_kpi_entries (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    uuid NOT NULL,
  employee_id   uuid NOT NULL REFERENCES public.bpc_employees(id) ON DELETE CASCADE,
  kode_kpi      text NOT NULL,
  kpi           text NOT NULL,
  satuan        text,
  perspektif    text,
  polaritas     text DEFAULT 'MAX',      -- MAX: makin tinggi makin baik; MIN: makin rendah makin baik
  tahun         integer NOT NULL,
  bulan         integer NOT NULL,
  sasaran       numeric,
  realisasi     numeric,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, kode_kpi, tahun, bulan)
);
CREATE INDEX IF NOT EXISTS bpc_kpi_entries_emp_idx ON public.bpc_kpi_entries (employee_id);
CREATE INDEX IF NOT EXISTS bpc_kpi_entries_company_idx ON public.bpc_kpi_entries (company_id);

-- RLS: server-only.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['bpc_employees','bpc_kpi_entries'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_service', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)', t || '_service', t);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.bpc_touch_updated_at()
 RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS trg_bpc_employees_touch ON public.bpc_employees;
CREATE TRIGGER trg_bpc_employees_touch BEFORE UPDATE ON public.bpc_employees FOR EACH ROW EXECUTE FUNCTION public.bpc_touch_updated_at();
DROP TRIGGER IF EXISTS trg_bpc_kpi_entries_touch ON public.bpc_kpi_entries;
CREATE TRIGGER trg_bpc_kpi_entries_touch BEFORE UPDATE ON public.bpc_kpi_entries FOR EACH ROW EXECUTE FUNCTION public.bpc_touch_updated_at();

-- Achievement helper (polaritas-aware).
CREATE OR REPLACE FUNCTION public.bpc_own_ach(p_polaritas text, p_sasaran numeric, p_realisasi numeric)
 RETURNS numeric LANGUAGE sql IMMUTABLE AS $$
  select round((case when p_polaritas = 'MIN'
       then case when coalesce(p_realisasi,0)=0 then 100 when coalesce(p_sasaran,0)=0 then 0 else p_sasaran/p_realisasi*100 end
       else case when coalesce(p_sasaran,0)=0 then 100 else p_realisasi/p_sasaran*100 end end)::numeric, 2);
$$;

-- 1) Job functions milik company (yang punya KPI).
CREATE OR REPLACE FUNCTION public.bpc_own_job_functions(p_company_id uuid)
 RETURNS TABLE(job_function text, employees integer, kpi_count integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  select e.job_function, count(distinct e.id)::int, count(distinct k.kode_kpi)::int
  from bpc_employees e left join bpc_kpi_entries k on k.employee_id = e.id
  where e.company_id = p_company_id and coalesce(e.job_function,'') <> ''
  group by e.job_function having count(distinct k.kode_kpi) > 0
  order by count(distinct e.id) desc;
$$;

-- 2) Divisi dalam satu job function.
CREATE OR REPLACE FUNCTION public.bpc_own_divisions(p_company_id uuid, p_job_function text)
 RETURNS TABLE(divisi text, employees integer, kpi_count integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  select e.divisi, count(distinct e.id)::int, count(distinct k.kode_kpi)::int
  from bpc_employees e join bpc_kpi_entries k on k.employee_id = e.id
  where e.company_id = p_company_id and e.job_function = p_job_function and coalesce(e.divisi,'') <> ''
  group by e.divisi having count(distinct k.kode_kpi) > 0
  order by count(distinct e.id) desc;
$$;

-- 3) KPI per ORANG (periode terakhir) — untuk halaman Review KPI.
CREATE OR REPLACE FUNCTION public.bpc_own_person_kpis(p_company_id uuid, p_job_function text, p_divisions text[] DEFAULT NULL)
 RETURNS TABLE(nik_sap text, nama text, jabatan text, divisi text, kode_kpi text, kpi text, satuan text,
               perspektif text, polaritas text, tahun integer, bulan integer, sasaran numeric, realisasi numeric, achievement numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  with base as (
    select e.id emp_id, e.nik, e.nama, e.jabatan, e.divisi, k.*
    from bpc_kpi_entries k join bpc_employees e on e.id = k.employee_id
    where e.company_id = p_company_id and e.job_function = p_job_function
      and (p_divisions is null or e.divisi = any(p_divisions))
  ),
  yr as (select max(tahun) y from base),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.realisasi is not null)
  select distinct on (b.emp_id, b.kode_kpi)
    b.nik, b.nama, b.jabatan, b.divisi, b.kode_kpi, b.kpi, b.satuan, b.perspektif, b.polaritas,
    (select y from yr)::int, (select m from mo)::int, b.sasaran, b.realisasi,
    public.bpc_own_ach(b.polaritas, b.sasaran, b.realisasi)
  from base b, yr, mo
  where b.tahun = yr.y and b.bulan = mo.m and b.realisasi is not null
  order by b.emp_id, b.kode_kpi;
$$;

-- 4) KPI agregat per job function (periode terakhir) — untuk RCA.
CREATE OR REPLACE FUNCTION public.bpc_own_job_function_kpis(p_company_id uuid, p_job_function text, p_divisions text[] DEFAULT NULL)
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
  yr as (select max(tahun) y from base),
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

-- 5) Peserta engagement (untuk generate isian karyawan) dari data BPC.
CREATE OR REPLACE FUNCTION public.bpc_own_engagement_participants(p_company_id uuid, p_job_function text, p_divisions text[], p_kpi_codes text[])
 RETURNS TABLE(nik_sap text, nama text, jabatan text, divisi text, kode_kpi text, kpi text, satuan text, sasaran numeric, realisasi numeric, achievement numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  with base as (
    select e.id emp_id, e.nik, e.nama, e.jabatan, e.divisi, k.*
    from bpc_kpi_entries k join bpc_employees e on e.id = k.employee_id
    where e.company_id = p_company_id and e.job_function = p_job_function
      and (p_divisions is null or e.divisi = any(p_divisions))
  ),
  yr as (select max(tahun) y from base),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.realisasi is not null)
  select distinct on (b.nik, b.kode_kpi)
    b.nik, b.nama, b.jabatan, b.divisi, b.kode_kpi, b.kpi, b.satuan, b.sasaran, b.realisasi,
    public.bpc_own_ach(b.polaritas, b.sasaran, b.realisasi)
  from base b, yr, mo
  where b.tahun = yr.y and b.bulan = mo.m and b.realisasi is not null and b.kode_kpi = any(p_kpi_codes)
  order by b.nik, b.kode_kpi;
$$;
