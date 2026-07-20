/**
 * Audit log — catat aksi mutasi admin. Dipanggil dari Route Handler setelah
 * operasi berhasil. Fire-and-forget: kegagalan mencatat TIDAK menggagalkan
 * operasi utama (di-swallow).
 */
import { getServiceClient } from "./supabase";
import type { AuthUser } from "./authServer";

export interface AuditEntry {
  companyId?: string | null;
  actor?: AuthUser | null;
  action: string;   // 'company.create', 'member.role', 'employee.import', …
  entity: string;   // 'company' | 'member' | 'user' | 'employee' | 'kpi' | …
  entityId?: string | null;
  summary: string;  // ringkasan human-readable
  metadata?: unknown;
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    const sb = getServiceClient();
    await sb.from("bpc_audit_log").insert({
      company_id: entry.companyId ?? null,
      actor_user_id: entry.actor?.id ?? null,
      actor_name: entry.actor?.nama ?? entry.actor?.username ?? null,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId ?? null,
      summary: entry.summary,
      metadata: entry.metadata ?? null,
    });
  } catch {
    // sengaja diabaikan — audit tak boleh menggagalkan operasi utama
  }
}
