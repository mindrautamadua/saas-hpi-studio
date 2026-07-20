import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function gateEmployee(employeeId: string) {
  const sb = getServiceClient();
  const { data: emp } = await sb.from("bpc_employees").select("id, company_id").eq("id", employeeId).maybeSingle();
  if (!emp) return { ok: false as const, response: Response.json({ error: "Pegawai tidak ditemukan." }, { status: 404 }) };
  const gate = await requireCompanyContributor(emp.company_id as string);
  if (!gate.ok) return gate;
  return { ok: true as const, companyId: emp.company_id as string };
}

/** GET — KPI entries milik pegawai (urut periode terbaru). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await gateEmployee(id);
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb.from("bpc_kpi_entries").select("*").eq("employee_id", id)
      .order("tahun", { ascending: false }).order("bulan", { ascending: false }).order("kode_kpi");
    if (error) throw error;
    return Response.json({ entries: data ?? [] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat KPI." }, { status: 500 });
  }
}

/** POST — tambah KPI entry. Body: { kode_kpi, kpi, satuan?, perspektif?, polaritas?, tahun, bulan, sasaran?, realisasi? }. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await gateEmployee(id);
  if (!gate.ok) return gate.response;
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }

  const kode = String(b.kode_kpi ?? "").trim();
  const kpi = String(b.kpi ?? "").trim();
  const tahun = Number(b.tahun); const bulan = Number(b.bulan);
  if (!kode || !kpi) return Response.json({ error: "Kode & nama KPI wajib." }, { status: 400 });
  if (!Number.isInteger(tahun) || !Number.isInteger(bulan) || bulan < 1 || bulan > 12) return Response.json({ error: "Tahun/bulan tidak valid." }, { status: 400 });
  const pol = b.polaritas === "MIN" ? "MIN" : "MAX";
  const agg = b.agregasi === "kumulatif" || b.agregasi === "rata_rata" ? b.agregasi : "posisi_akhir";

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.from("bpc_kpi_entries").upsert({
      company_id: gate.companyId, employee_id: id, kode_kpi: kode, kpi,
      satuan: (b.satuan as string)?.trim() || null, perspektif: (b.perspektif as string)?.trim() || null, polaritas: pol,
      agregasi: agg,
      tahun, bulan,
      bobot: b.bobot === "" || b.bobot == null ? null : Number(b.bobot),
      sasaran: b.sasaran === "" || b.sasaran == null ? null : Number(b.sasaran),
      realisasi: b.realisasi === "" || b.realisasi == null ? null : Number(b.realisasi),
    }, { onConflict: "employee_id,kode_kpi,tahun,bulan" }).select("*").single();
    if (error) throw error;
    return Response.json({ entry: data });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menambah KPI." }, { status: 500 });
  }
}
