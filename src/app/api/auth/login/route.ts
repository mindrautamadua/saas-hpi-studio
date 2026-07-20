import { rpc, setSessionCookie, type AuthUser } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface LoginResult { ok: boolean; error?: string; token?: string; user?: AuthUser }

export async function POST(request: Request) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password) {
    return Response.json({ error: "Username & password wajib diisi." }, { status: 400 });
  }

  const res = await rpc<LoginResult>("app_login", { p_username: username, p_password: password });
  if (!res || !res.ok || !res.token) {
    return Response.json({ error: res?.error ?? "Login gagal." }, { status: 401 });
  }
  await setSessionCookie(res.token);
  return Response.json({ user: res.user });
}
