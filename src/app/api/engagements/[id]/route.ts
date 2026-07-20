import { getServiceClient } from "@/lib/supabase";
import { requireEngagement, canWrite } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — satu engagement (setelah verifikasi akses company). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  let org_unit_name: string | null = null;
  const unitId = gate.engagement.org_unit_id as string | null;
  if (unitId) {
    const { data: unit } = await getServiceClient().from("bpc_org_units").select("name").eq("id", unitId).maybeSingle();
    org_unit_name = (unit?.name as string) ?? null;
  }
  return Response.json({ engagement: { ...gate.engagement, org_unit_name } });
}

/** PATCH — update engagement. company_id tidak boleh diubah lewat sini. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh mengubah engagement." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const { id: _id, company_id: _co, created_at: _c, updated_at: _u, ...patch } = body;
  void _id; void _co; void _c; void _u;

  try {
    const sb = getServiceClient();
    // org_unit_id (bila diubah, non-null) harus milik company engagement ini.
    if (patch.org_unit_id) {
      const { data: unit } = await sb
        .from("bpc_org_units").select("id").eq("id", patch.org_unit_id).eq("company_id", gate.auth.companyId).maybeSingle();
      if (!unit) return Response.json({ error: "Unit organisasi tidak ditemukan di perusahaan ini." }, { status: 400 });
    }
    const { error } = await sb.from("bpc_engagements").update(patch).eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengubah engagement." }, { status: 500 });
  }
}

/** DELETE — hapus engagement (dan cascade sesuai skema DB). */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh menghapus engagement." }, { status: 403 });

  try {
    const sb = getServiceClient();
    const { error } = await sb.from("bpc_engagements").delete().eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghapus engagement." }, { status: 500 });
  }
}
