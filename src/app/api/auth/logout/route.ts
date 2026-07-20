import { getToken, clearSessionCookie, rpc } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const token = await getToken();
  if (token) await rpc("app_logout", { p_token: token });
  await clearSessionCookie();
  return Response.json({ ok: true });
}
