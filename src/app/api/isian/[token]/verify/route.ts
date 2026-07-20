import { getServiceClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST {code} — validasi secret code & deadline, kembalikan data isian + draft tersimpan. */
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  let body: { code?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code) return Response.json({ error: "Secret code wajib diisi." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { data: p } = await sb.from("bpc_participants").select("*").eq("token", token).maybeSingle();
    if (!p) return Response.json({ error: "Link tidak valid." }, { status: 404 });
    if ((p.secret_code as string).toUpperCase() !== code) {
      return Response.json({ error: "Secret code salah." }, { status: 401 });
    }

    const { data: eng } = await sb
      .from("bpc_engagements")
      .select("title, business_goal, deadline, client_unit")
      .eq("id", p.engagement_id)
      .maybeSingle();

    const deadline = eng?.deadline ?? null;
    if (deadline && new Date(deadline).getTime() < Date.now()) {
      return Response.json({ error: "Batas waktu pengisian telah lewat.", expired: true }, { status: 403 });
    }

    const { data: sub } = await sb
      .from("bpc_rca_assessments")
      .select("responses, kpi_comments, context_notes")
      .eq("participant_id", p.id)
      .maybeSingle();

    return Response.json({
      participant: { id: p.id, nama: p.nama, jabatan: p.jabatan, divisi: p.divisi, kpis: p.kpis, status: p.status },
      engagement: { title: eng?.title ?? "", business_goal: eng?.business_goal ?? null, client_unit: eng?.client_unit ?? null, deadline },
      submission: sub ?? null,
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal." }, { status: 500 });
  }
}
