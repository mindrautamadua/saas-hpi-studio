-- BPC P2 — audit log: catat aksi mutasi admin (siapa, kapan, apa).
-- company_id NULL = aksi level platform (mis. buat perusahaan). Server-only.
CREATE TABLE IF NOT EXISTS public.bpc_audit_log (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    uuid,
  actor_user_id uuid,
  actor_name    text,
  action        text NOT NULL,          -- mis. 'company.create', 'member.role', 'employee.import'
  entity        text NOT NULL,          -- mis. 'company', 'member', 'employee'
  entity_id     text,
  summary       text NOT NULL,          -- ringkasan human-readable
  metadata      jsonb,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bpc_audit_log_company_idx ON public.bpc_audit_log (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS bpc_audit_log_created_idx ON public.bpc_audit_log (created_at DESC);

ALTER TABLE public.bpc_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bpc_audit_log FROM anon, authenticated;
DROP POLICY IF EXISTS bpc_audit_log_service ON public.bpc_audit_log;
CREATE POLICY bpc_audit_log_service ON public.bpc_audit_log
  FOR ALL TO service_role USING (true) WITH CHECK (true);
