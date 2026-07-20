import { getServiceClient } from "@/lib/supabase";
import { requireCompanyAdmin } from "@/lib/authServer";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLES = new Set(["owner", "admin", "consultant", "viewer"]);

interface CreateUserResult { ok: boolean; error?: string; user?: { id: string; username: string; nama: string | null; role: string } }

/**
 * POST — buat user baru (app_users, role global 'viewer') lalu tambahkan sebagai
 * anggota perusahaan aktif dengan role per-company yang dipilih. Body:
 * { companyId, username, nama, password, role }.
 */
export async function POST(request: Request) {
  let body: { companyId?: string; username?: string; nama?: string; password?: string; role?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const gate = await requireCompanyAdmin(body.companyId ?? null);
  if (!gate.ok) return gate.response;

  const username = (body.username ?? "").trim();
  const password = body.password ?? "";
  const role = body.role ?? "consultant";
  if (!username || !password) return Response.json({ error: "Username & password wajib." }, { status: 400 });
  if (password.length < 6) return Response.json({ error: "Password minimal 6 karakter." }, { status: 400 });
  if (!ROLES.has(role)) return Response.json({ error: "Role tidak valid." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { data, error } = await sb.rpc("bpc_admin_create_user", {
      p_username: username, p_nama: body.nama ?? null, p_password: password,
    });
    if (error) throw error;
    const res = data as CreateUserResult;
    if (!res?.ok || !res.user) return Response.json({ error: res?.error ?? "Gagal membuat user." }, { status: 400 });

    const { error: e2 } = await sb.from("bpc_user_companies").upsert(
      { user_id: res.user.id, company_id: gate.auth.companyId, role },
      { onConflict: "user_id,company_id" },
    );
    if (e2) throw e2;
    await logAudit({ companyId: gate.auth.companyId, actor: gate.auth.user, action: "user.create", entity: "user", entityId: res.user.id, summary: `Membuat user baru @${res.user.username} & menambahkannya sebagai ${role}` });
    return Response.json({ member: { user_id: res.user.id, username: res.user.username, nama: res.user.nama, role, is_active: true } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal membuat user." }, { status: 500 });
  }
}
