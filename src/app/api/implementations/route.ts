import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ImplStatus = "not_started" | "in_progress" | "done" | "cancelled";

/** GET — engagement (company aktif) yang punya >=1 solusi terpilih + ringkasan progres. */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;
  try {
    const sb = getServiceClient();
    // Engagement company aktif dulu — batasi solusi ke engagement tsb (tenant scope).
    const { data: engs, error: e1 } = await sb
      .from("bpc_engagements").select("*").eq("company_id", companyId)
      .order("updated_at", { ascending: false });
    if (e1) throw e1;
    const engList = engs ?? [];
    const engIds = engList.map((e) => e.id as string);
    if (engIds.length === 0) return Response.json({ implementations: [] });

    const { data: sols, error: e2 } = await sb
      .from("bpc_solutions").select("engagement_id, impl_status, progress")
      .eq("is_selected", true).in("engagement_id", engIds);
    if (e2) throw e2;

    const byEng = new Map<string, { total: number; done: number; inProgress: number; sum: number }>();
    for (const s of (sols ?? []) as { engagement_id: string; impl_status: ImplStatus; progress: number }[]) {
      const g = byEng.get(s.engagement_id) ?? { total: 0, done: 0, inProgress: 0, sum: 0 };
      g.total++; g.sum += s.progress ?? 0;
      if (s.impl_status === "done") g.done++;
      else if (s.impl_status === "in_progress") g.inProgress++;
      byEng.set(s.engagement_id, g);
    }

    const implementations = engList
      .filter((e) => byEng.has(e.id as string))
      .map((e) => {
        const g = byEng.get(e.id as string)!;
        return { engagement: e, total: g.total, done: g.done, inProgress: g.inProgress, avgProgress: g.total ? Math.round(g.sum / g.total) : 0 };
      });
    return Response.json({ implementations });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat implementasi." }, { status: 500 });
  }
}
