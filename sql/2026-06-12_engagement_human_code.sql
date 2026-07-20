-- Human-readable ID untuk engagement: ENG-<tahun>-<urut 3 digit>, nomor urut
-- reset tiap tahun (mis. ENG-2026-001). Auto-generate via trigger BEFORE INSERT.

ALTER TABLE public.bpc_engagements ADD COLUMN IF NOT EXISTS code text;

-- Generator: hitung nomor urut berikutnya untuk tahun created_at.
CREATE OR REPLACE FUNCTION public.bpc_engagement_code()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  yr      text := to_char(coalesce(NEW.created_at, now()), 'YYYY');
  nextnum integer;
BEGIN
  IF NEW.code IS NOT NULL AND NEW.code <> '' THEN
    RETURN NEW;
  END IF;
  -- Serialkan per-tahun agar nomor tidak bentrok pada insert bersamaan.
  PERFORM pg_advisory_xact_lock(hashtext('bpc_engagement_code_' || yr));
  SELECT coalesce(max((substring(code from 'ENG-' || yr || '-([0-9]+)$'))::int), 0) + 1
    INTO nextnum
    FROM public.bpc_engagements
   WHERE code LIKE 'ENG-' || yr || '-%';
  NEW.code := 'ENG-' || yr || '-' || lpad(nextnum::text, 3, '0');
  RETURN NEW;
END
$function$;

DROP TRIGGER IF EXISTS trg_bpc_engagement_code ON public.bpc_engagements;
CREATE TRIGGER trg_bpc_engagement_code
  BEFORE INSERT ON public.bpc_engagements
  FOR EACH ROW EXECUTE FUNCTION public.bpc_engagement_code();

-- Backfill engagement lama (urut per-tahun berdasarkan created_at).
WITH ordered AS (
  SELECT id,
         to_char(created_at, 'YYYY') AS yr,
         row_number() OVER (PARTITION BY to_char(created_at, 'YYYY') ORDER BY created_at, id) AS rn
  FROM public.bpc_engagements
  WHERE code IS NULL OR code = ''
)
UPDATE public.bpc_engagements e
   SET code = 'ENG-' || o.yr || '-' || lpad(o.rn::text, 3, '0')
  FROM ordered o
 WHERE e.id = o.id;

-- Unik agar tidak ada kode kembar.
CREATE UNIQUE INDEX IF NOT EXISTS bpc_engagements_code_key ON public.bpc_engagements (code);
