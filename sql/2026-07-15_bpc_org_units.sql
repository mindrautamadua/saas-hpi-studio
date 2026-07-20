-- BPC P1 — struktur ORGANISASI di bawah company (org unit / divisi/dept/tim).
-- Dimiliki PENUH oleh BPC (bukan sync dari IHCMIS). CRUD oleh owner/admin company.
-- Tenant = bpc_companies.id. Hierarki = adjacency list (parent_id) + materialized
-- path (text: id.id.id) untuk query subtree murah tanpa recursive CTE.
--
-- Diterapkan ke DB LOKAL (127.0.0.1:54322). Lihat memory bpc-supabase-local-stack.
-- Setelah apply: NOTIFY pgrst, 'reload schema';

CREATE TABLE IF NOT EXISTS public.bpc_org_units (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES public.bpc_companies(id) ON DELETE CASCADE,
  parent_id   uuid REFERENCES public.bpc_org_units(id) ON DELETE RESTRICT,
  name        text NOT NULL,
  code        text,
  unit_type   text,                       -- label bebas: 'divisi'|'departemen'|'tim'|dst
  path        text NOT NULL DEFAULT '',    -- materialized path: 'rootid.childid.selfid'
  depth       int  NOT NULL DEFAULT 0,
  sort_order  int  NOT NULL DEFAULT 0,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bpc_org_units_company_idx ON public.bpc_org_units (company_id);
CREATE INDEX IF NOT EXISTS bpc_org_units_parent_idx  ON public.bpc_org_units (parent_id);
-- Query subtree: WHERE path LIKE 'prefix.%' — butuh pattern-ops index.
CREATE INDEX IF NOT EXISTS bpc_org_units_path_idx ON public.bpc_org_units (path text_pattern_ops);
-- Nama unik di antara saudara (sibling) dalam satu company. NULL parent = root.
CREATE UNIQUE INDEX IF NOT EXISTS bpc_org_units_sibling_name_idx
  ON public.bpc_org_units (company_id, COALESCE(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));

-- ── Kunci akses ke server (service_role) saja — konsisten dgn tabel bpc_* lain.
ALTER TABLE public.bpc_org_units ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_org_units FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_org_units_service ON public.bpc_org_units;
CREATE POLICY bpc_org_units_service ON public.bpc_org_units
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ── Invariant hierarki dijaga di DB (bukan hanya di route):
--    1. parent harus company yang sama
--    2. tidak boleh memindah unit ke dalam subtree-nya sendiri (cegah siklus)
--    3. path/depth dihitung dari parent; perubahan di-cascade ke seluruh keturunan.
CREATE OR REPLACE FUNCTION public.bpc_org_units_set_path()
 RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  parent_path    text;
  parent_company uuid;
BEGIN
  NEW.updated_at := now();
  -- Hanya (re)hitung path saat INSERT atau saat parent_id berubah.
  IF TG_OP = 'INSERT' OR NEW.parent_id IS DISTINCT FROM OLD.parent_id THEN
    IF NEW.parent_id IS NULL THEN
      NEW.path  := NEW.id::text;
      NEW.depth := 0;
    ELSE
      SELECT path, company_id INTO parent_path, parent_company
        FROM public.bpc_org_units WHERE id = NEW.parent_id;
      IF parent_path IS NULL THEN
        RAISE EXCEPTION 'Parent tidak ditemukan';
      END IF;
      IF parent_company <> NEW.company_id THEN
        RAISE EXCEPTION 'Parent harus company yang sama';
      END IF;
      -- Siklus: NEW.id tidak boleh muncul di path parent (parent ada di subtree sendiri).
      IF NEW.id = NEW.parent_id
         OR ('.' || parent_path || '.') LIKE ('%.' || NEW.id::text || '.%') THEN
        RAISE EXCEPTION 'Tidak boleh memindahkan unit ke dalam subtree-nya sendiri';
      END IF;
      NEW.path  := parent_path || '.' || NEW.id::text;
      NEW.depth := array_length(string_to_array(NEW.path, '.'), 1) - 1;
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_bpc_org_units_set_path ON public.bpc_org_units;
CREATE TRIGGER trg_bpc_org_units_set_path
  BEFORE INSERT OR UPDATE ON public.bpc_org_units
  FOR EACH ROW EXECUTE FUNCTION public.bpc_org_units_set_path();

-- Cascade path/depth ke keturunan HANYA saat parent unit yang dipindah berubah.
-- Keturunan di-update dengan parent_id tak berubah → trigger set_path di atas
-- melewati recompute, dan trigger cascade ini tak fire lagi (tak ada rekursi).
CREATE OR REPLACE FUNCTION public.bpc_org_units_cascade_path()
 RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.path IS DISTINCT FROM OLD.path THEN
    UPDATE public.bpc_org_units
       SET path  = NEW.path || substring(path FROM length(OLD.path) + 1),
           depth = depth + (NEW.depth - OLD.depth)
     WHERE path LIKE OLD.path || '.%';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_bpc_org_units_cascade_path ON public.bpc_org_units;
CREATE TRIGGER trg_bpc_org_units_cascade_path
  AFTER UPDATE OF parent_id ON public.bpc_org_units
  FOR EACH ROW EXECUTE FUNCTION public.bpc_org_units_cascade_path();
