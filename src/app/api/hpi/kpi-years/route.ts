import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Daftar tahun data KPI yang tersedia untuk sebuah company (untuk pemilih tahun analisa). */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_kpi_years", { p_company_id: gate.auth.companyId });
    if (error) throw error;
    const years = (data ?? []).map((r: { tahun: number }) => r.tahun);
    return Response.json({ years });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat tahun data." }, { status: 500 });
  }
}
