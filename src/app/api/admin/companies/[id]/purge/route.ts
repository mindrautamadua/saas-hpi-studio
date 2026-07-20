import { getServiceClient } from "@/lib/supabase";
import { requireSuperAdmin } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST — HAPUS PERMANEN seluruh data satu perusahaan (right to erasure).
 * Super-admin only. Body wajib { confirm } = nama perusahaan (pencegahan salah klik).
 * Menghapus: engagements (+solusi/assessment/participants), employees (+KPI),
 * kpi_reviews, org_units, keanggotaan, audit log, lalu company itu sendiri.
 */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;

  let body: { confirm?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }

  const sb = getServiceClient();
  const { data: comp } = await sb.from("bpc_companies").select("id, nama").eq("id", id).maybeSingle();
  if (!comp) return Response.json({ error: "Perusahaan tidak ditemukan." }, { status: 404 });
  if ((body.confirm ?? "").trim() !== comp.nama) {
    return Response.json({ error: "Konfirmasi tidak cocok. Ketik nama perusahaan persis." }, { status: 400 });
  }

  try {
    // hitung ringkasan sebelum hapus
    const countOf = async (table: string, col = "company_id") =>
      (await sb.from(table).select("id", { count: "exact", head: true }).eq(col, id)).count ?? 0;
    const summary = {
      engagements: await countOf("bpc_engagements"),
      employees: await countOf("bpc_employees"),
      kpiEntries: await countOf("bpc_kpi_entries"),
      reviews: await countOf("bpc_kpi_reviews"),
      members: await countOf("bpc_user_companies"),
    };

    // child engagement-scoped → butuh daftar engagement id
    const { data: engs } = await sb.from("bpc_engagements").select("id").eq("company_id", id);
    const engIds = (engs ?? []).map((e) => e.id as string);
    if (engIds.length) {
      await sb.from("bpc_solutions").delete().in("engagement_id", engIds);
      await sb.from("bpc_rca_assessments").delete().in("engagement_id", engIds);
      await sb.from("bpc_participants").delete().in("engagement_id", engIds);
    }
    await sb.from("bpc_engagements").delete().eq("company_id", id);

    // HR data (kpi_entries cascade dari employees, tetap hapus eksplisit dulu)
    await sb.from("bpc_kpi_entries").delete().eq("company_id", id);
    await sb.from("bpc_employees").delete().eq("company_id", id);
    await sb.from("bpc_kpi_reviews").delete().eq("company_id", id);

    // org units (fitur paralel) — defensif, abaikan bila tabel/rows tak ada
    try { await sb.from("bpc_org_units").delete().eq("company_id", id); } catch { /* ignore */ }

    // keanggotaan & audit log tenant
    await sb.from("bpc_user_companies").delete().eq("company_id", id);
    await sb.from("bpc_audit_log").delete().eq("company_id", id);

    // terakhir: company-nya
    const { error } = await sb.from("bpc_companies").delete().eq("id", id);
    if (error) throw error;

    // catat di level platform (company_id null agar tak ikut terhapus)
    await logAudit({ companyId: null, actor: gate.user, action: "company.purge", entity: "company", entityId: id, summary: `PURGE seluruh data perusahaan "${comp.nama}"`, metadata: summary });

    return Response.json({ ok: true, purged: summary, company: comp.nama });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal purge." }, { status: 500 });
  }
}
