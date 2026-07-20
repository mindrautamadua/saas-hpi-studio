import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Solusi terpilih (dengan estimasi biaya/manfaat) lintas engagement untuk company aktif — sumber ROI Cost-Impact Analysis. */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;

  try {
    const sb = getServiceClient();
    const { data: engs, error: e1 } = await sb
      .from("bpc_engagements")
      .select("id, title, code, status, job_functions")
      .eq("company_id", gate.auth.companyId);
    if (e1) throw e1;

    const engMap = new Map((engs ?? []).map((e) => [e.id as string, e]));
    if (engMap.size === 0) return Response.json({ items: [] });

    const { data: sols, error: e2 } = await sb
      .from("bpc_solutions")
      .select("id, engagement_id, name, factor_key, score_impact, cost_idr, benefit_idr, is_selected, impl_status, progress")
      .in("engagement_id", [...engMap.keys()])
      .eq("is_selected", true);
    if (e2) throw e2;

    const items = (sols ?? []).map((s) => {
      const eng = engMap.get(s.engagement_id as string);
      return {
        id: s.id, name: s.name, factor_key: s.factor_key,
        score_impact: s.score_impact, cost_idr: s.cost_idr, benefit_idr: s.benefit_idr,
        impl_status: s.impl_status, progress: s.progress,
        engagement_id: s.engagement_id,
        engagement_title: eng?.title ?? "—",
        engagement_code: eng?.code ?? null,
        job_function: (eng?.job_functions as string[] | null)?.[0] ?? null,
      };
    });

    return Response.json({ items });
  } catch (e) {
    const msg = (e as { message?: string })?.message ?? "Gagal memuat data cost-impact.";
    return Response.json({ error: msg }, { status: 500 });
  }
}
