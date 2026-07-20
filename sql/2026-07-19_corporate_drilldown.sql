-- Drill-down Corporate Dashboard — detail KPI per DIVISI (opsional difilter perspektif).
-- Dipakai saat user mengklik sebuah divisi / sel heatmap di dashboard corporate untuk
-- melihat KPI-KPI di baliknya (periode terakhir), diurut dari capaian terendah.
-- Konsisten dgn agregat: achievement = bpc_own_ach (hormati polaritas), di-cap 0–100.
CREATE OR REPLACE FUNCTION public.bpc_own_division_kpis(
  p_company_id uuid,
  p_divisi     text,
  p_perspektif text DEFAULT NULL
)
RETURNS TABLE(
  kode_kpi text, kpi text, satuan text, perspektif text, polaritas text,
  tahun integer, bulan integer,
  avg_sasaran numeric, avg_realisasi numeric, achievement numeric, n_pengemban integer
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  with base as (
    select e.id emp_id, k.*
    from bpc_kpi_entries k join bpc_employees e on e.id = k.employee_id
    where e.company_id = p_company_id and e.divisi = p_divisi
      and (p_perspektif is null or k.perspektif = p_perspektif)
  ),
  yr as (select max(tahun) y from base where realisasi is not null),
  mo as (select max(b.bulan) m from base b, yr where b.tahun = yr.y and b.realisasi is not null),
  rows as (
    select b.kode_kpi, b.kpi, b.satuan, b.perspektif, b.polaritas, b.emp_id, b.sasaran, b.realisasi,
           least(greatest(public.bpc_own_ach(b.polaritas, b.sasaran, b.realisasi), 0), 100) ach
    from base b, yr, mo
    where b.tahun = yr.y and b.bulan = mo.m and b.realisasi is not null
  )
  select r.kode_kpi, min(r.kpi), min(r.satuan), min(r.perspektif), min(r.polaritas),
         (select y from yr)::int, (select m from mo)::int,
         round(avg(r.sasaran)::numeric, 2), round(avg(r.realisasi)::numeric, 2),
         round(avg(r.ach)::numeric, 2), count(distinct r.emp_id)::int
  from rows r
  group by r.kode_kpi
  order by round(avg(r.ach)::numeric, 2) asc;
$function$;
