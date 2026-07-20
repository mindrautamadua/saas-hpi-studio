-- Tipe agregasi capaian "sampai dengan" (s.d./YTD) per KPI:
--   posisi_akhir : nilai bulan terpilih (stok/level/rasio, mis. NPL%, CAR%, %CASA)
--   kumulatif    : dijumlahkan sejak awal tahun (flow/volume, mis. penjualan, DPK nominal)
--   rata_rata    : dirata-rata (indeks/persepsi, mis. engagement, kepuasan)
-- Konstan lintas bulan untuk satu KPI (seperti polaritas). Default posisi_akhir.
alter table public.bpc_kpi_entries
  add column if not exists agregasi text not null default 'posisi_akhir';

alter table public.bpc_kpi_entries
  drop constraint if exists bpc_kpi_entries_agregasi_chk;
alter table public.bpc_kpi_entries
  add constraint bpc_kpi_entries_agregasi_chk
  check (agregasi in ('posisi_akhir', 'kumulatif', 'rata_rata'));

comment on column public.bpc_kpi_entries.agregasi is
  'Metode agregasi capaian s.d.: posisi_akhir | kumulatif | rata_rata.';

-- Backfill heuristik untuk data dummy simulasi (bisa diubah via form/CSV re-import).
update public.bpc_kpi_entries
set agregasi = 'rata_rata'
where lower(kpi) ~ '(index|indeks|engagement|kepuasan|satisfaction|skor|score|sla|service|kualitas)';

update public.bpc_kpi_entries
set agregasi = 'kumulatif'
where lower(kpi) ~ '(pertumbuhan|growth|volume|penjualan|sales|jumlah|laba|pendapatan|revenue|nominal|rekening|akuisisi|transaksi|disburse|pencairan|fee)';
