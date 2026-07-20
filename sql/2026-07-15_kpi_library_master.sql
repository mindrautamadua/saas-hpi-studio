-- BPC — MASTER LIBRARY KPI lintas industri (global, tanpa company_id).
-- ----------------------------------------------------------------------------
-- Tujuan: menyediakan katalog KPI standar per-INDUSTRI (banking, dst) yang bisa
-- diadopsi ke tiap engagement/pegawai tanpa mengetik ulang definisi+formula.
--
-- Pola mengikuti public.intervention_library (katalog global) + konvensi bpc_*
-- (RLS server-only, touch trigger). Adopsi = salin baris library ke
-- public.bpc_kpi_entries (lihat fungsi bpc_adopt_kpi_library di bawah).
--
-- Field library dipetakan ke bpc_kpi_entries saat adopsi:
--   kode_kpi->kode_kpi, nama->kpi, satuan->satuan, perspektif->perspektif,
--   polaritas->polaritas. (definisi/formula/objective = metadata katalog.)

CREATE TABLE IF NOT EXISTS public.bpc_kpi_library (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  industry            text NOT NULL,                 -- 'banking', 'plantation', 'manufacturing', ...
  kode_kpi            text NOT NULL,
  nama                text NOT NULL,
  definisi            text,
  formula             text,
  satuan              text,
  polaritas           text NOT NULL DEFAULT 'MAX',   -- MAX: makin tinggi makin baik; MIN: makin rendah makin baik
  perspektif          text,                          -- BSC: Financial | Customer | Internal Process | Learning & Growth
  kode_objective      text,                          -- pengelompokan strategic objective (soft)
  strategic_objective text,                          -- nama objective (opsional, spesifik bank)
  bobot_default       numeric,                       -- saran bobot (nullable; total per orang = 100 diatur di app)
  frekuensi           text DEFAULT 'Bulanan',
  tags                jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active           boolean NOT NULL DEFAULT true,
  source              text NOT NULL DEFAULT 'BPC',    -- 'BPC' (kurasi) | 'OJK' | 'Custom' | ...
  adopted_count       integer NOT NULL DEFAULT 0,
  metadata            jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (industry, kode_kpi),
  CHECK (polaritas IN ('MAX','MIN'))
);
CREATE INDEX IF NOT EXISTS bpc_kpi_library_industry_idx   ON public.bpc_kpi_library (industry);
CREATE INDEX IF NOT EXISTS bpc_kpi_library_perspektif_idx ON public.bpc_kpi_library (industry, perspektif);

-- RLS: server-only (akses via service_role dari route handler).
ALTER TABLE public.bpc_kpi_library ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_kpi_library FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_kpi_library_service ON public.bpc_kpi_library;
CREATE POLICY bpc_kpi_library_service ON public.bpc_kpi_library
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.bpc_kpi_library_touch()
 RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS trg_bpc_kpi_library_touch ON public.bpc_kpi_library;
CREATE TRIGGER trg_bpc_kpi_library_touch
  BEFORE UPDATE ON public.bpc_kpi_library
  FOR EACH ROW EXECUTE FUNCTION public.bpc_kpi_library_touch();

-- ============================================================================
-- SEED — INDUSTRI: banking (100 KPI, 4 perspektif Balanced Scorecard)
-- Idempotent: ON CONFLICT (industry, kode_kpi) refresh metadata katalog.
-- ============================================================================
INSERT INTO public.bpc_kpi_library
  (industry, kode_kpi, nama, definisi, formula, satuan, polaritas, perspektif, kode_objective)
