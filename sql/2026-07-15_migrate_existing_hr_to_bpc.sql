-- One-time: salin data pegawai & KPI company existing dari tabel HPI (employees,
-- kpi_scorecard) ke tabel milik BPC (bpc_employees, bpc_kpi_entries). Setelah ini
-- company itu berdata mandiri di BPC — fitur KPI tak lagi bergantung tabel HPI.
-- Idempoten (ON CONFLICT DO NOTHING). Ganti :cid sesuai company bila perlu.

\set cid '\'a0000000-0000-4000-8000-000000000001\''

-- Pegawai: divisi diambil dari kpi_scorecard (1 divisi per nik), jabatan/jf dari employees.
INSERT INTO public.bpc_employees (company_id, nik, nama, jabatan, divisi, job_function)
SELECT e.company_id, e.nik_sap, e.nama, e.position_name,
       (SELECT k.divisi FROM public.kpi_scorecard k WHERE k.nik_sap = e.nik_sap AND coalesce(k.divisi,'') <> '' LIMIT 1),
       e.job_function
FROM public.employees e
WHERE e.company_id = :cid::uuid
ON CONFLICT (company_id, nik) DO NOTHING;

-- KPI entries: dari kpi_scorecard untuk nik pegawai company tsb.
INSERT INTO public.bpc_kpi_entries (company_id, employee_id, kode_kpi, kpi, satuan, perspektif, polaritas, tahun, bulan, sasaran, realisasi)
SELECT be.company_id, be.id, k.kode_kpi, k.kpi, k.satuan_kpi, k.perspektif, coalesce(k.polaritas,'MAX'), k.tahun, k.bulan, k.sasaran, k.realisasi
FROM public.kpi_scorecard k
JOIN public.bpc_employees be ON be.company_id = :cid::uuid AND be.nik = k.nik_sap
WHERE k.tahun IS NOT NULL AND k.bulan IS NOT NULL
ON CONFLICT (employee_id, kode_kpi, tahun, bulan) DO NOTHING;
