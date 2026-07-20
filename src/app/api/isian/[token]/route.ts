import { getServiceClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — metadata isian (tanpa secret code): untuk merender gerbang code. */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  try {
    const sb = getServiceClient();
    const { data: p } = await sb
      .from("bpc_participants")
      .select("id, status, engagement_id, nama")
      .eq("token", token)
      .maybeSingle();
    if (!p) return Response.json({ ok: false, error: "Link tidak valid." }, { status: 404 });

    const { data: eng } = await sb
      .from("bpc_engagements")
      .select("title, deadline")
      .eq("id", p.engagement_id)
      .maybeSingle();

    const deadline = eng?.deadline ?? null;
    const expired = deadline ? new Date(deadline).getTime() < Date.now() : false;
    return Response.json({
      ok: true,
      title: eng?.title ?? "Penilaian",
      namaHint: p.nama ? `${p.nama.split(" ")[0]}…` : null,
      deadline,
      expired,
      status: p.status,
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Gagal." }, { status: 500 });
  }
}
