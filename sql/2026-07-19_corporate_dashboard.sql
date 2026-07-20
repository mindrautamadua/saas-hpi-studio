-- Corporate Dashboard — agregasi kesehatan KPI level ENTITAS (bukan per-engagement).
-- Menghitung capaian tertimbang (achievement × bobot) untuk periode terakhir,
-- dipecah per perspektif BSC, per divisi, per job function, plus tren bulanan.
-- Achievement per baris pakai formula kanonik bpc_own_ach (hormati polaritas),
-- di-cap 0–100 agar konsisten dengan "kesehatan %" yang ditampilkan di modul lain.
-- Server-only (SECURITY DEFINER); dipanggil via route yang sudah men-scope company.
CREATE OR REPLACE FUNCTION public.bpc_own_corporate_kpi(p_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_year   int;
  v_month  int;
  result   jsonb;
BEGIN
  -- Periode terakhir: tahun terbesar, lalu bulan terbesar yang punya realisasi.
  SELECT max(k.tahun) INTO v_year
  FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
  WHERE e.company_id = p_company_id AND k.realisasi IS NOT NULL;

  IF v_year IS NULL THEN
    RETURN jsonb_build_object(
      'period', NULL, 'overall', NULL, 'trend', '[]'::jsonb,
      'perspektif', '[]'::jsonb, 'divisi', '[]'::jsonb,
      'heatmap', '[]'::jsonb, 'job_functions', '[]'::jsonb);
  END IF;

  SELECT max(k.bulan) INTO v_month
  FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
  WHERE e.company_id = p_company_id AND k.tahun = v_year AND k.realisasi IS NOT NULL;

  -- Agregasi periode terakhir (scorecard, perspektif, divisi, heatmap, job function).
  WITH rows AS (
    SELECT e.id AS emp_id, e.divisi, e.job_function, k.kode_kpi, k.perspektif,
           coalesce(nullif(k.bobot, 0), 1) AS w,
           least(greatest(public.bpc_own_ach(k.polaritas, k.sasaran, k.realisasi), 0), 100) AS ach
    FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
    WHERE e.company_id = p_company_id AND k.tahun = v_year AND k.bulan = v_month
      AND k.realisasi IS NOT NULL
  )
  SELECT jsonb_build_object(
    'period', jsonb_build_object('tahun', v_year, 'bulan', v_month),
    'overall', (SELECT jsonb_build_object(
        'achievement', round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2),
        'kpi_count', count(DISTINCT kode_kpi),
        'employees', count(DISTINCT emp_id),
        'under_target', count(DISTINCT kode_kpi) FILTER (WHERE ach < 100)
      ) FROM rows),
    'perspektif', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'perspektif', perspektif, 'achievement', ach, 'kpi_count', kc) ORDER BY perspektif), '[]'::jsonb)
      FROM (SELECT perspektif,
                   round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach,
                   count(DISTINCT kode_kpi) AS kc
            FROM rows WHERE coalesce(perspektif, '') <> '' GROUP BY perspektif) p),
    'divisi', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'divisi', divisi, 'achievement', ach, 'kpi_count', kc, 'employees', emp) ORDER BY ach ASC), '[]'::jsonb)
      FROM (SELECT divisi,
                   round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach,
                   count(DISTINCT kode_kpi) AS kc, count(DISTINCT emp_id) AS emp
            FROM rows WHERE coalesce(divisi, '') <> '' GROUP BY divisi) d),
    'heatmap', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'divisi', divisi, 'perspektif', perspektif, 'achievement', ach)), '[]'::jsonb)
      FROM (SELECT divisi, perspektif,
                   round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
            FROM rows WHERE coalesce(divisi, '') <> '' AND coalesce(perspektif, '') <> ''
            GROUP BY divisi, perspektif) h),
    'job_functions', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'job_function', job_function, 'achievement', ach, 'kpi_count', kc, 'employees', emp) ORDER BY ach ASC), '[]'::jsonb)
      FROM (SELECT job_function,
                   round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach,
                   count(DISTINCT kode_kpi) AS kc, count(DISTINCT emp_id) AS emp
            FROM rows WHERE coalesce(job_function, '') <> '' GROUP BY job_function) j)
  ) INTO result;

  -- Tren bulanan: capaian tertimbang seluruh entitas per (tahun, bulan).
  WITH mrows AS (
    SELECT k.tahun, k.bulan, coalesce(nullif(k.bobot, 0), 1) AS w,
           least(greatest(public.bpc_own_ach(k.polaritas, k.sasaran, k.realisasi), 0), 100) AS ach
    FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
    WHERE e.company_id = p_company_id AND k.realisasi IS NOT NULL
  )
  SELECT result || jsonb_build_object(
    'trend', coalesce(jsonb_agg(t ORDER BY (t->>'tahun')::int, (t->>'bulan')::int), '[]'::jsonb))
  INTO result
  FROM (
    SELECT jsonb_build_object('tahun', tahun, 'bulan', bulan,
      'achievement', round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2)) AS t
    FROM mrows GROUP BY tahun, bulan
  ) tt;

  RETURN result;
END;
$$;
