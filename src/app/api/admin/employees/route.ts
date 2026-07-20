import { getServiceClient } from "@/lib/supabase";
import { requireCompanyContributor } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — daftar pegawai (HPI Studio) untuk company + jumlah KPI entry. */
export async function GET(request: Request) {
  const gate = await requireCompanyContributor(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data: emps, error } = await sb.from("bpc_employees").select("*").eq("company_id", gate.auth.companyId).order("nama");
    if (error) throw error;
    const rows = emps ?? [];
    // Hitung KPI unik per pegawai (distinct kode_kpi) — bukan jumlah entry bulanan,
    // karena satu KPI punya banyak baris (realisasi per bulan). Ambil dengan paginasi
    // range agar tidak terkena batas default PostgREST 1000 baris (company dengan
    // ribuan entry sebelumnya membuat pegawai di luar 1000 baris pertama salah hitung).
    const kodes: Record<string, Set<string>> = {};
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data: kpis, error: kErr } = await sb
        .from("bpc_kpi_entries")
        .select("employee_id, kode_kpi")
        .eq("company_id", gate.auth.companyId)
        .range(from, from + PAGE - 1);
      if (kErr) throw kErr;
      const batch = kpis ?? [];
      for (const k of batch) {
        const eid = k.employee_id as string;
        (kodes[eid] ??= new Set<string>()).add(k.kode_kpi as string);
      }
      if (batch.length < PAGE) break;
    }
    return Response.json({ employees: rows.map((e) => ({ ...e, kpi_count: kodes[e.id as string]?.size ?? 0 })) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat pegawai." }, { status: 500 });
  }
}

/** POST — tambah pegawai. Body: { companyId, nik, nama, jabatan?, divisi?, job_function? }. */
export async function POST(request: Request) {
  let body: Record<string, string | undefined>;
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyContributor(body.companyId ?? null);
  if (!gate.ok) return gate.response;
  const nik = (body.nik ?? "").trim();
  const nama = (body.nama ?? "").trim();
  if (!nik || !nama) return Response.json({ error: "NIK & nama wajib." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const jk = (body.jenis_kelamin ?? "").trim().toUpperCase();
    const { data, error } = await sb.from("bpc_employees").insert({
      company_id: gate.auth.companyId, nik, nama,
      jabatan: (body.jabatan ?? "").trim() || null,
      divisi: (body.divisi ?? "").trim() || null,
      job_function: (body.job_function ?? "").trim() || null,
      jenis_kelamin: jk === "L" || jk === "P" ? jk : null,
      foto_url: (body.foto_url ?? "").trim() || null,
    }).select("*").single();
    if (error) {
      if ((error as { code?: string }).code === "23505") return Response.json({ error: "NIK sudah ada di perusahaan ini." }, { status: 409 });
      throw error;
    }
    await logAudit({ companyId: gate.auth.companyId, actor: gate.auth.user, action: "employee.create", entity: "employee", entityId: data.id as string, summary: `Menambah pegawai ${nama} (${nik})` });
    return Response.json({ employee: { ...data, kpi_count: 0 } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menambah pegawai." }, { status: 500 });
  }
}
