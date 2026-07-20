import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CSV_COLS = ["nik", "nama", "jabatan", "divisi", "job_function", "kode_kpi", "kpi", "satuan", "perspektif", "polaritas", "agregasi", "tahun", "bulan", "bobot", "sasaran", "realisasi"];

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Ambil SEMUA baris (PostgREST membatasi 1000/query) via paginasi range. */
async function fetchAll<T = Record<string, unknown>>(
  sb: ReturnType<typeof getServiceClient>, table: string, companyId: string,
): Promise<T[]> {
  const out: T[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await sb.from(table).select("*").eq("company_id", companyId).range(from, from + page - 1);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

/**
 * GET — ekspor data tenant. ?format=csv|json.
 *  - csv  : pegawai + KPI (satu baris = satu employee-KPI; kolom sama dengan impor → round-trip)
 *  - json : bundle {company, employees, kpiEntries, reviews}
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "json" ? "json" : "csv";
  const gate = await requireCompanyContributor(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;

  try {
    const sb = getServiceClient();
    const [employees, kpiEntries] = await Promise.all([
      fetchAll<Record<string, unknown>>(sb, "bpc_employees", companyId),
      fetchAll<Record<string, unknown>>(sb, "bpc_kpi_entries", companyId),
    ]);
    employees.sort((a, b) => String(a.nama ?? "").localeCompare(String(b.nama ?? "")));
    const byEmp = new Map<string, typeof kpiEntries>();
    for (const k of kpiEntries) {
      const arr = byEmp.get(k.employee_id as string) ?? [];
      arr.push(k); byEmp.set(k.employee_id as string, arr);
    }

    const stamp = url.searchParams.get("ts") || "export";
    await logAudit({ companyId, actor: gate.auth.user, action: "data.export", entity: "company", entityId: companyId, summary: `Ekspor data (${format.toUpperCase()}): ${employees.length} pegawai, ${kpiEntries.length} KPI` });

    if (format === "json") {
      const reviews = await fetchAll(sb, "bpc_kpi_reviews", companyId);
      const { data: comp } = await sb.from("bpc_companies").select("*").eq("id", companyId).maybeSingle();
      const bundle = { exported_at: new Date().toISOString(), company: comp ?? { id: companyId }, employees, kpiEntries, reviews };
      return new Response(JSON.stringify(bundle, null, 2), {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="bpc-export-${stamp}.json"`,
        },
      });
    }

    // CSV
    const lines: string[] = [CSV_COLS.join(",")];
    for (const e of employees) {
      const ks = byEmp.get(e.id as string);
      if (!ks || ks.length === 0) {
        lines.push([e.nik, e.nama, e.jabatan, e.divisi, e.job_function, "", "", "", "", "", "", "", "", "", "", ""].map(csvCell).join(","));
      } else {
        for (const k of ks) {
          lines.push([e.nik, e.nama, e.jabatan, e.divisi, e.job_function, k.kode_kpi, k.kpi, k.satuan, k.perspektif, k.polaritas, k.agregasi, k.tahun, k.bulan, k.bobot, k.sasaran, k.realisasi].map(csvCell).join(","));
        }
      }
    }
    return new Response("﻿" + lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bpc-pegawai-kpi-${stamp}.csv"`,
      },
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal ekspor." }, { status: 500 });
  }
}
