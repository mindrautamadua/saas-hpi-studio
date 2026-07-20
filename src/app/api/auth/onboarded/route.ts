import { requireSession } from "@/lib/authServer";
import { getServiceClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST — tandai user journey sudah dipahami (set onboarded_at). Body kosong. */
export async function POST() {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const { error } = await getServiceClient().from("app_users").update({ onboarded_at: new Date().toISOString() }).eq("id", gate.user.id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) {
    const msg = (e as { message?: string })?.message ?? "Gagal menyimpan status.";
    return Response.json({ error: msg }, { status: 500 });
  }
}
