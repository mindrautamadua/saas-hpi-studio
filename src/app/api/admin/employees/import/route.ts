import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Row {
  nik?: string; nama?: string; jabatan?: string; divisi?: string; job_function?: string; jenis_kelamin?: string; foto_url?: string;
  kode_kpi?: string; kpi?: string; satuan?: string; perspektif?: string; polaritas?: string; agregasi?: string;
  tahun?: string | number; bulan?: string | number; bobot?: string | number; sasaran?: string | number; realisasi?: string | number;
}

const num = (v: unknown): number | null => (v === "" || v == null ? null : (Number.isNaN(Number(v)) ? null : Number(v)));

/**
 * POST — impor massal pegawai + KPI. Body: { companyId, rows: Row[] }.
 * Satu baris = satu (pegawai, KPI). Pegawai di-upsert by nik; KPI di-upsert by
 * (employee, kode_kpi, tahun, bulan). Baris tanpa kode_kpi hanya buat pegawai.
 */
export async function POST(request: Request) {
  let body: { companyId?: string; rows?: Row[] };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyContributor(body.companyId ?? null);
  if (!gate.ok) return gate.response;
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) return Response.json({ error: "Tidak ada baris." }, { status: 400 });
  if (rows.length > 5000) return Response.json({ error: "Maksimal 5000 baris per impor." }, { status: 400 });

  const companyId = gate.auth.companyId;
  const sb = getServiceClient();

  // 1) upsert pegawai unik by nik
  const empByNik = new Map<string, Row>();
  for (const r of rows) {
    const nik = String(r.nik ?? "").trim();
    if (nik && !empByNik.has(nik)) empByNik.set(nik, r);
  }
  if (empByNik.size === 0) return Response.json({ error: "Kolom 'nik' wajib pada minimal satu baris." }, { status: 400 });

  try {
    const empRows = [...empByNik.values()].map((r) => {
      const jk = String(r.jenis_kelamin ?? "").trim().toUpperCase();
      return {
        company_id: companyId, nik: String(r.nik).trim(), nama: String(r.nama ?? "").trim() || String(r.nik).trim(),
        jabatan: String(r.jabatan ?? "").trim() || null, divisi: String(r.divisi ?? "").trim() || null,
        job_function: String(r.job_function ?? "").trim() || null,
        jenis_kelamin: jk === "L" || jk === "P" ? jk : null,
        foto_url: String(r.foto_url ?? "").trim() || null,
      };
    });
    const { error: e1 } = await sb.from("bpc_employees").upsert(empRows, { onConflict: "company_id,nik" });
    if (e1) throw e1;

    // map nik → employee id
    const niks = empRows.map((e) => e.nik);
    const { data: emps } = await sb.from("bpc_employees").select("id, nik").eq("company_id", companyId).in("nik", niks);
    const idByNik = Object.fromEntries((emps ?? []).map((e) => [e.nik as string, e.id as string]));

    // 2) upsert KPI entries
    const kpiRows: Record<string, unknown>[] = [];
    let skipped = 0;
    for (const r of rows) {
      const nik = String(r.nik ?? "").trim();
      const kode = String(r.kode_kpi ?? "").trim();
      const kpi = String(r.kpi ?? "").trim();
      const tahun = Number(r.tahun); const bulan = Number(r.bulan);
      if (!kode) continue; // baris tanpa KPI → hanya pegawai
      if (!kpi || !Number.isInteger(tahun) || !Number.isInteger(bulan) || bulan < 1 || bulan > 12 || !idByNik[nik]) { skipped++; continue; }
      kpiRows.push({
        company_id: companyId, employee_id: idByNik[nik], kode_kpi: kode, kpi,
        satuan: String(r.satuan ?? "").trim() || null, perspektif: String(r.perspektif ?? "").trim() || null,
        polaritas: r.polaritas === "MIN" ? "MIN" : "MAX",
        agregasi: r.agregasi === "kumulatif" || r.agregasi === "rata_rata" ? r.agregasi : "posisi_akhir",
        tahun, bulan, bobot: num(r.bobot), sasaran: num(r.sasaran), realisasi: num(r.realisasi),
      });
    }
    if (kpiRows.length) {
      const { error: e2 } = await sb.from("bpc_kpi_entries").upsert(kpiRows, { onConflict: "employee_id,kode_kpi,tahun,bulan" });
      if (e2) throw e2;
    }
    await logAudit({ companyId, actor: gate.auth.user, action: "employee.import", entity: "employee", summary: `Impor massal: ${empRows.length} pegawai, ${kpiRows.length} KPI`, metadata: { employees: empRows.length, kpis: kpiRows.length, skipped } });
    return Response.json({ employees: empRows.length, kpis: kpiRows.length, skipped });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal impor." }, { status: 500 });
  }
}
