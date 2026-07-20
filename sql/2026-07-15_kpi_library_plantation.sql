-- BPC — SEED master library KPI, INDUSTRI: plantation (kelapa sawit).
-- ----------------------------------------------------------------------------
-- Melengkapi public.bpc_kpi_library (lihat 2026-07-15_kpi_library_master.sql).
-- Cakupan: agronomi/kebun, pabrik kelapa sawit (PKS/mill), pasar & keberlanjutan
-- (RSPO/ISPO), serta SDM/K3. 4 perspektif Balanced Scorecard, ~16 KPI/perspektif.
-- Idempotent: ON CONFLICT (industry, kode_kpi) me-refresh metadata katalog.
--
-- Catatan istilah: TBS = Tandan Buah Segar (FFB), CPO = Crude Palm Oil,
-- OER = Oil Extraction Rate (rendemen), KER = Kernel Extraction Rate,
-- BJR = Berat Janjang Rata-rata, SPH = Stand per Hectare, FFA = Free Fatty Acid.

INSERT INTO public.bpc_kpi_library
  (industry, kode_kpi, nama, definisi, formula, satuan, polaritas, perspektif, kode_objective)
VALUES
-- ===== FINANCIAL =====
('plantation','REVG','Revenue Growth','Pertumbuhan pendapatan penjualan (CPO, PK, TBS).','((Pendapatan t − t-1) / t-1) × 100%','%','MAX','Financial','SO-F01'),
('plantation','EBITDA','EBITDA Margin','Margin laba sebelum bunga, pajak, depresiasi, amortisasi.','EBITDA / Pendapatan × 100%','%','MAX','Financial','SO-F01'),
('plantation','GPM','Gross Profit Margin','Margin laba kotor terhadap pendapatan.','Laba Kotor / Pendapatan × 100%','%','MAX','Financial','SO-F01'),
('plantation','ROA','Return on Assets','Laba bersih terhadap rata-rata total aset.','Laba Bersih / Rata-rata Total Aset × 100%','%','MAX','Financial','SO-F01'),
('plantation','ROE','Return on Equity','Laba bersih terhadap rata-rata ekuitas.','Laba Bersih / Rata-rata Ekuitas × 100%','%','MAX','Financial','SO-F01'),
('plantation','REVHA','Revenue per Hectare','Pendapatan per hektar areal menghasilkan (TM).','Total Pendapatan / Luas TM (ha)','Rp/ha','MAX','Financial','SO-F01'),
('plantation','CTFFB','Cost per Ton TBS','Biaya produksi per ton Tandan Buah Segar.','Total Biaya Kebun / Produksi TBS (ton)','Rp/ton','MIN','Financial','SO-F02'),
('plantation','CTCPO','Cash Cost per Ton CPO','Biaya tunai produksi per ton CPO.','Biaya Tunai Produksi / Produksi CPO (ton)','Rp/ton','MIN','Financial','SO-F02'),
('plantation','COPKG','Cost of Production per kg CPO','Harga pokok produksi CPO per kilogram.','HPP CPO / Produksi CPO (kg)','Rp/kg','MIN','Financial','SO-F02'),
('plantation','FERTC','Fertilizer Cost Ratio','Porsi biaya pemupukan terhadap total biaya kebun.','Biaya Pupuk / Total Biaya Kebun × 100%','%','MIN','Financial','SO-F02'),
('plantation','LABC','Labor Cost Ratio','Porsi biaya tenaga kerja terhadap total biaya operasi.','Biaya Tenaga Kerja / Total Biaya Operasi × 100%','%','MIN','Financial','SO-F02'),
('plantation','CAPEX','Capex Realization','Realisasi belanja modal terhadap anggaran.','Realisasi Capex / Anggaran Capex × 100%','%','MAX','Financial','SO-F03'),
('plantation','FCF','Free Cash Flow Growth','Pertumbuhan arus kas bebas.','((FCF t − t-1) / t-1) × 100%','%','MAX','Financial','SO-F01'),
('plantation','DER','Debt to Equity Ratio','Rasio utang berbunga terhadap ekuitas.','Total Utang Berbunga / Ekuitas','x','MIN','Financial','SO-F02'),
('plantation','PXR','CPO Price Realization','Harga jual CPO terealisasi terhadap harga acuan.','Harga Jual Realisasi / Harga Acuan (CIF/FOB) × 100%','%','MAX','Financial','SO-F03'),
('plantation','OPM','Operating Profit Margin','Margin laba operasi terhadap pendapatan.','Laba Operasi / Pendapatan × 100%','%','MAX','Financial','SO-F01'),
-- ===== CUSTOMER (pasar, mutu produk, keberlanjutan komersial) =====
('plantation','OTD','On-Time Delivery','Ketepatan waktu pengiriman ke pembeli/refinery.','Pengiriman Tepat Waktu / Total Pengiriman × 100%','%','MAX','Customer','SO-C01'),
('plantation','REJ','Product Rejection Rate','Tingkat penolakan mutu CPO/PK oleh pembeli.','Volume Ditolak / Volume Dikirim × 100%','%','MIN','Customer','SO-C02'),
('plantation','CFF','Contract Fulfillment Rate','Pemenuhan volume kontrak penjualan.','Volume Terkirim / Volume Kontrak × 100%','%','MAX','Customer','SO-C01'),
('plantation','CCOMP','Customer Complaint Rate','Tingkat komplain pelanggan atas mutu/pengiriman.','Jumlah Komplain / Total Pengiriman × 100%','%','MIN','Customer','SO-C02'),
('plantation','CSAT','Buyer Satisfaction Index','Indeks kepuasan pembeli utama dari survei.','Skor rata-rata survei kepuasan (skala 0–100)','%','MAX','Customer','SO-C02'),
('plantation','RSPO','RSPO Certified Area','Proporsi areal tersertifikasi RSPO.','Luas Areal RSPO / Total Luas Areal × 100%','%','MAX','Customer','SO-C03'),
('plantation','ISPO','ISPO Certified Area','Proporsi areal tersertifikasi ISPO.','Luas Areal ISPO / Total Luas Areal × 100%','%','MAX','Customer','SO-C03'),
('plantation','TRACE','Supply Chain Traceability','Proporsi TBS tertelusuri hingga kebun asal.','TBS Tertelusuri / Total TBS Diolah × 100%','%','MAX','Customer','SO-C03'),
('plantation','SUSVOL','Certified Sustainable Volume','Proporsi volume CPO bersertifikat berkelanjutan.','CPO Bersertifikat / Total CPO Terjual × 100%','%','MAX','Customer','SO-C03'),
('plantation','PREM','Sustainability Premium Capture','Tambahan harga dari produk berkelanjutan terealisasi.','Premi Diterima / Volume Bersertifikat','Rp/ton','MAX','Customer','SO-C03'),
('plantation','MSHARE','Market Share Growth','Pertumbuhan pangsa pasar penjualan CPO.','((Pangsa t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C01'),
('plantation','PLASMA','Plasma/Smallholder Partnership','Rasio kemitraan plasma/petani terhadap total pasokan.','Pasokan Plasma/Petani / Total Pasokan × 100%','%','MAX','Customer','SO-C01'),
-- ===== INTERNAL PROCESS (agronomi kebun & pabrik/PKS) =====
('plantation','YHA','FFB Yield per Hectare','Produktivitas TBS per hektar areal menghasilkan.','Produksi TBS (ton) / Luas TM (ha)','ton/ha','MAX','Internal Process','SO-I01'),
('plantation','OER','Oil Extraction Rate','Rendemen CPO dari TBS diolah.','Produksi CPO / TBS Diolah × 100%','%','MAX','Internal Process','SO-I02'),
('plantation','KER','Kernel Extraction Rate','Rendemen inti sawit (kernel) dari TBS diolah.','Produksi Kernel / TBS Diolah × 100%','%','MAX','Internal Process','SO-I02'),
('plantation','BJR','Average Bunch Weight (BJR)','Berat rata-rata satu tandan buah segar.','Total Bobot TBS / Jumlah Tandan','kg','MAX','Internal Process','SO-I01'),
('plantation','SPH','Stand per Hectare','Populasi pokok produktif per hektar.','Jumlah Pokok Produktif / Luas (ha)','pokok/ha','MAX','Internal Process','SO-I01'),
('plantation','RIPE','Ripe Bunch Ratio','Proporsi tandan matang panen sesuai kriteria.','Tandan Matang / Total Tandan Dipanen × 100%','%','MAX','Internal Process','SO-I01'),
('plantation','FFA','FFA Content (CPO Quality)','Kadar asam lemak bebas CPO (mutu; makin rendah makin baik).','Asam Lemak Bebas / Total Minyak × 100%','%','MIN','Internal Process','SO-I02'),
('plantation','OLOSS','Mill Oil Losses','Kehilangan minyak dalam proses pabrik.','Minyak Hilang / Potensi Minyak × 100%','%','MIN','Internal Process','SO-I02'),
('plantation','MUTIL','Mill Capacity Utilization','Utilisasi kapasitas olah pabrik terhadap terpasang.','TBS Diolah / Kapasitas Terpasang × 100%','%','MAX','Internal Process','SO-I02'),
('plantation','MDT','Mill Downtime','Waktu henti pabrik terhadap jam operasi.','Jam Berhenti / Total Jam Operasi × 100%','%','MIN','Internal Process','SO-I02'),
('plantation','HARV','Harvest Rotation Compliance','Kepatuhan rotasi panen sesuai standar (mis. 7–10 hari).','Ancak Tepat Rotasi / Total Ancak × 100%','%','MAX','Internal Process','SO-I01'),
('plantation','LFC','Loose Fruit Collection Rate','Tingkat pengutipan brondolan (loose fruit).','Brondolan Terkutip / Potensi Brondolan × 100%','%','MAX','Internal Process','SO-I01'),
('plantation','PRUN','Pruning Compliance','Kepatuhan pemangkasan (pruning) sesuai standar.','Pokok Dipruning Sesuai / Total Pokok × 100%','%','MAX','Internal Process','SO-I01'),
('plantation','FERTR','Fertilizer Application Realization','Realisasi pemupukan terhadap rekomendasi.','Realisasi Pemupukan / Rekomendasi × 100%','%','MAX','Internal Process','SO-I01'),
('plantation','PDI','Pest & Disease Incidence','Tingkat serangan hama/penyakit (mis. Ganoderma, ulat).','Pokok Terserang / Total Pokok × 100%','%','MIN','Internal Process','SO-I01'),
('plantation','REPL','Replanting Realization','Realisasi peremajaan tanaman tua terhadap rencana.','Luas Replanting Realisasi / Rencana × 100%','%','MAX','Internal Process','SO-I03'),
('plantation','IMMR','Immature Area Ratio','Proporsi areal belum menghasilkan (TBM).','Luas TBM / Total Luas Tertanam × 100%','%','MIN','Internal Process','SO-I03'),
('plantation','REST','FFB Restant Ratio','Proporsi TBS tidak terolah pada hari yang sama (restant).','TBS Restant / TBS Diterima × 100%','%','MIN','Internal Process','SO-I02'),
('plantation','ROAD','Road & Infrastructure Readiness','Kesiapan jalan & infrastruktur panen/angkut.','Panjang Jalan Baik / Total Jalan × 100%','%','MAX','Internal Process','SO-I01'),
('plantation','TRANS','FFB Transport Timeliness','Ketepatan angkut TBS kebun ke pabrik.','Angkutan Tepat Waktu / Total Angkutan × 100%','%','MAX','Internal Process','SO-I02'),
('plantation','WBAL','Water/Effluent Compliance (POME)','Kepatuhan pengolahan limbah cair pabrik (POME) ke baku mutu.','Parameter Memenuhi Baku Mutu / Total Parameter × 100%','%','MAX','Internal Process','SO-I03'),
-- ===== LEARNING & GROWTH (SDM, K3, keberlanjutan sosial, inovasi) =====
('plantation','HKG','Harvester Productivity','Produktivitas pemanen per hari kerja.','Total TBS Dipanen (kg) / Total Hari Kerja Panen','kg/HK','MAX','Learning & Growth','SO-L03'),
('plantation','LPROD','Labor Productivity','Produktivitas tenaga kerja terhadap areal.','Luas TM (ha) / Jumlah Tenaga Kerja Lapangan','ha/orang','MAX','Learning & Growth','SO-L03'),
('plantation','LTIFR','Lost Time Injury Frequency Rate','Frekuensi kecelakaan kerja hilang waktu per juta jam kerja.','(Jumlah LTI × 1.000.000) / Total Jam Kerja','per 1jt jam','MIN','Learning & Growth','SO-L02'),
('plantation','SAFEO','Safe Operating Hours','Proporsi jam kerja tanpa kecelakaan (nihil insiden).','Jam Kerja Aman / Total Jam Kerja × 100%','%','MAX','Learning & Growth','SO-L02'),
('plantation','TURN','Voluntary Turnover Rate','Tingkat pengunduran diri sukarela karyawan.','Resign Sukarela / Rata-rata Headcount × 100%','%','MIN','Learning & Growth','SO-L02'),
('plantation','VACY','Manpower Fulfillment Rate','Pemenuhan formasi tenaga kerja (mengatasi kekurangan pemanen).','Karyawan Terisi / Formasi Dibutuhkan × 100%','%','MAX','Learning & Growth','SO-L03'),
('plantation','TRNH','Training Hours per Employee','Rata-rata jam pelatihan per karyawan.','Total Jam Pelatihan / Total Karyawan','jam','MAX','Learning & Growth','SO-L03'),
('plantation','CERT','Skill Certification Coverage','Proporsi karyawan bersertifikat kompetensi (mis. mandor, operator).','Karyawan Bersertifikat / Total Karyawan × 100%','%','MAX','Learning & Growth','SO-L03'),
('plantation','ENG','Employee Engagement Index','Indeks keterikatan karyawan dari survei.','Skor rata-rata survei engagement (skala 0–100)','%','MAX','Learning & Growth','SO-L01'),
('plantation','WELF','Worker Welfare/Housing Index','Indeks kelayakan fasilitas & kesejahteraan pekerja (perumahan, air, sekolah).','Skor rata-rata audit kesejahteraan (0–100)','%','MAX','Learning & Growth','SO-L02'),
('plantation','MECH','Mechanization Adoption','Proporsi pekerjaan lapangan yang termekanisasi.','Pekerjaan Termekanisasi / Total Pekerjaan × 100%','%','MAX','Learning & Growth','SO-L01'),
('plantation','PREC','Precision Agriculture Adoption','Adopsi teknologi presisi (drone, sensor, aplikasi panen).','Areal dengan Teknologi Presisi / Total Areal × 100%','%','MAX','Learning & Growth','SO-L01'),
('plantation','GHG','GHG Emission Intensity','Intensitas emisi gas rumah kaca per ton CPO.','Total Emisi CO2e / Produksi CPO (ton)','tCO2e/ton','MIN','Learning & Growth','SO-L01'),
('plantation','ZBURN','Zero Burning Compliance','Kepatuhan pembukaan/peremajaan lahan tanpa bakar.','Kegiatan Tanpa Bakar / Total Kegiatan Lahan × 100%','%','MAX','Learning & Growth','SO-L02'),
('plantation','HCV','HCV/HCS Area Protected','Proporsi areal nilai konservasi tinggi (HCV/HCS) yang terlindungi.','Luas HCV Terlindungi / Total HCV Teridentifikasi × 100%','%','MAX','Learning & Growth','SO-L02')
ON CONFLICT (industry, kode_kpi) DO UPDATE SET
  nama           = EXCLUDED.nama,
  definisi       = EXCLUDED.definisi,
  formula        = EXCLUDED.formula,
  satuan         = EXCLUDED.satuan,
  polaritas      = EXCLUDED.polaritas,
  perspektif     = EXCLUDED.perspektif,
  kode_objective = EXCLUDED.kode_objective,
  updated_at     = now();
