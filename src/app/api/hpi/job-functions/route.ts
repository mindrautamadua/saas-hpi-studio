import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Daftar job function (label employee_talent) yang punya KPI, untuk sebuah company. */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_job_functions", { p_company_id: companyId });
    if (error) throw error;
    return Response.json({ jobFunctions: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat job function." }, { status: 500 });
  }
}
