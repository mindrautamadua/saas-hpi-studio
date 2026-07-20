-- BPC P3 — scope engagement ke org unit (opsional).
-- engagements.org_unit_id → bpc_org_units.id. NULL = company-wide.
-- ON DELETE SET NULL: menghapus unit tidak menghapus engagement, hanya melepas scope.
--
-- Diterapkan ke DB LOKAL (127.0.0.1:54322). Setelah apply: NOTIFY pgrst, 'reload schema';

ALTER TABLE public.bpc_engagements
  ADD COLUMN IF NOT EXISTS org_unit_id uuid
  REFERENCES public.bpc_org_units(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS bpc_engagements_org_unit_idx
  ON public.bpc_engagements (org_unit_id);
