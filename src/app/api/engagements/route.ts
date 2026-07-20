import { getServiceClient } from "@/lib/supabase";
import { requireCompany, canWrite } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — daftar engagement milik company AKTIF (di-scope dari sesi). */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("bpc_engagements")
      .select("*")
      .eq("company_id", gate.auth.companyId)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    const rows = data ?? [];
    // Lampirkan nama unit organisasi (bila di-scope) tanpa mengubah bentuk baris DB.
    const unitIds = [...new Set(rows.map((r) => r.org_unit_id).filter(Boolean))] as string[];
    let names = new Map<string, string>();
    if (unitIds.length) {
      const { data: units } = await sb.from("bpc_org_units").select("id, name").in("id", unitIds);
      names = new Map((units ?? []).map((u) => [u.id as string, u.name as string]));
    }
    const engagements = rows.map((r) => ({ ...r, org_unit_name: r.org_unit_id ? names.get(r.org_unit_id) ?? null : null }));
    return Response.json({ engagements });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat engagement." }, { status: 500 });
  }
}

/** POST — buat engagement baru di company aktif. company_id diambil dari sesi. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }
  const gate = await requireCompany((body.company_id as string | undefined) ?? null);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh membuat engagement." }, { status: 403 });

  // Buang field yang tak boleh diset klien; paksa company_id dari sesi.
  const { id: _id, created_at: _c, updated_at: _u, code: _code, ...rest } = body;
  void _id; void _c; void _u; void _code;
  const insert = { ...rest, company_id: gate.auth.companyId };

  try {
    const sb = getServiceClient();
    // org_unit_id (opsional) harus milik company yang sama — cegah scope lintas-tenant.
    const orgUnitId = (insert as Record<string, unknown>).org_unit_id as string | undefined;
    if (orgUnitId) {
      const { data: unit } = await sb
        .from("bpc_org_units").select("id").eq("id", orgUnitId).eq("company_id", gate.auth.companyId).maybeSingle();
      if (!unit) return Response.json({ error: "Unit organisasi tidak ditemukan di perusahaan ini." }, { status: 400 });
    }
    const { data, error } = await sb.from("bpc_engagements").insert(insert).select("*").single();
    if (error) throw error;
    return Response.json({ engagement: data });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal membuat engagement." }, { status: 500 });
  }
}
