import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cap = (n: number) => Math.min(100, Math.max(0, n));

interface SnapKpi { kode_kpi: string; achievement: number | null }
interface Snapshot { jobFunction?: string; divisions?: string[]; meta?: { avgAchievement?: number }; kpis?: SnapKpi[] }

/**
 * Portofolio Hasil — untuk tiap engagement, bandingkan baseline (snapshot saat dibuat)
 * dengan capaian KPI TERKINI (RPC job-function) untuk himpunan KPI yang sama, lalu
 * lampirkan agregasi solusi (biaya/manfaat/progress). Membuktikan dampak intervensi.
 */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;

  try {
    const sb = getServiceClient();
    const { data: engs, error: e1 } = await sb
      .from("bpc_engagements")
      .select("id, code, title, status, job_functions, kpi_snapshot, created_at, finalized_at")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    if (e1) throw e1;
    if (!engs || engs.length === 0) return Response.json({ items: [] });

    const { data: sols, error: e2 } = await sb
      .from("bpc_solutions")
      .select("engagement_id, cost_idr, benefit_idr, progress, impl_status, is_selected")
      .in("engagement_id", engs.map((e) => e.id as string))
      .eq("is_selected", true);
    if (e2) throw e2;
    const solByEng = new Map<string, typeof sols>();
    for (const s of sols ?? []) {
      const k = s.engagement_id as string;
      if (!solByEng.has(k)) solByEng.set(k, []);
      solByEng.get(k)!.push(s);
    }

    const items = await Promise.all(engs.map(async (e) => {
      const snap = (e.kpi_snapshot ?? null) as Snapshot | null;
      const engSols = solByEng.get(e.id as string) ?? [];
      const cost = engSols.reduce((a, s) => a + (s.cost_idr ?? 0), 0);
      const benefit = engSols.reduce((a, s) => a + (s.benefit_idr ?? 0), 0);
      const solBase = {
        solutions: engSols.length,
        done: engSols.filter((s) => s.impl_status === "done").length,
        progress: engSols.length ? Math.round(engSols.reduce((a, s) => a + (s.progress ?? 0), 0) / engSols.length) : 0,
        cost, benefit, roi: cost > 0 && benefit > 0 ? Math.round((benefit / cost) * 10) / 10 : null,
      };

      // Tanpa snapshot → tak bisa hitung dampak KPI.
      if (!snap?.jobFunction || !snap.kpis?.length) {
        return { id: e.id, code: e.code, title: e.title, status: e.status, job_function: (e.job_functions as string[] | null)?.[0] ?? snap?.jobFunction ?? null,
          baseline: null, current: null, delta: null, kpi_total: 0, kpi_improved: 0, has_impact: false, ...solBase };
      }

      // Capaian terkini untuk himpunan KPI yang sama.
      const { data: cur } = await sb.rpc("bpc_own_job_function_kpis", {
        p_company_id: companyId,
        p_job_function: snap.jobFunction,
        p_divisions: snap.divisions && snap.divisions.length ? snap.divisions : null,
      });
      const curMap = new Map<string, number>();
      for (const r of (cur ?? []) as { kode_kpi: string; achievement: number | null }[]) {
        if (r.achievement != null) curMap.set(r.kode_kpi, cap(Number(r.achievement)));
      }

      const pairs = snap.kpis
        .filter((k) => k.achievement != null && curMap.has(k.kode_kpi))
        .map((k) => ({ before: cap(Number(k.achievement)), after: curMap.get(k.kode_kpi)! }));
      const baseline = pairs.length ? Math.round((pairs.reduce((a, p) => a + p.before, 0) / pairs.length) * 10) / 10 : null;
      const current = pairs.length ? Math.round((pairs.reduce((a, p) => a + p.after, 0) / pairs.length) * 10) / 10 : null;
      const delta = baseline != null && current != null ? Math.round((current - baseline) * 10) / 10 : null;
      const improved = pairs.filter((p) => p.after > p.before).length;

      return { id: e.id, code: e.code, title: e.title, status: e.status, job_function: snap.jobFunction,
        baseline, current, delta, kpi_total: pairs.length, kpi_improved: improved, has_impact: pairs.length > 0, ...solBase };
    }));

    return Response.json({ items });
  } catch (e) {
    const msg = (e as { message?: string })?.message ?? "Gagal memuat portofolio hasil.";
    return Response.json({ error: msg }, { status: 500 });
  }
}
