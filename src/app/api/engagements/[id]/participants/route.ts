import { getServiceClient } from "@/lib/supabase";
import { genToken, genCode } from "@/lib/tokens";
import { requireEngagement, canWrite } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ResolverRow {
  nik_sap: string; nama: string; jabatan: string | null; divisi: string | null;
  kode_kpi: string; kpi: string; satuan: string | null; sasaran: number | null; realisasi: number | null; achievement: number | null;
}

/** GET — daftar partisipan + status & submission (untuk konsultan). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const { data: parts, error } = await sb
      .from("bpc_participants")
      .select("*")
      .eq("engagement_id", id)
      .order("nama");
    if (error) throw error;

    const ids = (parts ?? []).map((p) => p.id);
    const subMap: Record<string, unknown> = {};
    if (ids.length) {
      const { data: subs } = await sb
        .from("bpc_rca_assessments")
        .select("participant_id, responses, kpi_comments, context_notes, updated_at")
        .in("participant_id", ids);
      for (const s of subs ?? []) subMap[s.participant_id as string] = s;
    }

    const participants = (parts ?? []).map((p) => ({
      id: p.id, nik_sap: p.nik_sap, nama: p.nama, jabatan: p.jabatan, divisi: p.divisi,
      kpis: p.kpis, token: p.token, secret_code: p.secret_code, status: p.status,
      submitted_at: p.submitted_at,
      submission: subMap[p.id] ?? null,
    }));
    return Response.json({ participants });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal memuat partisipan." }, { status: 500 });
  }
}

/** POST — generate partisipan dari KPI terpilih engagement (idempoten: lewati nik yang sudah ada). */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const gate = await requireEngagement(id);
  if (!gate.ok) return gate.response;
  if (!canWrite(gate.auth.role)) return Response.json({ error: "Peran viewer tidak boleh membuat partisipan." }, { status: 403 });
  try {
    const sb = getServiceClient();
    const eng = gate.engagement;

    const snap = eng.kpi_snapshot as { jobFunction?: string; divisions?: string[]; kpis?: { kode_kpi: string }[]; meta?: { year?: number | null } } | null;
    if (!eng.company_id || !snap?.jobFunction || !snap?.kpis?.length) {
      return Response.json({ error: "Engagement belum terhubung ke job function/KPI. Pilih KPI saat membuat engagement." }, { status: 400 });
    }
    const codes = snap.kpis.map((k) => k.kode_kpi);

    const { data: rows, error: e2 } = await sb.rpc("bpc_own_engagement_participants", {
      p_company_id: eng.company_id,
      p_job_function: snap.jobFunction,
      p_divisions: snap.divisions && snap.divisions.length ? snap.divisions : null,
      p_kpi_codes: codes,
      // Ikut tahun yang dianalisa di engagement (bukan selalu tahun terbaru).
      p_tahun: snap.meta?.year ?? null,
    });
    if (e2) throw e2;

    // group rows per nik
    const byNik = new Map<string, { nik_sap: string; nama: string; jabatan: string | null; divisi: string | null; kpis: Record<string, unknown>[] }>();
    for (const r of (rows ?? []) as ResolverRow[]) {
      let g = byNik.get(r.nik_sap);
      if (!g) { g = { nik_sap: r.nik_sap, nama: r.nama, jabatan: r.jabatan, divisi: r.divisi, kpis: [] }; byNik.set(r.nik_sap, g); }
      g.kpis.push({ kode_kpi: r.kode_kpi, kpi: r.kpi, satuan: r.satuan, sasaran: r.sasaran, realisasi: r.realisasi, achievement: r.achievement });
    }

    const { data: existing } = await sb.from("bpc_participants").select("nik_sap").eq("engagement_id", id);
    const have = new Set((existing ?? []).map((x) => x.nik_sap));

    const toInsert = [...byNik.values()]
      .filter((g) => !have.has(g.nik_sap))
      .map((g) => ({
        engagement_id: id, nik_sap: g.nik_sap, nama: g.nama, jabatan: g.jabatan, divisi: g.divisi,
        kpis: g.kpis, token: genToken(), secret_code: genCode(), status: "pending",
      }));

    if (toInsert.length) {
      const { error: e3 } = await sb.from("bpc_participants").insert(toInsert);
      if (e3) throw e3;
    }

    return Response.json({ created: toInsert.length, total: byNik.size });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal membuat partisipan." }, { status: 500 });
  }
}
