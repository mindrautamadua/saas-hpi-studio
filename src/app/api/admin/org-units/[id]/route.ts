import { getServiceClient } from "@/lib/supabase";
import { requireCompanyAdmin } from "@/lib/authServer";
import type { OrgUnit } from "../route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH — ubah unit: rename, ganti unit_type/code/sort_order, pindah induk (move),
 *  atau aktif/nonaktif. Body: { companyId?, name?, code?, unitType?, sortOrder?,
 *  parentId? (null=jadikan root), isActive? }. path/depth di-cascade oleh trigger. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: { companyId?: string; name?: string; code?: string | null; unitType?: string | null; sortOrder?: number; parentId?: string | null; isActive?: boolean };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyAdmin(body.companyId ?? null);
  if (!gate.ok) return gate.response;

  try {
    const sb = getServiceClient();
    // Unit harus milik company aktif (scoping tenant).
    const { data: unit } = await sb
      .from("bpc_org_units").select("id, parent_id").eq("id", id).eq("company_id", gate.auth.companyId).maybeSingle();
    if (!unit) return Response.json({ error: "Unit tidak ditemukan." }, { status: 404 });

    const patch: Record<string, unknown> = {};
    if (body.name !== undefined) {
      const name = (body.name ?? "").trim();
      if (!name) return Response.json({ error: "Nama unit tidak boleh kosong." }, { status: 400 });
      patch.name = name;
    }
    if (body.code !== undefined) patch.code = body.code?.trim() || null;
    if (body.unitType !== undefined) patch.unit_type = body.unitType?.trim() || null;
    if (body.sortOrder !== undefined && Number.isFinite(body.sortOrder)) patch.sort_order = body.sortOrder;
    if (body.isActive !== undefined) patch.is_active = !!body.isActive;

    if (body.parentId !== undefined) {
      if (body.parentId === id) return Response.json({ error: "Unit tidak bisa menjadi induknya sendiri." }, { status: 400 });
      if (body.parentId) {
        const { data: parent } = await sb
          .from("bpc_org_units").select("id").eq("id", body.parentId).eq("company_id", gate.auth.companyId).maybeSingle();
        if (!parent) return Response.json({ error: "Parent tidak ditemukan di perusahaan ini." }, { status: 400 });
      }
      patch.parent_id = body.parentId; // null → jadikan root
    }

    if (Object.keys(patch).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

    const { data, error } = await sb
      .from("bpc_org_units").update(patch).eq("id", id).eq("company_id", gate.auth.companyId)
      .select("id, parent_id, name, code, unit_type, path, depth, sort_order, is_active").single();
    if (error) {
      if (error.code === "23505") return Response.json({ error: "Sudah ada unit dengan nama itu pada induk yang sama." }, { status: 409 });
      // Trigger cycle-guard mengangkat exception (bukan constraint) → tampilkan pesannya.
      if (/subtree/i.test(error.message)) return Response.json({ error: "Tidak bisa memindahkan unit ke dalam cabangnya sendiri." }, { status: 409 });
      throw error;
    }
    return Response.json({ unit: data as OrgUnit });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengubah unit." }, { status: 500 });
  }
}

/** DELETE — hapus unit. ?companyId= opsional (fallback company aktif). Diblok bila
 *  masih punya anak (FK ON DELETE RESTRICT) — reparent/hapus anak dulu. */
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireCompanyAdmin(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data: unit } = await sb
      .from("bpc_org_units").select("id").eq("id", id).eq("company_id", gate.auth.companyId).maybeSingle();
    if (!unit) return Response.json({ error: "Unit tidak ditemukan." }, { status: 404 });

    const { error } = await sb.from("bpc_org_units").delete().eq("id", id).eq("company_id", gate.auth.companyId);
    if (error) {
      if (error.code === "23503") return Response.json({ error: "Unit masih memiliki sub-unit. Pindahkan atau hapus sub-unit dulu." }, { status: 409 });
      throw error;
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghapus unit." }, { status: 500 });
  }
}
