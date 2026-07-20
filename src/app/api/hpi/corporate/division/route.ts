import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Drill-down: detail KPI sebuah divisi (opsional filter perspektif) untuk company aktif. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const divisi = url.searchParams.get("divisi");
  const perspektif = url.searchParams.get("perspektif");
  if (!divisi) return Response.json({ error: "divisi wajib." }, { status: 400 });

  const gate = await requireCompany(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_division_kpis", {
      p_company_id: gate.auth.companyId,
      p_divisi: divisi,
      p_perspektif: perspektif || null,
    });
    if (error) throw error;
    return Response.json({ kpis: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat detail KPI." }, { status: 500 });
  }
}
