import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = new Set(["on_track", "watch", "at_risk"]);

/** Ekstrak pesan dari Error maupun PostgrestError (yang bukan instanceof Error). */
function errMsg(e: unknown, fallback: string): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return fallback;
}

/** GET — review yang tersimpan untuk satu scope (company + optional jobFunction). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jobFunction = url.searchParams.get("jobFunction");
  const gate = await requireCompany(url.searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  const companyId = gate.auth.companyId;
  try {
    const sb = getServiceClient();
    let q = sb.from("bpc_kpi_reviews").select("*").eq("company_id", companyId);
    if (jobFunction) q = q.eq("job_function", jobFunction);
    const { data, error } = await q;
    if (error) throw error;
    return Response.json({ reviews: data ?? [] });
  } catch (e) {
    return Response.json({ error: errMsg(e, "Gagal memuat review.") }, { status: 500 });
  }
}

/** POST — upsert review satu orang (unik per company_id + nik_sap). */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const nikSap = body.nikSap as string | undefined;
  if (!nikSap) return Response.json({ error: "nikSap wajib." }, { status: 400 });

  const gate = await requireCompany((body.companyId as string | undefined) ?? null);
  if (!gate.ok) return gate.response;
  // viewer tidak boleh menulis review.
  if (gate.auth.role === "viewer") return Response.json({ error: "Peran viewer tidak boleh menyimpan review." }, { status: 403 });
  const companyId = gate.auth.companyId;

  const status = (body.status as string | undefined) ?? "watch";
  if (!STATUSES.has(status)) return Response.json({ error: "status tidak valid." }, { status: 400 });

  const row = {
    company_id: companyId,
    nik_sap: nikSap,
    nama: (body.nama as string | null) ?? null,
    jabatan: (body.jabatan as string | null) ?? null,
    divisi: (body.divisi as string | null) ?? null,
    job_function: (body.jobFunction as string | null) ?? null,
    period_year: (body.periodYear as number | null) ?? null,
    period_month: (body.periodMonth as number | null) ?? null,
    status,
    note: (body.note as string | null) ?? null,
    ai_insight: (body.aiInsight as unknown) ?? null,
    // reviewer diambil dari sesi, bukan dari klien.
    reviewer: gate.auth.user.nama ?? gate.auth.user.username,
    avg_achievement: (body.avgAchievement as number | null) ?? null,
  };

  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("bpc_kpi_reviews")
      .upsert(row, { onConflict: "company_id,nik_sap" })
      .select("*")
      .single();
    if (error) throw error;
    return Response.json({ review: data });
  } catch (e) {
    return Response.json({ error: errMsg(e, "Gagal menyimpan review.") }, { status: 500 });
  }
}
