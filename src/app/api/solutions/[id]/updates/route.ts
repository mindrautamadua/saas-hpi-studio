import { getServiceClient } from "@/lib/supabase";
import { requireEngagement } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — riwayat update implementasi & evaluasi untuk sebuah solusi (terbaru dulu). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const sb = getServiceClient();

  const { data: sol } = await sb.from("bpc_solutions").select("engagement_id").eq("id", id).maybeSingle();
  if (!sol) return Response.json({ error: "Solusi tidak ditemukan." }, { status: 404 });

  // Verifikasi akses company via engagement (baca cukup untuk semua anggota, termasuk viewer).
  const gate = await requireEngagement(sol.engagement_id as string);
  if (!gate.ok) return gate.response;

  const { data, error } = await sb
    .from("bpc_implementation_updates")
    .select("id, actor_name, impl_status, progress, work_change, actual_result, eval_note, note, created_at")
    .eq("solution_id", id)
    .order("created_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ updates: data ?? [] });
}
