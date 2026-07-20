import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Muat pegawai → company_id, verifikasi admin company. */
async function gateEmployee(employeeId: string) {
  const sb = getServiceClient();
  const { data: emp } = await sb.from("bpc_employees").select("id, company_id, nama, nik").eq("id", employeeId).maybeSingle();
  if (!emp) return { ok: false as const, response: Response.json({ error: "Pegawai tidak ditemukan." }, { status: 404 }) };
  const gate = await requireCompanyContributor(emp.company_id as string);
  if (!gate.ok) return gate;
  return { ok: true as const, companyId: emp.company_id as string, actor: gate.auth.user, emp };
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await gateEmployee(id);
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const patch: Record<string, unknown> = {};
  for (const f of ["nik", "nama", "jabatan", "divisi", "job_function"] as const) {
    if (typeof body[f] === "string") patch[f] = (body[f] as string).trim() || (f === "nik" || f === "nama" ? undefined : null);
  }
  if (patch.nik === undefined && "nik" in body) return Response.json({ error: "NIK tidak boleh kosong." }, { status: 400 });
  if (patch.nama === undefined && "nama" in body) return Response.json({ error: "Nama tidak boleh kosong." }, { status: 400 });
  if (typeof body.active === "boolean") patch.active = body.active;
  if (Object.keys(patch).length === 0) return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { error } = await sb.from("bpc_employees").update(patch).eq("id", id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengubah pegawai." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await gateEmployee(id);
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { error } = await sb.from("bpc_employees").delete().eq("id", id); // cascade hapus kpi entries
    if (error) throw error;
    await logAudit({ companyId: gate.companyId, actor: gate.actor, action: "employee.delete", entity: "employee", entityId: id, summary: `Menghapus pegawai ${gate.emp.nama} (${gate.emp.nik})` });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghapus pegawai." }, { status: 500 });
  }
}
