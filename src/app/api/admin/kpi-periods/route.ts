import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — daftar periode (tahun, bulan) yang ada pada KPI entries company aktif,
 *  urut terbaru dulu. Dipakai untuk selektor periode GLOBAL di halaman data. */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("bpc_kpi_entries")
      .select("tahun, bulan")
      .eq("company_id", gate.auth.companyId);
    if (error) throw error;
    const seen = new Set<string>();
    const periods: { tahun: number; bulan: number }[] = [];
    for (const r of data ?? []) {
      const key = `${r.tahun}-${r.bulan}`;
      if (seen.has(key)) continue;
      seen.add(key);
      periods.push({ tahun: r.tahun as number, bulan: r.bulan as number });
    }
    periods.sort((a, b) => b.tahun - a.tahun || b.bulan - a.bulan);
    return Response.json({ periods });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat periode." }, { status: 500 });
  }
}
