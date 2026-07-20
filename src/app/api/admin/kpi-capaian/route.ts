import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Agg = "posisi_akhir" | "kumulatif" | "rata_rata";
interface Row {
  employee_id: string; kode_kpi: string; tahun: number; bulan: number;
  agregasi: Agg; polaritas: string | null; bobot: number | null;
  sasaran: number | null; realisasi: number | null;
}

/** Capaian s.d. per titik untuk satu timeline KPI (identik dg computeSD di UI). */
function capaianTimeline(points: { sasaran: number | null; realisasi: number | null }[], agregasi: Agg, polaritas: string | null): (number | null)[] {
  let sumS = 0, sumR = 0, nS = 0, nR = 0;
  return points.map((p) => {
    if (p.sasaran != null) { sumS += p.sasaran; nS++; }
    if (p.realisasi != null) { sumR += p.realisasi; nR++; }
    let sSd: number | null, rSd: number | null;
    if (agregasi === "posisi_akhir") { sSd = p.sasaran; rSd = p.realisasi; }
    else if (agregasi === "kumulatif") { sSd = nS ? sumS : null; rSd = nR ? sumR : null; }
    else { sSd = nS ? sumS / nS : null; rSd = nR ? sumR / nR : null; }
    if (sSd == null || rSd == null) return null;
    return polaritas === "MIN"
      ? (rSd !== 0 ? (sSd / rSd) * 100 : null)
      : (sSd !== 0 ? (rSd / sSd) * 100 : null);
  });
}

/**
 * GET — capaian total (tertimbang bobot) per PEGAWAI untuk satu periode.
 * Query: companyId, tahun, bulan. Return { capaian: { [employeeId]: number|null } }.
 * Dipakai daftar pegawai untuk menampilkan capaian s.d. di tiap kartu.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const gate = await requireCompanyContributor(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const selY = Number(url.searchParams.get("tahun"));
  const selM = Number(url.searchParams.get("bulan"));
  if (!Number.isInteger(selY) || !Number.isInteger(selM)) {
    return Response.json({ error: "tahun/bulan wajib." }, { status: 400 });
  }

  try {
    const sb = getServiceClient();
    const rows: Row[] = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await sb
        .from("bpc_kpi_entries")
        .select("employee_id, kode_kpi, tahun, bulan, agregasi, polaritas, bobot, sasaran, realisasi")
        .eq("company_id", gate.auth.companyId)
        .range(from, from + PAGE - 1);
      if (error) throw error;
      const batch = (data ?? []) as Row[];
      rows.push(...batch);
      if (batch.length < PAGE) break;
    }

    // group: employee -> kode -> timeline
    const byEmp = new Map<string, Map<string, Row[]>>();
    for (const r of rows) {
      let byKode = byEmp.get(r.employee_id);
      if (!byKode) { byKode = new Map(); byEmp.set(r.employee_id, byKode); }
      const arr = byKode.get(r.kode_kpi) ?? [];
      arr.push(r); byKode.set(r.kode_kpi, arr);
    }

    const capaian: Record<string, number | null> = {};
    for (const [emp, byKode] of byEmp) {
      let wsum = 0, w = 0;
      for (const [, arr] of byKode) {
        arr.sort((a, b) => a.tahun - b.tahun || a.bulan - b.bulan);
        const caps = capaianTimeline(arr.map((x) => ({ sasaran: x.sasaran, realisasi: x.realisasi })), arr[0].agregasi, arr[0].polaritas);
        const idx = arr.findIndex((x) => x.tahun === selY && x.bulan === selM);
        if (idx < 0) continue;
        const cap = caps[idx]; const bobot = arr[idx].bobot;
        if (cap == null || bobot == null) continue;
        wsum += bobot * cap; w += bobot;
      }
      capaian[emp] = w > 0 ? wsum / w : null;
    }

    return Response.json({ capaian });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghitung capaian." }, { status: 500 });
  }
}
