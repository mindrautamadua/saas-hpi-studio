import { getServiceClient } from "@/lib/supabase";
import { requireEngagement, canWrite } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SelectedSolution { factorKey: string; solution: string; detail?: string; source?: "ai" | "manual" }

/**
 * POST — seed bpc_solutions dari selected_solutions di assessment konsolidasi,
 * hanya untuk yang belum ada (dedup by name). Mengembalikan seluruh solusi.
 */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh seed solusi." }, { status: 403 });

  try {
    const sb = getServiceClient();
    const { data: existing, error: e1 } = await sb
      .from("bpc_solutions").select("*").eq("engagement_id", id)
      .order("sort", { ascending: true }).order("created_at", { ascending: true });
    if (e1) throw e1;

    const { data: assessment } = await sb
      .from("bpc_rca_assessments").select("selected_solutions")
      .eq("engagement_id", id).is("participant_id", null)
      .order("updated_at", { ascending: false }).limit(1).maybeSingle();

    const picks = (assessment?.selected_solutions ?? []) as SelectedSolution[];
    const existingRows = existing ?? [];
    const existingNames = new Set(existingRows.map((s) => (s.name as string).toLowerCase()));
    const toAdd = picks.filter((p) => !existingNames.has(p.solution.toLowerCase()));
    if (toAdd.length === 0) return Response.json({ solutions: existingRows });

    const rows = toAdd.map((p, i) => ({
      engagement_id: id, factor_key: p.factorKey, name: p.solution, detail: p.detail ?? null,
      source: p.source === "manual" ? "manual" : "ai", sort: existingRows.length + i,
    }));
    const { data: inserted, error: e2 } = await sb.from("bpc_solutions").insert(rows).select("*");
    if (e2) throw e2;
    return Response.json({ solutions: [...existingRows, ...(inserted ?? [])] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal seed solusi." }, { status: 500 });
  }
}
