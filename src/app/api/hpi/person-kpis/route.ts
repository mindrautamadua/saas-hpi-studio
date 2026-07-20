import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PersonKpiRow {
  nik_sap: string; nama: string; jabatan: string | null; divisi: string | null;
  kode_kpi: string; kpi: string; satuan: string | null; perspektif: string | null; polaritas: string | null;
  tahun: number | null; bulan: number | null;
  sasaran: number | null; realisasi: number | null; achievement: number | null;
}

/**
 * Capaian KPI per ORANG untuk satu job function (opsional di-scope divisi),
 * pada periode terakhir. Dikelompokkan per pegawai dengan ringkasan capaian.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jobFunction = url.searchParams.get("jobFunction");
  const divisionsParam = url.searchParams.get("divisions");
  if (!jobFunction) {
    return Response.json({ error: "jobFunction wajib." }, { status: 400 });
  }
  // companyId diverifikasi dari sesi (bukan dipercaya dari klien).
  const gate = await requireCompany(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;
  const divisions = divisionsParam
    ? divisionsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : null;

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_own_person_kpis", {
      p_company_id: companyId,
      p_job_function: jobFunction,
      p_divisions: divisions && divisions.length ? divisions : null,
    });
    if (error) throw error;

    const rows = (data ?? []) as PersonKpiRow[];
    let year: number | null = null;
    let month: number | null = null;

    const byNik = new Map<string, {
      nik_sap: string; nama: string; jabatan: string | null; divisi: string | null;
      kpis: { kode_kpi: string; kpi: string; satuan: string | null; perspektif: string | null; polaritas: string | null; sasaran: number | null; realisasi: number | null; achievement: number | null }[];
    }>();

    for (const r of rows) {
      if (year === null && r.tahun !== null) year = r.tahun;
      if (month === null && r.bulan !== null) month = r.bulan;
      let g = byNik.get(r.nik_sap);
      if (!g) { g = { nik_sap: r.nik_sap, nama: r.nama, jabatan: r.jabatan, divisi: r.divisi, kpis: [] }; byNik.set(r.nik_sap, g); }
      g.kpis.push({
        kode_kpi: r.kode_kpi, kpi: r.kpi, satuan: r.satuan, perspektif: r.perspektif, polaritas: r.polaritas,
        sasaran: r.sasaran, realisasi: r.realisasi, achievement: r.achievement,
      });
    }

    // foto & jenis kelamin dari roster pegawai (nik_sap = bpc_employees.nik)
    const niks = [...byNik.keys()];
    const fotoByNik: Record<string, { foto_url: string | null; jenis_kelamin: string | null }> = {};
    if (niks.length) {
      const { data: emps } = await sb
        .from("bpc_employees").select("nik, foto_url, jenis_kelamin")
        .eq("company_id", companyId).in("nik", niks);
      for (const e of emps ?? []) fotoByNik[e.nik as string] = { foto_url: e.foto_url as string | null, jenis_kelamin: e.jenis_kelamin as string | null };
    }

    const people = [...byNik.values()].map((p) => {
      const achievements = p.kpis.map((k) => k.achievement).filter((a): a is number => typeof a === "number");
      const avg = achievements.length ? Math.round((achievements.reduce((s, a) => s + a, 0) / achievements.length) * 100) / 100 : null;
      const underTarget = p.kpis.filter((k) => typeof k.achievement === "number" && k.achievement < 100).length;
      const f = fotoByNik[p.nik_sap];
      return { ...p, foto_url: f?.foto_url ?? null, jenis_kelamin: f?.jenis_kelamin ?? null, totalKpi: p.kpis.length, underTarget, avgAchievement: avg };
    });
    // urut: paling bermasalah dulu (capaian terendah)
    people.sort((a, b) => (a.avgAchievement ?? 999) - (b.avgAchievement ?? 999));

    return Response.json({ people, meta: { year, month, totalPeople: people.length } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat KPI per orang." }, { status: 500 });
  }
}
