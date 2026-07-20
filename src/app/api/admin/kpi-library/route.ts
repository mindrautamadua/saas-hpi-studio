import { getServiceClient } from "@/lib/supabase";
import { requireCompanyAdmin, getSessionUser } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET — katalog master KPI (public.bpc_kpi_library) untuk satu industri.
 * Query: companyId (guard tenant), industry (default 'banking'), q?, perspektif?
 * Juga mengembalikan daftar industri yang tersedia untuk selektor.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const gate = await requireCompanyAdmin(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const industry = (url.searchParams.get("industry") || "banking").trim();
  const q = (url.searchParams.get("q") || "").trim();
  const perspektif = (url.searchParams.get("perspektif") || "").trim();
  try {
    const sb = getServiceClient();

    // daftar industri (distinct) untuk selektor
    const { data: allInd, error: indErr } = await sb
      .from("bpc_kpi_library").select("industry").eq("is_active", true);
    if (indErr) throw indErr;
    const industries = Array.from(new Set((allInd ?? []).map((r) => r.industry as string))).sort();

    let query = sb
      .from("bpc_kpi_library")
      .select("id, industry, kode_kpi, nama, definisi, formula, satuan, polaritas, perspektif, kode_objective, bobot_default, adopted_count")
      .eq("industry", industry)
      .eq("is_active", true)
      .order("perspektif")
      .order("kode_kpi");
    if (perspektif) query = query.eq("perspektif", perspektif);
    if (q) query = query.or(`kode_kpi.ilike.%${q}%,nama.ilike.%${q}%,definisi.ilike.%${q}%`);

    const { data, error } = await query;
    if (error) throw error;
    return Response.json({ industries, kpis: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat library KPI." }, { status: 500 });
  }
}

/**
 * POST — adopsi KPI terpilih dari library ke seorang pegawai (bpc_kpi_entries).
 * Body: { companyId, employeeId, industry, kodeKpi: string[], tahun, bulan }.
 * Idempotent (KPI yang sudah ada di periode itu di-skip). Return { added }.
 */
export async function POST(request: Request) {
  let body: {
    companyId?: string; employeeId?: string; industry?: string;
    kodeKpi?: string[]; tahun?: number; bulan?: number;
  };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }

  const gate = await requireCompanyAdmin(body.companyId ?? null);
  if (!gate.ok) return gate.response;

  const employeeId = (body.employeeId || "").trim();
  const industry = (body.industry || "banking").trim();
  const kodeKpi = Array.isArray(body.kodeKpi) ? body.kodeKpi.filter((k) => typeof k === "string" && k.trim()) : [];
  const tahun = Number(body.tahun);
  const bulan = Number(body.bulan);

  if (!employeeId) return Response.json({ error: "Pegawai wajib dipilih." }, { status: 400 });
  if (kodeKpi.length === 0) return Response.json({ error: "Pilih minimal satu KPI." }, { status: 400 });
  if (!Number.isInteger(tahun) || !Number.isInteger(bulan) || bulan < 1 || bulan > 12) {
    return Response.json({ error: "Periode (tahun/bulan) tidak valid." }, { status: 400 });
  }

  try {
    const sb = getServiceClient();
    // pastikan pegawai milik company aktif (cegah lintas-tenant)
    const { data: emp } = await sb
      .from("bpc_employees").select("id, nama, company_id").eq("id", employeeId).maybeSingle();
    if (!emp || emp.company_id !== gate.auth.companyId) {
      return Response.json({ error: "Pegawai tidak ditemukan pada perusahaan ini." }, { status: 404 });
    }

    const { data: added, error } = await sb.rpc("bpc_adopt_kpi_library", {
      p_company_id: gate.auth.companyId,
      p_employee_id: employeeId,
      p_industry: industry,
      p_kode_kpi: kodeKpi,
      p_tahun: tahun,
      p_bulan: bulan,
    });
    if (error) throw error;

    const actor = await getSessionUser();
    await logAudit({
      companyId: gate.auth.companyId, actor, action: "kpi.adopt", entity: "kpi", entityId: employeeId,
      summary: `Adopsi ${added ?? 0}/${kodeKpi.length} KPI ${industry} ke ${emp.nama} (${bulan}/${tahun})`,
      metadata: { industry, kodeKpi, tahun, bulan, added },
    });

    return Response.json({ added: added ?? 0, requested: kodeKpi.length });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengadopsi KPI." }, { status: 500 });
  }
}
