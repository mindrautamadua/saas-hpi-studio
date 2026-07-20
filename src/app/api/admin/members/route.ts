import { getServiceClient } from "@/lib/supabase";
import { requireCompanyAdmin } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLES = new Set(["owner", "admin", "consultant", "viewer"]);

/** GET — daftar anggota (user) sebuah perusahaan + role-nya. */
export async function GET(request: Request) {
  const gate = await requireCompanyAdmin(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data: mems, error } = await sb
      .from("bpc_user_companies")
      .select("user_id, role, created_at")
      .eq("company_id", gate.auth.companyId);
    if (error) throw error;
    const rows = mems ?? [];
    const ids = rows.map((r) => r.user_id as string);
    const usersById: Record<string, { username: string; nama: string | null; is_active: boolean }> = {};
    if (ids.length) {
      const { data: users } = await sb.from("app_users").select("id, username, nama, is_active").in("id", ids);
      for (const u of users ?? []) usersById[u.id as string] = { username: u.username as string, nama: (u.nama as string) ?? null, is_active: u.is_active as boolean };
    }
    const members = rows.map((r) => ({
      user_id: r.user_id as string,
      username: usersById[r.user_id as string]?.username ?? "—",
      nama: usersById[r.user_id as string]?.nama ?? null,
      is_active: usersById[r.user_id as string]?.is_active ?? true,
      role: r.role as string,
      created_at: r.created_at as string,
    })).sort((a, b) => (a.nama ?? a.username).localeCompare(b.nama ?? b.username));
    return Response.json({ members });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat anggota." }, { status: 500 });
  }
}

/** POST — tambah user (existing, by username) ke perusahaan dengan role tertentu. */
export async function POST(request: Request) {
  let body: { companyId?: string; username?: string; role?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyAdmin(body.companyId ?? null);
  if (!gate.ok) return gate.response;

  const username = (body.username ?? "").trim();
  const role = body.role ?? "consultant";
  if (!username) return Response.json({ error: "Username wajib." }, { status: 400 });
  if (!ROLES.has(role)) return Response.json({ error: "Role tidak valid." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { data: user } = await sb.from("app_users").select("id, username, nama").ilike("username", username).maybeSingle();
    if (!user) return Response.json({ error: "User dengan username itu tidak ditemukan. Buat user baru dulu." }, { status: 404 });

    const { error } = await sb.from("bpc_user_companies").upsert(
      { user_id: user.id, company_id: gate.auth.companyId, role },
      { onConflict: "user_id,company_id" },
    );
    if (error) throw error;
    await logAudit({ companyId: gate.auth.companyId, actor: gate.auth.user, action: "member.add", entity: "member", entityId: user.id as string, summary: `Menambah anggota @${user.username} sebagai ${role}` });
    return Response.json({ member: { user_id: user.id, username: user.username, nama: user.nama, role, is_active: true } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menambah anggota." }, { status: 500 });
  }
}
