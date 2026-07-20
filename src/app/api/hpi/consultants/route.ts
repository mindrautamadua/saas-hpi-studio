import { getServiceClient } from "@/lib/supabase";
import { getSessionContext } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Daftar konsultan/analis (app_analysts) dari HPI-DEV, untuk dropdown.
 *  Di-scope ke company yang boleh diakses user (super-admin: semua). */
export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return Response.json({ error: "Belum login." }, { status: 401 });
  try {
    const sb = getServiceClient();
    let q = sb
      .from("app_analysts")
      .select("id, nama, jabatan, divisi, company_id")
      .eq("active", true);
    if (!ctx.isSuperAdmin) {
      const ids = ctx.companies.map((c) => c.id);
      if (ids.length === 0) return Response.json({ consultants: [] });
      q = q.in("company_id", ids);
    }
    const { data: analysts, error } = await q.order("nama");
    if (error) throw error;

    const ids = [...new Set((analysts ?? []).map((a) => a.company_id).filter(Boolean))];
    const { data: comps } = ids.length
      ? await sb.from("companies").select("id, nama_perusahaan").in("id", ids)
      : { data: [] as { id: string; nama_perusahaan: string }[] };
    const nameById = Object.fromEntries((comps ?? []).map((c) => [c.id, c.nama_perusahaan]));

    const consultants = (analysts ?? []).map((a) => ({
      id: a.id,
      nama: a.nama,
      jabatan: a.jabatan,
      divisi: a.divisi,
      company_id: a.company_id,
      company_name: nameById[a.company_id] ?? null,
    }));
    return Response.json({ consultants });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat konsultan." }, { status: 500 });
  }
}
