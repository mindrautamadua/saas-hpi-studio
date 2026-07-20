import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Divisi (lintas) dalam satu job function — untuk multi-select scope engagement. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jobFunction = url.searchParams.get("jobFunction");
  if (!jobFunction) return Response.json({ error: "jobFunction wajib." }, { status: 400 });
  const gate = await requireCompany(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_divisions", {
      p_company_id: companyId,
      p_job_function: jobFunction,
    });
    if (error) throw error;
    return Response.json({ divisions: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat divisi." }, { status: 500 });
  }
}
