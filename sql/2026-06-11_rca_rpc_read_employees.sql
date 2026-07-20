-- RCA RPC: baca roster langsung dari `employees` (200 pegawai + job_function),
-- bukan dari `employee_talent` (master AGHRIS yang hanya 19 baris). `divisi`
-- tetap bersumber dari kpi_scorecard agar filter divisi persis cocok dengan
-- data KPI (tiap nik dipastikan 1 divisi). Menghapus kebutuhan duplikasi
-- data ke employee_talent.

-- 1) Daftar job function (yang punya KPI) + jumlah pegawai & KPI.
CREATE OR REPLACE FUNCTION public.bpc_job_functions(p_company_id uuid)
 RETURNS TABLE(job_function text, employees integer, kpi_count integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select e.job_function,
         count(distinct e.nik_sap)::int as employees,
         count(distinct k.kode_kpi)::int as kpi_count
  from employees e
  left join kpi_scorecard k on k.nik_sap = e.nik_sap
  where e.company_id = p_company_id and e.job_function is not null and e.job_function <> ''
  group by e.job_function
  having count(distinct k.kode_kpi) > 0
  order by count(distinct e.nik_sap) desc;
$function$;

-- 2) Divisi (dari kpi_scorecard) dalam satu job function.
CREATE OR REPLACE FUNCTION public.bpc_job_function_divisions(p_company_id uuid, p_job_function text)
 RETURNS TABLE(divisi text, employees integer, kpi_count integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select k.divisi,
         count(distinct e.nik_sap)::int as employees,
         count(distinct k.kode_kpi)::int as kpi_count
  from employees e
  join kpi_scorecard k on k.nik_sap = e.nik_sap
  where e.company_id = p_company_id and e.job_function = p_job_function and coalesce(k.divisi,'') <> ''
  group by k.divisi
  having count(distinct k.kode_kpi) > 0
  order by count(distinct e.nik_sap) desc;
$function$;

-- 3) KPI satu job function (opsional di-scope ke subset divisi), agregat
--    periode terakhir. Niks dari `employees`; filter divisi pada kpi_scorecard.
CREATE OR REPLACE FUNCTION public.bpc_job_function_kpis(p_company_id uuid, p_job_function text, p_divisions text[] DEFAULT NULL::text[])
 RETURNS TABLE(kode_kpi text, kpi text, satuan text, perspektif text, polaritas text, frekuensi text, tahun integer, bulan integer, avg_sasaran numeric, avg_realisasi numeric, achievement numeric, n_pengemban integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  with base as (
    select k.*
    from kpi_scorecard k
    join employees e on e.nik_sap = k.nik_sap
    where e.company_id = p_company_id
      and e.job_function = p_job_function
      and (p_divisions is null or k.divisi = any(p_divisions))
  ),
  yr as (select max(tahun) y from base),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.skor is not null),
  rows as (
    select b.kode_kpi, b.kpi, b.satuan_kpi, b.perspektif, b.polaritas, b.frekuensi,
           b.nik_sap, b.sasaran, b.realisasi,
           case when b.polaritas = 'MIN'
                then case when coalesce(b.realisasi,0) = 0 then 100
                          when coalesce(b.sasaran,0) = 0 then 0
                          else b.sasaran / b.realisasi * 100 end
                else case when coalesce(b.sasaran,0) = 0 then 100
                          else b.realisasi / b.sasaran * 100 end
           end as ach
    from base b, yr, mo
    where b.tahun = yr.y and b.bulan = mo.m and b.skor is not null
  )
  select r.kode_kpi, min(r.kpi), min(r.satuan_kpi), min(r.perspektif), min(r.polaritas), min(r.frekuensi),
         (select y from yr)::int, (select m from mo)::int,
         round(avg(r.sasaran)::numeric, 2), round(avg(r.realisasi)::numeric, 2),
         round(avg(r.ach)::numeric, 2), count(distinct r.nik_sap)::int
  from rows r
  group by r.kode_kpi
  order by round(avg(r.ach)::numeric, 2) asc;
$function$;

-- 4) Peserta engagement (nik + nama/jabatan dari employees, divisi dari
--    kpi_scorecard) beserta capaian KPI terpilih pada periode terakhir.
CREATE OR REPLACE FUNCTION public.bpc_engagement_participants(p_company_id uuid, p_job_function text, p_divisions text[], p_kpi_codes text[])
 RETURNS TABLE(nik_sap text, nama text, jabatan text, divisi text, kode_kpi text, kpi text, satuan text, sasaran numeric, realisasi numeric, achievement numeric)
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
    b.kode_kpi, b.kpi, b.satuan_kpi, b.sasaran, b.realisasi,
    round((case when b.polaritas = 'MIN'
                then case when coalesce(b.realisasi,0)=0 then 100 when coalesce(b.sasaran,0)=0 then 0 else b.sasaran/b.realisasi*100 end
                else case when coalesce(b.sasaran,0)=0 then 100 else b.realisasi/b.sasaran*100 end end)::numeric, 2)
  from base b, yr, mo
  where b.tahun = yr.y and b.bulan = mo.m and b.skor is not null and b.kode_kpi = any(p_kpi_codes)
  order by b.nik_sap, b.kode_kpi, b.p_nama;
$function$;
