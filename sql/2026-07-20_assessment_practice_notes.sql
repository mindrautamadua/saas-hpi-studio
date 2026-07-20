-- Pisahkan "praktik kerja positif" (cara kerja pada KPI yang tercapai) dari
-- narasi gejala/observasi. Agregasi isian karyawan memisah keduanya: gejala →
-- context_notes, praktik positif → practice_notes. practice_notes dipakai AI
-- untuk goodPractices (praktik baik yang perlu distandarkan).

ALTER TABLE public.bpc_rca_assessments
  ADD COLUMN IF NOT EXISTS practice_notes text;
