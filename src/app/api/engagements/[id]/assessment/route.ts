import { getServiceClient } from "@/lib/supabase";
import { requireEngagement, canWrite } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — assessment konsolidasi konsultan terbaru (participant_id null). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("bpc_rca_assessments")
      .select("*")
      .eq("engagement_id", id)
      .is("participant_id", null)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return Response.json({ assessment: data ?? null });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat assessment." }, { status: 500 });
  }
}

/** PUT — upsert assessment konsolidasi. Body: { existingId?, ...patch }. */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh menyimpan assessment." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const existingId = (body.existingId as string | null) ?? null;
  const { existingId: _e, id: _id, engagement_id: _eng, created_at: _c, updated_at: _u, ...patch } = body;
  void _e; void _id; void _eng; void _c; void _u;

  try {
    const sb = getServiceClient();
    if (existingId) {
      const { data, error } = await sb
        .from("bpc_rca_assessments")
        .update(patch)
        .eq("id", existingId)
        .eq("engagement_id", id)
        .select("*")
        .single();
      if (error) throw error;
      return Response.json({ assessment: data });
    }
    const { data, error } = await sb
      .from("bpc_rca_assessments")
      .insert({ engagement_id: id, ...patch })
      .select("*")
      .single();
    if (error) throw error;
    return Response.json({ assessment: data });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menyimpan assessment." }, { status: 500 });
  }
}
