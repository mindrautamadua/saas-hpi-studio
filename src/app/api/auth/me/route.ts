import { getSessionContext, getToken, clearSessionCookie } from "@/lib/authServer";
import { getServiceClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sesi saat ini + konteks tenant (daftar company yang boleh diakses + company aktif). */
export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) {
    if (await getToken()) await clearSessionCookie();
    return Response.json({ error: "Belum login." }, { status: 401 });
  }

  // Status onboarding user journey (untuk memutuskan tampil/tidak panduan).
  let onboarded = false;
  try {
    const { data } = await getServiceClient().from("app_users").select("onboarded_at").eq("id", ctx.user.id).maybeSingle();
    onboarded = Boolean(data?.onboarded_at);
  } catch { /* diam — default belum onboarding */ }

  return Response.json({
    user: ctx.user,
    companies: ctx.companies,
    activeCompanyId: ctx.activeCompanyId,
    isSuperAdmin: ctx.isSuperAdmin,
    onboarded,
  });
}
