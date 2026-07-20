-- Status onboarding (user journey) per user. NULL = belum menyatakan paham →
-- panduan tampil tiap login. Diisi timestamp saat user menekan "Saya sudah mengerti".
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS onboarded_at timestamptz;
