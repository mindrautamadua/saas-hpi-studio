-- Tambah bobot (%) per KPI entry. Total bobot seluruh KPI seorang pegawai
-- dalam satu periode (tahun, bulan) diharapkan 100%. Nullable agar data lama
-- & pengisian bertahap tetap valid; validasi 100% dilakukan di aplikasi.
alter table public.bpc_kpi_entries
  add column if not exists bobot numeric;

comment on column public.bpc_kpi_entries.bobot is
  'Bobot KPI dalam persen (0-100). Total per (employee, tahun, bulan) diharapkan 100.';
