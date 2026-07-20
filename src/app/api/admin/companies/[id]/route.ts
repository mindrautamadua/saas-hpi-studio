import { getServiceClient } from "@/lib/supabase";
import { requireSuperAdmin } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH — update detail/status company. Body: { nama?, kode?, singkatan?, status_aktif? }. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }

  const patch: Record<string, unknown> = {};
  if (typeof body.nama === "string") { const n = body.nama.trim(); if (!n) return Response.json({ error: "Nama tidak boleh kosong." }, { status: 400 }); patch.nama = n; }
  if (typeof body.kode === "string") patch.kode = body.kode.trim() || null;
  if (typeof body.singkatan === "string") patch.singkatan = body.singkatan.trim() || null;
  if (typeof body.status_aktif === "boolean") patch.status_aktif = body.status_aktif;
  if (Object.keys(patch).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.from("bpc_companies").update(patch).eq("id", id).select("*").single();
    if (error) throw error;
    await logAudit({ companyId: id, actor: gate.user, action: "company.update", entity: "company", entityId: id, summary: `Mengubah perusahaan "${data.nama}"`, metadata: patch });
    return Response.json({ company: data });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengubah company." }, { status: 500 });
  }
}

/**
 * DELETE — hapus company. Ditolak bila masih punya engagement (nonaktifkan saja).
 * Keanggotaan ikut dihapus.
 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { count } = await sb.from("bpc_engagements").select("id", { count: "exact", head: true }).eq("company_id", id);
    if ((count ?? 0) > 0) {
      return Response.json({ error: `Company punya ${count} engagement. Nonaktifkan saja, bukan hapus.` }, { status: 409 });
    }
    const { data: comp } = await sb.from("bpc_companies").select("nama").eq("id", id).maybeSingle();
    await sb.from("bpc_user_companies").delete().eq("company_id", id);
    const { error } = await sb.from("bpc_companies").delete().eq("id", id);
    if (error) throw error;
    await logAudit({ companyId: id, actor: gate.user, action: "company.delete", entity: "company", entityId: id, summary: `Menghapus perusahaan "${comp?.nama ?? id}"` });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghapus company." }, { status: 500 });
  }
}
