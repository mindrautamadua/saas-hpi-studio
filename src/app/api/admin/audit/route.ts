import { getServiceClient } from "@/lib/supabase";
import { getSessionContext, requireCompanyAdmin } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET — audit log. Super-admin: semua (opsional filter ?companyId). Owner/admin:
 * hanya perusahaan aktif/diminta (wajib admin company tsb).
 */
export async function GET(request: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return Response.json({ error: "Belum login." }, { status: 401 });
  const companyId = new URL(request.url).searchParams.get("companyId");

  const sb = getServiceClient();
  let q = sb.from("bpc_audit_log").select("*").order("created_at", { ascending: false }).limit(300);

  if (ctx.isSuperAdmin) {
    if (companyId) q = q.eq("company_id", companyId);
  } else {
    const gate = await requireCompanyAdmin(companyId);
    if (!gate.ok) return gate.response;
    q = q.eq("company_id", gate.auth.companyId);
  }

  try {
    const { data, error } = await q;
    if (error) throw error;
    return Response.json({ logs: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat audit log." }, { status: 500 });
  }
}
