import { getSessionContext, setActiveCompanyCookie } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Ganti perusahaan aktif (company switcher). Hanya boleh ke company yang jadi keanggotaan user. */
export async function POST(request: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return Response.json({ error: "Belum login." }, { status: 401 });

  let body: { companyId?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }
  const companyId = typeof body.companyId === "string" ? body.companyId : "";
  const membership = ctx.companies.find((c) => c.id === companyId);
  if (!membership) return Response.json({ error: "Anda tidak memiliki akses ke perusahaan ini." }, { status: 403 });

  await setActiveCompanyCookie(companyId);
  return Response.json({ activeCompanyId: companyId, role: membership.role });
}
