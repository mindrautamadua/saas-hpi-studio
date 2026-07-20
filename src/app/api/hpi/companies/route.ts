import { getSessionContext } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Perusahaan yang BOLEH diakses user saat ini (bukan seluruh companies).
 * Super-admin → semua; user biasa → hanya keanggotaannya. Juga mengembalikan
 * company aktif agar UI bisa memilih default.
 */
export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return Response.json({ error: "Belum login." }, { status: 401 });
  return Response.json({
    companies: ctx.companies.map((c) => ({ id: c.id, nama: c.nama, role: c.role })),
    activeCompanyId: ctx.activeCompanyId,
  });
}
