import { getServiceClient } from "@/lib/supabase";
import { requireEngagement, canWrite } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — daftar solusi untuk engagement. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("bpc_solutions")
      .select("*")
      .eq("engagement_id", id)
      .order("sort", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw error;
    return Response.json({ solutions: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat solusi." }, { status: 500 });
  }
}

/** POST — buat solusi baru. engagement_id dipaksa dari route. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh menambah solusi." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const { id: _id, engagement_id: _eng, created_at: _c, updated_at: _u, ...rest } = body;
  void _id; void _eng; void _c; void _u;

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.from("bpc_solutions").insert({ ...rest, engagement_id: id }).select("*").single();
    if (error) throw error;
    return Response.json({ solution: data });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal membuat solusi." }, { status: 500 });
  }
}
