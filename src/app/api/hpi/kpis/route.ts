import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** KPI terkait sebuah job function, dapat di-scope ke subset divisi (param `divisions` comma-separated). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jobFunction = url.searchParams.get("jobFunction");
  const divisionsParam = url.searchParams.get("divisions");
  const tahunParam = url.searchParams.get("tahun");
  if (!jobFunction) return Response.json({ error: "jobFunction wajib." }, { status: 400 });
  const gate = await requireCompany(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;

  const divisions = divisionsParam
    ? divisionsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : null;
  // Tahun opsional — bila tak dikirim/invalid, RPC memakai tahun terbaru (p_tahun NULL).
  const tahun = tahunParam && /^\d{4}$/.test(tahunParam) ? Number(tahunParam) : null;

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_job_function_kpis", {
      p_company_id: companyId,
      p_job_function: jobFunction,
      p_divisions: divisions && divisions.length ? divisions : null,
      p_tahun: tahun,
    });
    if (error) throw error;
    return Response.json({ kpis: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat KPI." }, { status: 500 });
  }
}