VALUES
-- ===== FINANCIAL =====
('banking','ROE','Return on Equity','Laba bersih terhadap rata-rata ekuitas — profitabilitas bagi pemegang saham.','Laba Bersih / Rata-rata Ekuitas × 100%','%','MAX','Financial','SO-F01'),
('banking','ROA','Return on Assets','Laba bersih terhadap rata-rata total aset.','Laba Bersih / Rata-rata Total Aset × 100%','%','MAX','Financial','SO-F01'),
('banking','CAR','Capital Adequacy Ratio','Kecukupan modal terhadap Aset Tertimbang Menurut Risiko (ATMR).','Modal / ATMR × 100%','%','MAX','Financial','SO-F01'),
('banking','BOPO','Beban Operasional/Pendapatan Operasional','Efisiensi: beban operasional terhadap pendapatan operasional.','Beban Operasional / Pendapatan Operasional × 100%','%','MIN','Financial','SO-F02'),
('banking','NIM','Net Interest Margin','Pendapatan bunga bersih terhadap rata-rata aktiva produktif.','Pendapatan Bunga Bersih / Rata-rata Aktiva Produktif × 100%','%','MAX','Financial','SO-F03'),
('banking','FBI','Fee-Based Income Growth','Pertumbuhan pendapatan berbasis komisi/fee (non-bunga).','((Fee Income t − Fee Income t-1) / Fee Income t-1) × 100%','%','MAX','Financial','SO-F03'),
('banking','LOAN','Loan Growth','Pertumbuhan penyaluran kredit.','((Kredit t − Kredit t-1) / Kredit t-1) × 100%','%','MAX','Financial','SO-F01'),
('banking','TRD','Trading Income Achievement','Capaian pendapatan trading treasury terhadap target.','Realisasi Trading Income / Target × 100%','%','MAX','Financial','SO-F03'),
('banking','CASA','CASA Ratio','Rasio dana murah (giro + tabungan) terhadap total DPK.','(Giro + Tabungan) / Total DPK × 100%','%','MAX','Financial','SO-F02'),
('banking','CASB','CASA Ratio (Cabang)','Rasio CASA pada tingkat cabang.','(Giro + Tabungan Cabang) / DPK Cabang × 100%','%','MAX','Financial','SO-F02'),
('banking','DPK','DPK Growth (Cabang)','Pertumbuhan Dana Pihak Ketiga cabang.','((DPK t − DPK t-1) / DPK t-1) × 100%','%','MAX','Financial','SO-F01'),
('banking','LDR','Loan to Deposit Ratio','Rasio penyaluran kredit terhadap dana pihak ketiga (intermediasi).','Total Kredit / Total DPK × 100%','%','MAX','Financial','SO-F01'),
('banking','OER','Overhead Efficiency Ratio','Beban overhead terhadap pendapatan operasional.','Beban Overhead / Pendapatan Operasional × 100%','%','MIN','Financial','SO-F02'),
('banking','COF','Cost of Fund','Biaya dana berbunga terhadap rata-rata dana berbunga.','Beban Bunga / Rata-rata Dana Berbunga × 100%','%','MIN','Financial','SO-F02'),
('banking','YEA','Yield on Earning Assets','Imbal hasil aktiva produktif.','Pendapatan Bunga / Rata-rata Aktiva Produktif × 100%','%','MAX','Financial','SO-F03'),
('banking','PPOP','Pre-Provision Operating Profit Growth','Pertumbuhan laba operasional sebelum pencadangan.','((PPOP t − PPOP t-1) / PPOP t-1) × 100%','%','MAX','Financial','SO-F01'),
('banking','EPS','Earnings per Share Growth','Pertumbuhan laba per saham.','((EPS t − EPS t-1) / EPS t-1) × 100%','%','MAX','Financial','SO-F01'),
('banking','CCR','Cost of Credit','Biaya kredit (pencadangan) terhadap rata-rata kredit.','Biaya CKPN / Rata-rata Kredit × 100%','%','MIN','Financial','SO-F02'),
('banking','NPM','Net Profit Margin','Laba bersih terhadap total pendapatan.','Laba Bersih / Total Pendapatan × 100%','%','MAX','Financial','SO-F01'),
('banking','ASG','Asset Growth','Pertumbuhan total aset.','((Aset t − Aset t-1) / Aset t-1) × 100%','%','MAX','Financial','SO-F01'),
('banking','EQG','Equity Growth','Pertumbuhan ekuitas.','((Ekuitas t − Ekuitas t-1) / Ekuitas t-1) × 100%','%','MAX','Financial','SO-F01'),
('banking','FIR','Fee Income Ratio','Kontribusi pendapatan non-bunga terhadap total pendapatan.','Fee Income / Total Pendapatan × 100%','%','MAX','Financial','SO-F03'),
('banking','WMI','Wealth Management Income Growth','Pertumbuhan pendapatan wealth management.','((WM Income t − t-1) / t-1) × 100%','%','MAX','Financial','SO-F03'),
('banking','BAI','Bancassurance Income Growth','Pertumbuhan pendapatan bancassurance.','((Banca Income t − t-1) / t-1) × 100%','%','MAX','Financial','SO-F03'),
('banking','CIRT','Cost-to-Income (Target)','Capaian rasio biaya-pendapatan terhadap target ≤40%.','BOPO Aktual vs Target ≤ 40%','%','MIN','Financial','SO-F02'),
-- ===== CUSTOMER =====
('banking','NPS','Net Promoter Score','Selisih promoter dan detractor dari survei loyalitas nasabah.','% Promoter − % Detractor','poin','MAX','Customer','SO-C02'),
('banking','DAU','Digital Active Users Growth','Pertumbuhan jumlah pengguna aktif digital.','((DAU bulan ini − bulan lalu) / bulan lalu) × 100%','%','MAX','Customer','SO-C03'),
('banking','DTR','Digital Transaction Ratio','Proporsi transaksi via kanal digital terhadap total transaksi.','Transaksi Digital / Total Transaksi × 100%','%','MAX','Customer','SO-C03'),
('banking','MAU','Monthly Active Users Growth','Pertumbuhan pengguna aktif bulanan kanal digital.','((MAU t − MAU t-1) / MAU t-1) × 100%','%','MAX','Customer','SO-C03'),
('banking','MBU','Mobile Banking Users Growth','Pertumbuhan pengguna mobile banking.','((MB Users t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C03'),
('banking','IBU','Internet Banking Users Growth','Pertumbuhan pengguna internet banking.','((IB Users t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C03'),
('banking','QRIS','QRIS Transaction Growth','Pertumbuhan volume transaksi QRIS.','((QRIS Trx t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C03'),
('banking','ETR','E-Channel Transaction Ratio','Proporsi transaksi e-channel terhadap total.','Transaksi E-Channel / Total Transaksi × 100%','%','MAX','Customer','SO-C03'),
('banking','CSAT','Customer Satisfaction Index','Indeks kepuasan nasabah dari survei.','Skor rata-rata survei kepuasan (skala 0–100)','%','MAX','Customer','SO-C02'),
('banking','CES','Customer Effort Score','Tingkat usaha nasabah menyelesaikan transaksi (makin rendah makin baik).','Skor rata-rata survei effort (skala 0–100)','poin','MIN','Customer','SO-C02'),
('banking','CHURN','Customer Churn Rate','Tingkat nasabah berhenti aktif.','Nasabah Churn / Total Nasabah × 100%','%','MIN','Customer','SO-C02'),
('banking','CRR','Customer Retention Rate','Tingkat retensi nasabah.','Nasabah Bertahan / Nasabah Awal × 100%','%','MAX','Customer','SO-C02'),
('banking','CLV','Customer Lifetime Value Growth','Pertumbuhan nilai seumur hidup nasabah.','((CLV t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C02'),
('banking','NCA','New Customer Acquisition Growth','Pertumbuhan akuisisi nasabah baru.','((Nasabah Baru t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C01'),
('banking','PRIM','Primary Account Ratio','Proporsi rekening yang menjadi rekening utama nasabah.','Rekening Utama / Total Rekening × 100%','%','MAX','Customer','SO-C01'),
('banking','XSELL','Cross-Sell Ratio','Rata-rata jumlah produk per nasabah.','Total Produk Dimiliki / Total Nasabah','produk','MAX','Customer','SO-C01'),
('banking','WALL','Wallet Share','Pangsa dompet nasabah pada bank.','Saldo di Bank / Total Aset Keuangan Nasabah × 100%','%','MAX','Customer','SO-C01'),
('banking','ONB','Digital Onboarding Completion','Tingkat penyelesaian onboarding digital.','Onboarding Selesai / Onboarding Dimulai × 100%','%','MAX','Customer','SO-C03'),
('banking','CRES','Complaint Resolution Rate','Tingkat penyelesaian keluhan nasabah.','Keluhan Selesai / Total Keluhan × 100%','%','MAX','Customer','SO-C02'),
('banking','CTAT','Complaint Resolution TAT','Waktu rata-rata penyelesaian keluhan.','Rata-rata hari penyelesaian keluhan','hari','MIN','Customer','SO-C02'),
('banking','FCR','First Contact Resolution','Keluhan selesai pada kontak pertama.','Selesai Kontak Pertama / Total Keluhan × 100%','%','MAX','Customer','SO-C02'),
('banking','PAYR','Payroll Account Acquisition','Pertumbuhan akuisisi rekening payroll.','((Rek Payroll t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C01'),
('banking','MERCH','Merchant Acquisition Growth','Pertumbuhan akuisisi merchant.','((Merchant t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C03'),
('banking','ADC','Active Deposit Customer Growth','Pertumbuhan nasabah simpanan aktif.','((Nasabah Aktif t − t-1) / t-1) × 100%','%','MAX','Customer','SO-C01'),
('banking','REFR','Referral Rate','Tingkat nasabah baru dari referral.','Nasabah dari Referral / Total Nasabah Baru × 100%','%','MAX','Customer','SO-C01'),
-- ===== INTERNAL PROCESS =====
('banking','NPLG','NPL Gross','Rasio kredit bermasalah bruto bank-wide.','Kredit NPL / Total Kredit × 100%','%','MIN','Internal Process','SO-I01'),
('banking','NPLB','NPL (Cabang)','NPL pada tingkat cabang.','NPL Cabang / Total Kredit Cabang × 100%','%','MIN','Internal Process','SO-I01'),
('banking','NPLC','NPL Consumer','NPL segmen consumer.','NPL Consumer / Total Kredit Consumer × 100%','%','MIN','Internal Process','SO-I01'),
('banking','NPLK','NPL Corporate','NPL segmen corporate.','NPL Corporate / Total Kredit Corporate × 100%','%','MIN','Internal Process','SO-I01'),
('banking','COV','Coverage Ratio (NPL)','Pencadangan (CKPN) terhadap kredit bermasalah.','CKPN / Kredit NPL × 100%','%','MAX','Internal Process','SO-I01'),
('banking','LCR','Liquidity Coverage Ratio','Aset likuid berkualitas tinggi terhadap arus kas keluar bersih 30 hari.','HQLA / Net Cash Outflow 30 hari × 100%','%','MAX','Internal Process','SO-I01'),
('banking','UP','Core Banking Uptime','Ketersediaan sistem core banking.','Waktu Operasional Normal / Total Waktu × 100%','%','MAX','Internal Process','SO-I03'),
('banking','TAT','Loan Processing TAT','Waktu proses kredit dari pengajuan hingga pencairan.','Rata-rata (tanggal cair − tanggal pengajuan) dalam hari','hari','MIN','Internal Process','SO-I02'),
('banking','NPLN','NPL Net','Rasio kredit bermasalah neto setelah pencadangan.','(NPL − CKPN) / Total Kredit × 100%','%','MIN','Internal Process','SO-I01'),
('banking','RWAD','RWA Density','Kepadatan ATMR terhadap total aset (efisiensi modal).','ATMR / Total Aset × 100%','%','MIN','Internal Process','SO-I01'),
('banking','WO','Write-off Ratio','Rasio hapus buku terhadap total kredit.','Kredit Hapus Buku / Total Kredit × 100%','%','MIN','Internal Process','SO-I01'),
('banking','RECOV','Loan Recovery Rate','Tingkat pemulihan kredit hapus buku.','Recovery / Kredit Hapus Buku × 100%','%','MAX','Internal Process','SO-I01'),
('banking','RESTR','Restructured Loan Ratio','Rasio kredit restrukturisasi.','Kredit Restrukturisasi / Total Kredit × 100%','%','MIN','Internal Process','SO-I01'),
('banking','SLA','SLA Compliance','Kepatuhan terhadap Service Level Agreement layanan.','Layanan Tepat SLA / Total Layanan × 100%','%','MAX','Internal Process','SO-I02'),
('banking','STP','Straight-Through Processing Rate','Transaksi diproses otomatis tanpa intervensi manual.','Transaksi STP / Total Transaksi × 100%','%','MAX','Internal Process','SO-I02'),
('banking','AOT','Account Opening TAT','Waktu pembukaan rekening.','Rata-rata menit pembukaan rekening','menit','MIN','Internal Process','SO-I02'),
('banking','ATMU','ATM/EDC Uptime','Ketersediaan jaringan ATM/EDC.','Waktu ATM Aktif / Total Waktu × 100%','%','MAX','Internal Process','SO-I03'),
('banking','INC','Critical Incident Count','Jumlah insiden TI kritikal (makin sedikit makin baik).','Jumlah insiden severity-1 per bulan','insiden','MIN','Internal Process','SO-I03'),
('banking','MTTR','Mean Time To Recovery','Waktu rata-rata pemulihan gangguan sistem.','Total Waktu Pemulihan / Jumlah Insiden','menit','MIN','Internal Process','SO-I03'),
('banking','FRAUD','Fraud Loss Ratio','Kerugian fraud terhadap volume transaksi.','Kerugian Fraud / Volume Transaksi × 100%','%','MIN','Internal Process','SO-I01'),
('banking','AML','AML Alert Clearance Rate','Tingkat penyelesaian alert anti pencucian uang.','Alert Selesai / Total Alert × 100%','%','MAX','Internal Process','SO-I01'),
('banking','AUD','Audit Finding Closure Rate','Tingkat penyelesaian temuan audit.','Temuan Ditutup / Total Temuan × 100%','%','MAX','Internal Process','SO-I01'),
('banking','API','API Availability','Ketersediaan layanan API/Open Banking.','Waktu API Tersedia / Total Waktu × 100%','%','MAX','Internal Process','SO-I03'),
('banking','BATCH','Batch Processing Success Rate','Tingkat keberhasilan proses batch harian.','Batch Sukses / Total Batch × 100%','%','MAX','Internal Process','SO-I03'),
('banking','KYCR','KYC Completion Rate','Tingkat kelengkapan data KYC nasabah.','Nasabah KYC Lengkap / Total Nasabah × 100%','%','MAX','Internal Process','SO-I02'),
-- ===== LEARNING & GROWTH =====
('banking','ENG','Employee Engagement Index','Indeks keterikatan karyawan dari survei.','Skor rata-rata survei engagement (skala 0–100)','%','MAX','Learning & Growth','SO-L01'),
('banking','CERT','Digital Skill Certification','Persentase karyawan tersertifikasi keterampilan digital.','Karyawan Tersertifikasi / Total Karyawan × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','TURN','Voluntary Turnover Rate','Tingkat pengunduran diri sukarela karyawan.','Resign Sukarela / Rata-rata Headcount × 100%','%','MIN','Learning & Growth','SO-L02'),
('banking','TRNH','Training Hours per Employee','Rata-rata jam pelatihan per karyawan.','Total Jam Pelatihan / Total Karyawan','jam','MAX','Learning & Growth','SO-L03'),
('banking','TRNC','Training Coverage','Proporsi karyawan mengikuti pelatihan.','Karyawan Dilatih / Total Karyawan × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','LEAD','Leadership Pipeline Readiness','Kesiapan kandidat kepemimpinan.','Kandidat Siap / Posisi Kunci × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','SUCC','Succession Coverage Ratio','Cakupan suksesi posisi kunci.','Posisi dengan Suksesor / Posisi Kunci × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','INTH','Internal Hire Ratio','Proporsi pengisian posisi dari internal.','Hire Internal / Total Hire × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','TTH','Time to Hire','Waktu rata-rata pengisian posisi.','Rata-rata hari (offer − requisition)','hari','MIN','Learning & Growth','SO-L03'),
('banking','ABS','Absenteeism Rate','Tingkat ketidakhadiran karyawan.','Hari Absen / Total Hari Kerja × 100%','%','MIN','Learning & Growth','SO-L02'),
('banking','ENPS','Employee Net Promoter Score','Loyalitas karyawan (promoter − detractor).','% Promoter Karyawan − % Detractor','poin','MAX','Learning & Growth','SO-L01'),
('banking','WELL','Wellbeing Index','Indeks kesejahteraan karyawan.','Skor rata-rata survei wellbeing (0–100)','%','MAX','Learning & Growth','SO-L02'),
('banking','DIV','Gender Diversity Ratio','Rasio keberagaman gender pada posisi manajerial.','Manajer Perempuan / Total Manajer × 100%','%','MAX','Learning & Growth','SO-L02'),
('banking','DATA','Data Literacy Certification','Sertifikasi literasi data karyawan.','Karyawan Bersertifikat Data / Total × 100%','%','MAX','Learning & Growth','SO-L01'),
('banking','AIPRJ','AI Use-Case Deployment','Jumlah use-case AI yang diproduksikan.','Use-case AI Live (kumulatif)','use-case','MAX','Learning & Growth','SO-L01'),
('banking','AGIL','Agile Squad Coverage','Proporsi pengembangan dijalankan oleh squad agile.','Pekerjaan via Squad Agile / Total × 100%','%','MAX','Learning & Growth','SO-L02'),
('banking','AUTO','Process Automation Coverage','Proporsi proses yang terotomasi.','Proses Terotomasi / Total Proses × 100%','%','MAX','Learning & Growth','SO-L01'),
('banking','DIGM','Digital Maturity Index','Indeks kematangan digital organisasi.','Skor maturity (0–100)','%','MAX','Learning & Growth','SO-L01'),
('banking','IDEA','Innovation Ideas Implemented','Jumlah ide inovasi yang diimplementasikan.','Ide Diimplementasi (kumulatif)','ide','MAX','Learning & Growth','SO-L01'),
('banking','HPR','High-Performer Retention','Retensi karyawan berkinerja tinggi.','HiPo Bertahan / Total HiPo × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','CMP','Competency Fulfillment Rate','Pemenuhan kompetensi terhadap profil jabatan.','Kompetensi Terpenuhi / Kompetensi Dibutuhkan × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','ELRN','E-Learning Completion Rate','Tingkat penyelesaian modul e-learning.','Modul Selesai / Modul Ditugaskan × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','MOBL','Internal Mobility Rate','Tingkat mobilitas internal karyawan.','Karyawan Pindah Internal / Total × 100%','%','MAX','Learning & Growth','SO-L03'),
('banking','SURV','Engagement Survey Participation','Tingkat partisipasi survei keterikatan.','Responden / Total Karyawan × 100%','%','MAX','Learning & Growth','SO-L01'),
('banking','CULT','Culture Health Index','Indeks kesehatan budaya organisasi.','Skor rata-rata survei budaya (0–100)','%','MAX','Learning & Growth','SO-L02')
ON CONFLICT (industry, kode_kpi) DO UPDATE SET
  nama           = EXCLUDED.nama,
  definisi       = EXCLUDED.definisi,
  formula        = EXCLUDED.formula,
  satuan         = EXCLUDED.satuan,
  polaritas      = EXCLUDED.polaritas,
  perspektif     = EXCLUDED.perspektif,
  kode_objective = EXCLUDED.kode_objective,
  updated_at     = now();

