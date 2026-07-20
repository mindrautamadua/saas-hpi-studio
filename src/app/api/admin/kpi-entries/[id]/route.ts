import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** DELETE — hapus satu KPI entry (verifikasi admin company pemilik). */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const sb = getServiceClient();
  const { data: row } = await sb.from("bpc_kpi_entries").select("id, company_id").eq("id", id).maybeSingle();
  if (!row) return Response.json({ error: "KPI tidak ditemukan." }, { status: 404 });
  const gate = await requireCompanyContributor(row.company_id as string);
  if (!gate.ok) return gate.response;
  try {
    const { error } = await sb.from("bpc_kpi_entries").delete().eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghapus KPI." }, { status: 500 });
  }
}
