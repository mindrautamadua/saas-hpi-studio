import { getServiceClient } from "@/lib/supabase";
import { requireCompanyAdmin } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLES = new Set(["owner", "admin", "consultant", "viewer"]);

/** PATCH — ubah role anggota di sebuah perusahaan. Body: { companyId, role }. */
export async function PATCH(request: Request, ctx: { params: Promise<{ userId: string }> }) {
  const { userId } = await ctx.params;
  let body: { companyId?: string; role?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyAdmin(body.companyId ?? null);
  if (!gate.ok) return gate.response;
  const role = body.role ?? "";
  if (!ROLES.has(role)) return Response.json({ error: "Role tidak valid." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { error } = await sb.from("bpc_user_companies").update({ role })
      .eq("user_id", userId).eq("company_id", gate.auth.companyId);
    if (error) throw error;
    await logAudit({ companyId: gate.auth.companyId, actor: gate.auth.user, action: "member.role", entity: "member", entityId: userId, summary: `Mengubah role anggota menjadi ${role}` });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengubah role." }, { status: 500 });
  }
}

/** DELETE — cabut keanggotaan user dari perusahaan. ?companyId= wajib. */
export async function DELETE(request: Request, ctx: { params: Promise<{ userId: string }> }) {
  const { userId } = await ctx.params;
  const gate = await requireCompanyAdmin(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  // Cegah mengeluarkan diri sendiri (hindari terkunci dari perusahaan sendiri).
  if (userId === gate.auth.user.id) return Response.json({ error: "Tidak bisa mengeluarkan diri sendiri." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { error } = await sb.from("bpc_user_companies").delete()
      .eq("user_id", userId).eq("company_id", gate.auth.companyId);
    if (error) throw error;
    await logAudit({ companyId: gate.auth.companyId, actor: gate.auth.user, action: "member.remove", entity: "member", entityId: userId, summary: `Mengeluarkan anggota dari perusahaan` });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengeluarkan anggota." }, { status: 500 });
  }
}
