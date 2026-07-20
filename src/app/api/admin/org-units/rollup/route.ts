import { getServiceClient } from "@/lib/supabase";
import { requireCompany } from "@/lib/authServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface OrgUnitRollup {
  unit_id: string;
  /** engagement yang di-scope tepat ke unit ini (bukan turunannya). */
  self_count: number;
  /** engagement di unit ini + seluruh sub-unit (via path). */
  subtree_count: number;
  /** rata-rata avgAchievement seluruh engagement subtree yang punya kpi_snapshot (null bila tak ada). */
  subtree_avg_achievement: number | null;
}

/** GET — agregasi performa engagement per org unit (roll-up naik lewat materialized path).
 *  Dibaca semua anggota company. */
export async function GET(request: Request) {
  const gate = await requireCompany(new URL(request.url).searchParams.get("companyId"));
  if (!gate.ok) return gate.response;
  try {
    const sb = getServiceClient();
    const [{ data: units }, { data: engs }] = await Promise.all([
      sb.from("bpc_org_units").select("id, path").eq("company_id", gate.auth.companyId),
      sb.from("bpc_engagements").select("org_unit_id, kpi_snapshot").eq("company_id", gate.auth.companyId).not("org_unit_id", "is", null),
    ]);

    // path unit → id, untuk memetakan setiap prefix (ancestor) engagement ke unit-nya.
    const pathToId = new Map<string, string>();
    const idToPath = new Map<string, string>();
    for (const u of units ?? []) { pathToId.set(u.path as string, u.id as string); idToPath.set(u.id as string, u.path as string); }

    // Akumulator per unit id.
    const acc = new Map<string, { self: number; sub: number; achSum: number; achN: number }>();
    const bump = (id: string) => acc.get(id) ?? acc.set(id, { self: 0, sub: 0, achSum: 0, achN: 0 }).get(id)!;

    for (const e of engs ?? []) {
      const path = idToPath.get(e.org_unit_id as string);
      if (!path) continue; // unit terhapus setelah SET NULL — abaikan
      // avgAchievement dari snapshot (bila ada).
      const meta = (e.kpi_snapshot as { meta?: { avgAchievement?: number } } | null)?.meta;
      const ach = typeof meta?.avgAchievement === "number" ? meta.avgAchievement : null;

      // Unit tepat (self).
      bump(e.org_unit_id as string).self += 1;
      // Roll-up ke unit ini + semua ancestor: tiap prefix path yang ada di pathToId.
      const segs = path.split(".");
      let prefix = "";
      for (const s of segs) {
        prefix = prefix ? `${prefix}.${s}` : s;
        const uid = pathToId.get(prefix);
        if (!uid) continue;
        const a = bump(uid);
        a.sub += 1;
        if (ach !== null) { a.achSum += ach; a.achN += 1; }
      }
    }

    const rollups: OrgUnitRollup[] = [...acc.entries()].map(([unit_id, a]) => ({
      unit_id,
      self_count: a.self,
      subtree_count: a.sub,
      subtree_avg_achievement: a.achN ? Math.round((a.achSum / a.achN) * 10) / 10 : null,
    }));
    return Response.json({ rollups });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal menghitung roll-up." }, { status: 500 });
  }
}
