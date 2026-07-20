import { getServiceClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST {code, responses, kpi_comments, context_notes} — simpan isian karyawan (validasi code + deadline). */
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  let body: { code?: unknown; responses?: unknown; kpi_comments?: unknown; context_notes?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: "Body tidak valid." }, { status: 400 }); }
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code) return Response.json({ error: "Secret code wajib." }, { status: 400 });

  try {
    const sb = getServiceClient();
    const { data: p } = await sb.from("bpc_participants").select("*").eq("token", token).maybeSingle();
    if (!p) return Response.json({ error: "Link tidak valid." }, { status: 404 });
    if ((p.secret_code as string).toUpperCase() !== code) return Response.json({ error: "Secret code salah." }, { status: 401 });

    const { data: eng } = await sb.from("bpc_engagements").select("deadline").eq("id", p.engagement_id).maybeSingle();
    if (eng?.deadline && new Date(eng.deadline).getTime() < Date.now()) {
      return Response.json({ error: "Batas waktu pengisian telah lewat." }, { status: 403 });
    }

    const payload = {
      engagement_id: p.engagement_id,
      participant_id: p.id,
      title: "Isian Karyawan",
      responses: (body.responses ?? {}) as Record<string, unknown>,
      kpi_comments: (body.kpi_comments ?? {}) as Record<string, unknown>,
      context_notes: typeof body.context_notes === "string" ? body.context_notes : null,
    };

    const { data: existing } = await sb
      .from("bpc_rca_assessments")
      .select("id")
      .eq("participant_id", p.id)
      .maybeSingle();

    if (existing) {
      const { error } = await sb.from("bpc_rca_assessments").update(payload).eq("id", existing.id);
      if (error) throw error;
    } else {
      const { error } = await sb.from("bpc_rca_assessments").insert(payload);
      if (error) throw error;
    }

    await sb.from("bpc_participants").update({ status: "submitted", submitted_at: new Date().toISOString() }).eq("id", p.id);

    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menyimpan." }, { status: 500 });
  }
}
