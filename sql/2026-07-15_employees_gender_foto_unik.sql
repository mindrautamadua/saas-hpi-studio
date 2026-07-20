-- BPC — Pegawai: tambah jenis kelamin + foto, dan buat NAMA UNIK.
-- ----------------------------------------------------------------------------
-- Masalah: data demo punya 200 pegawai tapi nama banyak yang dobel, serta belum
-- ada jenis kelamin / foto. Solusi:
--   1) Tambah kolom jenis_kelamin ('L'/'P') dan foto_url.
--   2) Regenerasi nama secara DETERMINISTIK & bijektif → dijamin unik:
--      nama = <nama_depan[gender]> + ' ' + <nama_belakang>, indeks dipecah
--      basis-N dari sequence per-gender (tak ada pasangan berulang).
--   3) foto_url = potret sesuai jenis kelamin (randomuser.me portraits).
--
-- Aman: bpc_kpi_entries terhubung via employee_id (uuid), bukan nama.
-- Idempotent untuk kolom; blok UPDATE menormalkan ulang tiap dijalankan.

ALTER TABLE public.bpc_employees
  ADD COLUMN IF NOT EXISTS jenis_kelamin text,
  ADD COLUMN IF NOT EXISTS foto_url      text;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bpc_employees_jk_check') THEN
    ALTER TABLE public.bpc_employees
      ADD CONSTRAINT bpc_employees_jk_check CHECK (jenis_kelamin IN ('L','P'));
  END IF;
END $$;

WITH pool AS (
  SELECT
    ARRAY['Andi','Budi','Cahyo','Dedi','Eko','Fajar','Gilang','Hendra','Irfan','Joko','Krisna','Lukman'] AS m_first,
    ARRAY['Ayu','Bunga','Citra','Dewi','Elok','Fitri','Gita','Hana','Indah','Jasmine','Kirana','Laras']    AS f_first,
    ARRAY['Santoso','Pratama','Wijaya','Kusuma','Nugroho','Hidayat','Saputra','Permana','Mahendra',
          'Lesmana','Purnama','Kurniawan','Prasetyo','Wibowo','Setiawan','Halim','Utomo','Ramadhan']       AS surn
),
numbered AS (
  SELECT id, row_number() OVER (ORDER BY nik, id) AS rn
  FROM public.bpc_employees
),
assigned AS (
  SELECT
    id,
    -- selang-seling L/P → rasio 50:50
    CASE WHEN rn % 2 = 1 THEN 'L' ELSE 'P' END AS jk,
    -- nomor urut dalam gender-nya: rn 1&2 -> 1, 3&4 -> 2, dst.
    ((rn + 1) / 2)::int AS seq
  FROM numbered
)
UPDATE public.bpc_employees e
SET
  jenis_kelamin = a.jk,
  nama = (
    CASE a.jk
      WHEN 'L' THEN p.m_first[((a.seq - 1) % 12) + 1]
      ELSE          p.f_first[((a.seq - 1) % 12) + 1]
    END
  ) || ' ' || p.surn[((a.seq - 1) / 12) + 1],
  foto_url =
    'https://randomuser.me/api/portraits/'
    || CASE a.jk WHEN 'L' THEN 'men' ELSE 'women' END
    || '/' || ((a.seq - 1) % 100)::text || '.jpg',
  updated_at = now()
FROM assigned a, pool p
WHERE e.id = a.id;
