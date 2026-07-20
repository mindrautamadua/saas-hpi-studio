import { getServiceClient } from "@/lib/supabase";
import { requireEngagement, canWrite } from "@/lib/authServer";
import { recordImplementationUpdate } from "@/lib/implUpdates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Muat solusi → engagement_id, lalu verifikasi akses company via engagement. */
async function gateSolution(solutionId: string) {
  const sb = getServiceClient();
  const { data: sol } = await sb.from("bpc_solutions").select("id, engagement_id").eq("id", solutionId).maybeSingle();
  if (!sol) return { ok: false as const, response: Response.json({ error: "Solusi tidak ditemukan." }, { status: 404 }) };
  const gate = await requireEngagement(sol.engagement_id as string);
  if (!gate.ok) return gate;
  return { ok: true as const, auth: gate.auth, engagementId: sol.engagement_id as string };
}

/** Kolom tracking implementasi yang perubahannya direkam ke riwayat. */
const TRACK_KEYS = ["impl_status", "progress", "work_change", "actual_result", "eval_note"] as const;

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await gateSolution(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh mengubah solusi." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const { id: _id, engagement_id: _eng, created_at: _c, updated_at: _u, ...patch } = body;
  void _id; void _eng; void _c; void _u;

  try {
    const sb = getServiceClient();

    // Snapshot nilai tracking SEBELUM update, untuk deteksi perubahan → riwayat.
    const touchesTracking = TRACK_KEYS.some((k) => k in patch);
    const { data: before } = touchesTracking
      ? await sb.from("bpc_solutions").select("impl_status, progress, work_change, actual_result, eval_note").eq("id", id).maybeSingle()
      : { data: null };

    const { error } = await sb.from("bpc_solutions").update(patch).eq("id", id);
    if (error) throw error;

    // Catat riwayat bila ada kolom tracking yang benar-benar berubah.
    if (touchesTracking) {
      await recordImplementationUpdate({
        solutionId: id,
        engagementId: gate.engagementId,
        actor: gate.auth.user,
        before: before ?? null,
        patch,
      });
    }
    return Response.json({ ok: true });
  } catch (e) {
    const msg = (e as { message?: string })?.message ?? "Gagal mengubah solusi.";
    return Response.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await gateSolution(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh menghapus solusi." }, { status: 403 });

  try {
    const sb = getServiceClient();
    const { error } = await sb.from("bpc_solutions").delete().eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    const msg = (e as { message?: string })?.message ?? "Gagal menghapus solusi.";
    return Response.json({ error: msg }, { status: 500 });
  }
}
