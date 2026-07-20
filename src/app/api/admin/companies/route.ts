import { getServiceClient } from "@/lib/supabase";
import { requireSuperAdmin } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — semua company BPC (termasuk nonaktif) + jumlah anggota & engagement. */
export async function GET() {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data: comps, error } = await sb.from("bpc_companies").select("*").order("nama");
    if (error) throw error;
    const rows = comps ?? [];

    const [{ data: mems }, { data: engs }] = await Promise.all([
      sb.from("bpc_user_companies").select("company_id"),
      sb.from("bpc_engagements").select("company_id"),
    ]);
    const memCount: Record<string, number> = {};
    for (const m of mems ?? []) memCount[m.company_id as string] = (memCount[m.company_id as string] ?? 0) + 1;
    const engCount: Record<string, number> = {};
    for (const e of engs ?? []) if (e.company_id) engCount[e.company_id as string] = (engCount[e.company_id as string] ?? 0) + 1;

    const companies = rows.map((c) => ({
      ...c,
      member_count: memCount[c.id as string] ?? 0,
      engagement_count: engCount[c.id as string] ?? 0,
    }));
    return Response.json({ companies });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat company." }, { status: 500 });
  }
}

/** POST — buat company baru (milik HPI Studio). Body: { nama, kode?, singkatan? }. */
export async function POST(request: Request) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  let body: { nama?: string; kode?: string; singkatan?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const nama = (body.nama ?? "").trim();
  if (!nama) return Response.json({ error: "Nama perusahaan wajib." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.from("bpc_companies").insert({
      nama, kode: (body.kode ?? "").trim() || null, singkatan: (body.singkatan ?? "").trim() || null,
    }).select("*").single();
    if (error) throw error;
    await logAudit({ companyId: data.id as string, actor: gate.user, action: "company.create", entity: "company", entityId: data.id as string, summary: `Membuat perusahaan "${nama}"` });
    return Response.json({ company: { ...data, member_count: 0, engagement_count: 0 } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal membuat company." }, { status: 500 });
  }
}
