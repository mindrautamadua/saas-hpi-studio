import { getServiceClient } from "@/lib/supabase";
import { requireCompany, requireCompanyAdmin } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface OrgUnit {
  id: string;
  parent_id: string | null;
  name: string;
  code: string | null;
  unit_type: string | null;
  path: string;
  depth: number;
  sort_order: number;
  is_active: boolean;
}

/** GET — seluruh org unit sebuah company (flat, urut path). Klien merangkai tree.
 *  Dapat dibaca semua anggota company (bukan hanya admin). */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("bpc_org_units")
      .select("id, parent_id, name, code, unit_type, path, depth, sort_order, is_active")
      .eq("company_id", gate.auth.companyId)
      .order("path");
    if (error) throw error;
    return Response.json({ units: (data ?? []) as OrgUnit[] });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat unit organisasi." }, { status: 500 });
  }
}

/** POST — buat org unit baru. Body: { companyId?, name, parentId?, code?, unitType?, sortOrder? }.
 *  path/depth dihitung otomatis oleh trigger DB. */
export async function POST(request: Request) {
  let body: { companyId?: string; name?: string; parentId?: string | null; code?: string; unitType?: string; sortOrder?: number };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyAdmin(body.companyId ?? null);
  if (!gate.ok) return gate.response;

  const name = (body.name ?? "").trim();
  if (!name) return Response.json({ error: "Nama unit wajib." }, { status: 400 });

  try {
    const sb = getServiceClient();
    // Jika ada parent, pastikan parent milik company yang sama (trigger juga menjaga,
    // tapi validasi di sini memberi pesan yang jelas + status 400).
    if (body.parentId) {
      const { data: parent } = await sb
        .from("bpc_org_units").select("id").eq("id", body.parentId).eq("company_id", gate.auth.companyId).maybeSingle();
      if (!parent) return Response.json({ error: "Parent tidak ditemukan di perusahaan ini." }, { status: 400 });
    }
    const { data, error } = await sb
      .from("bpc_org_units")
      .insert({
        company_id: gate.auth.companyId,
        parent_id: body.parentId ?? null,
        name,
        code: body.code?.trim() || null,
        unit_type: body.unitType?.trim() || null,
        sort_order: Number.isFinite(body.sortOrder) ? body.sortOrder : 0,
      })
      .select("id, parent_id, name, code, unit_type, path, depth, sort_order, is_active")
      .single();
    if (error) {
      if (error.code === "23505") return Response.json({ error: "Sudah ada unit dengan nama itu pada induk yang sama." }, { status: 409 });
      throw error;
    }
    return Response.json({ unit: data as OrgUnit });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal membuat unit." }, { status: 500 });
  }
}
