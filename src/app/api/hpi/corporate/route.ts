import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Agregasi kesehatan KPI level entitas (corporate dashboard) untuk company aktif/terpilih. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const gate = await requireCompany(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;

  const year = Number(url.searchParams.get("year"));
  const month = Number(url.searchParams.get("month"));

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_corporate_kpi", {
      p_company_id: gate.auth.companyId,
      p_year: Number.isFinite(year) && year > 0 ? year : null,
      p_month: Number.isFinite(month) && month > 0 ? month : null,
    });
    if (error) throw error;
    return Response.json({ corporate: data ?? null });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat data corporate." }, { status: 500 });
  }
}