-- ============================================================================
-- ADOPSI — salin KPI dari library ke bpc_kpi_entries untuk seorang pegawai.
-- Dipanggil dari route handler (service_role). Idempotent per (employee,kode,
-- tahun,bulan): bila sudah ada, KPI itu di-skip. Menaikkan adopted_count.
-- Return: jumlah baris yang benar-benar ditambahkan.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.bpc_adopt_kpi_library(
  p_company_id  uuid,
  p_employee_id uuid,
  p_industry    text,
  p_kode_kpi    text[],
  p_tahun       integer,
  p_bulan       integer
) RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_added integer;
BEGIN
  WITH ins AS (
    INSERT INTO public.bpc_kpi_entries
      (company_id, employee_id, kode_kpi, kpi, satuan, perspektif, polaritas, tahun, bulan)
    SELECT p_company_id, p_employee_id, l.kode_kpi, l.nama, l.satuan, l.perspektif,
           l.polaritas, p_tahun, p_bulan
    FROM public.bpc_kpi_library l
    WHERE l.industry = p_industry
      AND l.is_active
      AND l.kode_kpi = ANY(p_kode_kpi)
    ON CONFLICT (employee_id, kode_kpi, tahun, bulan) DO NOTHING
    RETURNING kode_kpi
  )
  SELECT count(*) INTO v_added FROM ins;

  UPDATE public.bpc_kpi_library
     SET adopted_count = adopted_count + 1
   WHERE industry = p_industry AND kode_kpi = ANY(p_kode_kpi) AND is_active;

  RETURN v_added;
END $$;
REVOKE ALL ON FUNCTION public.bpc_adopt_kpi_library(uuid,uuid,text,text[],integer,integer) FROM anon, authenticated;
