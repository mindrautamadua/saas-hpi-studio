-- Corporate Dashboard v2 — Executive Command Center.
-- Menambah pada agregat sebelumnya: pembanding periode sebelumnya (MoM) untuk tiap
-- dimensi (overall/perspektif/divisi/job function) + deret bulanan per perspektif
-- (untuk sparkline & radar). Tetap deterministik: achievement = bpc_own_ach (hormati
-- polaritas), ditimbang bobot, di-cap 0–100. Server-only (SECURITY DEFINER).
CREATE OR REPLACE FUNCTION public.bpc_own_corporate_kpi(p_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_year int; v_month int; v_pyear int; v_pmonth int;
  result jsonb;
BEGIN
  -- Periode terakhir (yang punya realisasi).
  SELECT k.tahun, k.bulan INTO v_year, v_month
  FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
  WHERE e.company_id = p_company_id AND k.realisasi IS NOT NULL
  GROUP BY k.tahun, k.bulan ORDER BY k.tahun DESC, k.bulan DESC LIMIT 1;

  IF v_year IS NULL THEN
    RETURN jsonb_build_object(
      'period', NULL, 'prev_period', NULL, 'overall', NULL, 'trend', '[]'::jsonb,
      'perspektif', '[]'::jsonb, 'divisi', '[]'::jsonb,
      'heatmap', '[]'::jsonb, 'job_functions', '[]'::jsonb);
  END IF;

  -- Periode tepat sebelumnya (untuk delta MoM).
  SELECT k.tahun, k.bulan INTO v_pyear, v_pmonth
  FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
  WHERE e.company_id = p_company_id AND k.realisasi IS NOT NULL
    AND (k.tahun, k.bulan) < (v_year, v_month)
  GROUP BY k.tahun, k.bulan ORDER BY k.tahun DESC, k.bulan DESC LIMIT 1;

  WITH allr AS (
    SELECT e.id AS emp_id, e.divisi, e.job_function, k.kode_kpi, k.perspektif, k.tahun, k.bulan,
           coalesce(nullif(k.bobot, 0), 1) AS w,
           least(greatest(public.bpc_own_ach(k.polaritas, k.sasaran, k.realisasi), 0), 100) AS ach
    FROM bpc_kpi_entries k JOIN bpc_employees e ON e.id = k.employee_id
    WHERE e.company_id = p_company_id AND k.realisasi IS NOT NULL
  ),
  cur AS (SELECT * FROM allr WHERE tahun = v_year  AND bulan = v_month),
  prv AS (SELECT * FROM allr WHERE tahun = v_pyear AND bulan = v_pmonth)
  SELECT jsonb_build_object(
    'period', jsonb_build_object('tahun', v_year, 'bulan', v_month),
    'prev_period', CASE WHEN v_pyear IS NULL THEN NULL
                        ELSE jsonb_build_object('tahun', v_pyear, 'bulan', v_pmonth) END,
    'overall', (SELECT jsonb_build_object(
        'achievement', round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2),
        'prev', (SELECT round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) FROM prv),
        'kpi_count', count(DISTINCT kode_kpi),
        'employees', count(DISTINCT emp_id),
        'under_target', count(DISTINCT kode_kpi) FILTER (WHERE ach < 100)
      ) FROM cur),
    'perspektif', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'perspektif', c.perspektif, 'achievement', c.ach, 'kpi_count', c.kc, 'prev', p.ach,
        'series', (SELECT coalesce(jsonb_agg(jsonb_build_object(
                        'tahun', s.tahun, 'bulan', s.bulan, 'achievement', s.ach) ORDER BY s.tahun, s.bulan), '[]'::jsonb)
                   FROM (SELECT tahun, bulan, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
                         FROM allr WHERE perspektif = c.perspektif GROUP BY tahun, bulan) s)
        ) ORDER BY c.perspektif), '[]'::jsonb)
      FROM (SELECT perspektif, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach, count(DISTINCT kode_kpi) AS kc
            FROM cur WHERE coalesce(perspektif, '') <> '' GROUP BY perspektif) c
      LEFT JOIN (SELECT perspektif, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
                 FROM prv WHERE coalesce(perspektif, '') <> '' GROUP BY perspektif) p ON p.perspektif = c.perspektif),
    'divisi', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'divisi', c.divisi, 'achievement', c.ach, 'kpi_count', c.kc, 'employees', c.emp, 'prev', p.ach) ORDER BY c.ach ASC), '[]'::jsonb)
      FROM (SELECT divisi, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach,
                   count(DISTINCT kode_kpi) AS kc, count(DISTINCT emp_id) AS emp
            FROM cur WHERE coalesce(divisi, '') <> '' GROUP BY divisi) c
      LEFT JOIN (SELECT divisi, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
                 FROM prv WHERE coalesce(divisi, '') <> '' GROUP BY divisi) p ON p.divisi = c.divisi),
    'heatmap', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'divisi', divisi, 'perspektif', perspektif, 'achievement', ach)), '[]'::jsonb)
      FROM (SELECT divisi, perspektif, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
            FROM cur WHERE coalesce(divisi, '') <> '' AND coalesce(perspektif, '') <> ''
            GROUP BY divisi, perspektif) h),
    'job_functions', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'job_function', c.job_function, 'achievement', c.ach, 'kpi_count', c.kc, 'employees', c.emp, 'prev', p.ach) ORDER BY c.ach ASC), '[]'::jsonb)
      FROM (SELECT job_function, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach,
                   count(DISTINCT kode_kpi) AS kc, count(DISTINCT emp_id) AS emp
            FROM cur WHERE coalesce(job_function, '') <> '' GROUP BY job_function) c
      LEFT JOIN (SELECT job_function, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
                 FROM prv WHERE coalesce(job_function, '') <> '' GROUP BY job_function) p ON p.job_function = c.job_function),
    'trend', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'tahun', tahun, 'bulan', bulan, 'achievement', ach) ORDER BY tahun, bulan), '[]'::jsonb)
      FROM (SELECT tahun, bulan, round((sum(ach * w) / nullif(sum(w), 0))::numeric, 2) AS ach
            FROM allr GROUP BY tahun, bulan) t)
  ) INTO result;

  RETURN result;
END;
$$;
