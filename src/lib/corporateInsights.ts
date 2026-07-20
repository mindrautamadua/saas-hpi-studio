/**
 * Insight engine korporat — deterministik (rule-based), TIDAK memakai model generatif.
 * Menerima agregat CorporateKpi lalu menurunkan: health score, narasi ringkas, serta
 * kartu Membaik / Perhatian-Risiko / Rekomendasi. Setiap kartu bisa membawa "action"
 * untuk menjembatani monitoring → diagnosa (RCA) atau drill-down divisi.
 */
import type { CorporateKpi } from "./data";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export type InsightAction =
  | { type: "rca"; jobFunction: string }
  | { type: "drill"; divisi: string };

export interface InsightCard {
  tone: "positif" | "penurunan" | "risiko" | "rekomendasi";
  title: string;
  detail: string;
  action?: InsightAction;
}

export interface HealthScore {
  score: number;                 // 0–100
  label: string;                 // Sangat Sehat / Sehat / Perlu Perhatian / Kritis
  tone: "good" | "warn" | "bad";
}

export interface CorporateInsights {
  health: HealthScore;
  narrative: string;
  alert: { level: "warn" | "bad"; message: string } | null;
  membaik: InsightCard[];
  risiko: InsightCard[];
  rekomendasi: InsightCard[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const delta = (cur: number, prev: number | null) => (prev == null ? null : round1(cur - prev));
const pct = (n: number) => `${n}%`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`;

export function healthOf(score: number): HealthScore {
  if (score >= 95) return { score, label: "Sangat Sehat", tone: "good" };
  if (score >= 85) return { score, label: "Sehat", tone: "good" };
  if (score >= 75) return { score, label: "Perlu Perhatian", tone: "warn" };
  return { score, label: "Kritis", tone: "bad" };
}

export function buildInsights(data: CorporateKpi): CorporateInsights | null {
  if (!data.overall) return null;

  const score = Math.round(data.overall.achievement);
  const health = healthOf(score);
  const dOverall = delta(data.overall.achievement, data.overall.prev);
  const periodLabel = data.period ? `${MONTHS[data.period.bulan] ?? ""} ${data.period.tahun}` : "periode terakhir";

  // ── Narasi ringkas ─────────────────────────────────────────────
  const worstPersp = [...data.perspektif].sort((a, b) => a.achievement - b.achievement)[0];
  const worstDiv = data.divisi[0]; // sudah terurut terlemah dulu dari RPC
  const dirTxt = dOverall == null ? "" : dOverall > 0 ? `naik ${signed(dOverall)} poin MoM` : dOverall < 0 ? `turun ${dOverall} poin MoM` : "stabil MoM";
  const narrative =
    `Per ${periodLabel}, capaian korporat ${pct(data.overall.achievement)} (${health.label}${dirTxt ? `, ${dirTxt}` : ""}). ` +
    (worstPersp ? `Perspektif terlemah: ${worstPersp.perspektif} (${pct(worstPersp.achievement)}). ` : "") +
    `${data.overall.under_target} KPI di bawah target. ` +
    (worstDiv ? `Divisi paling perlu perhatian: ${worstDiv.divisi} (${pct(worstDiv.achievement)}).` : "");

  // ── Alert banner ──────────────────────────────────────────────
  let alert: CorporateInsights["alert"] = null;
  if (score < 80) {
    alert = { level: "bad", message: `Capaian korporat ${pct(score)} — di bawah ambang sehat (80%). Perlu tindakan prioritas.` };
  } else if (dOverall != null && dOverall <= -1) {
    alert = { level: "warn", message: `Capaian korporat turun ${dOverall} poin dibanding bulan lalu (${pct(data.overall.prev!)} → ${pct(data.overall.achievement)}).` };
  } else if (worstPersp && worstPersp.achievement < 80) {
    alert = { level: "warn", message: `Perspektif ${worstPersp.perspektif} di ${pct(worstPersp.achievement)} — di bawah ambang 80%.` };
  }

  // ── Yang Membaik ──────────────────────────────────────────────
  const membaik: InsightCard[] = [];
  for (const p of data.perspektif) {
    const d = delta(p.achievement, p.prev);
    if (d != null && d >= 0.5) membaik.push({ tone: "positif", title: `Perspektif ${p.perspektif} membaik ${signed(d)} poin`, detail: `Capaian ${pct(p.achievement)} (bulan lalu ${pct(p.prev!)}).` });
  }
  for (const dv of [...data.divisi].filter((x) => x.prev != null).sort((a, b) => (b.achievement - (b.prev ?? 0)) - (a.achievement - (a.prev ?? 0))).slice(0, 2)) {
    const d = delta(dv.achievement, dv.prev)!;
    if (d >= 1) membaik.push({ tone: "positif", title: `${dv.divisi} naik ${signed(d)} poin`, detail: `Capaian ${pct(dv.achievement)} MoM.`, action: { type: "drill", divisi: dv.divisi } });
  }
  if (!membaik.length) {
    const best = [...data.perspektif].sort((a, b) => b.achievement - a.achievement)[0];
    if (best) membaik.push({ tone: "positif", title: `${best.perspektif} tertinggi`, detail: `Capaian ${pct(best.achievement)} — perspektif terkuat.` });
  }

  // ── Perhatian & Risiko ────────────────────────────────────────
  const risiko: InsightCard[] = [];
  // Divisi turun MoM tajam.
  for (const dv of data.divisi) {
    const d = delta(dv.achievement, dv.prev);
    if (d != null && d <= -1) risiko.push({ tone: "penurunan", title: `${dv.divisi} turun ${d} poin`, detail: `Capaian ${pct(dv.achievement)} (bulan lalu ${pct(dv.prev!)}).`, action: { type: "drill", divisi: dv.divisi } });
  }
  // Divisi di bawah ambang.
  for (const dv of data.divisi.filter((x) => x.achievement < 85).slice(0, 3)) {
    if (!risiko.some((r) => r.title.startsWith(dv.divisi))) risiko.push({ tone: "risiko", title: `${dv.divisi} di bawah 85%`, detail: `Capaian ${pct(dv.achievement)} · ${dv.kpi_count} KPI · ${dv.employees} pegawai.`, action: { type: "drill", divisi: dv.divisi } });
  }
  // Perspektif di bawah ambang.
  for (const p of data.perspektif.filter((x) => x.achievement < 85)) {
    risiko.push({ tone: "risiko", title: `Perspektif ${p.perspektif} lemah`, detail: `Capaian ${pct(p.achievement)} — angkat KPI di perspektif ini.` });
  }

  // ── Rekomendasi (→ diagnosa) ──────────────────────────────────
  const rekomendasi: InsightCard[] = [];
  for (const jf of data.job_functions.slice(0, 2)) {
    rekomendasi.push({
      tone: "rekomendasi",
      title: `Diagnosa fungsi ${jf.job_function}`,
      detail: `Capaian terendah ${pct(jf.achievement)} (${jf.kpi_count} KPI, ${jf.employees} pegawai). Jalankan RCA untuk temukan akar masalah.`,
      action: { type: "rca", jobFunction: jf.job_function },
    });
  }
  if (worstPersp && worstPersp.achievement < 90) {
    rekomendasi.push({ tone: "rekomendasi", title: `Fokus perspektif ${worstPersp.perspektif}`, detail: `Perspektif ini menahan skor korporat — prioritaskan KPI di dalamnya.` });
  }

  return { health, narrative, alert, membaik: membaik.slice(0, 4), risiko: risiko.slice(0, 5), rekomendasi: rekomendasi.slice(0, 3) };
}

// ── Tanya Eksekutif — Q&A akar masalah, deterministik dari agregat ──────────────

export interface ExecChip { label: string; action: InsightAction }
export interface ExecQuestion { q: string; a: string; chips: ExecChip[] }

/** Divisi terlemah pada sebuah perspektif (dari heatmap). */
function weakestDivInPerspektif(data: CorporateKpi, perspektif: string, n = 3) {
  return data.heatmap
    .filter((h) => h.perspektif === perspektif)
    .sort((a, b) => a.achievement - b.achievement)
    .slice(0, n);
}

export function buildExecutiveQuestions(data: CorporateKpi): ExecQuestion[] {
  if (!data.overall) return [];
  const out: ExecQuestion[] = [];
  const dOverall = delta(data.overall.achievement, data.overall.prev);
  const trend = data.trend;

  // 1. Arah kinerja.
  if (trend.length) {
    const first = trend[0], last = trend[trend.length - 1];
    out.push({
      q: "Bagaimana arah kinerja korporat bulan ini?",
      a: `Capaian korporat ${pct(data.overall.achievement)} — ${dOverall == null ? "tanpa pembanding" : dOverall > 0 ? `naik ${signed(dOverall)} poin` : dOverall < 0 ? `turun ${dOverall} poin` : "stabil"} dibanding bulan lalu. ` +
        `Sepanjang ${trend.length} bulan terakhir bergerak dari ${pct(first.achievement)} ke ${pct(last.achievement)} (${round1(last.achievement - first.achievement) >= 0 ? "+" : ""}${round1(last.achievement - first.achievement)} poin). ` +
        `${data.overall.under_target} dari ${data.overall.kpi_count} KPI masih di bawah target.`,
      chips: [],
    });
  }

  // 2. Perspektif penahan skor.
  const worstP = [...data.perspektif].sort((a, b) => a.achievement - b.achievement)[0];
  if (worstP) {
    const weak = weakestDivInPerspektif(data, worstP.perspektif);
    out.push({
      q: "Perspektif mana yang paling menahan skor korporat?",
      a: `${worstP.perspektif} — capaian ${pct(worstP.achievement)}${worstP.prev != null ? ` (${signed(delta(worstP.achievement, worstP.prev)!)} poin MoM)` : ""}. ` +
        (weak.length ? `Divisi terlemah di perspektif ini: ${weak.map((w) => `${w.divisi} (${pct(w.achievement)})`).join(", ")}.` : ""),
      chips: weak.map((w) => ({ label: `KPI ${w.divisi}`, action: { type: "drill", divisi: w.divisi } as InsightAction })),
    });
  }

  // 3. Divisi paling perlu perhatian.
  const worstDivs = data.divisi.slice(0, 3);
  if (worstDivs.length) {
    out.push({
      q: "Divisi mana yang paling perlu perhatian?",
      a: worstDivs.map((d) => {
        const weakP = [...data.heatmap.filter((h) => h.divisi === d.divisi)].sort((a, b) => a.achievement - b.achievement)[0];
        return `${d.divisi} ${pct(d.achievement)}${weakP ? ` (terlemah: ${weakP.perspektif} ${pct(weakP.achievement)})` : ""}`;
      }).join("; ") + ".",
      chips: worstDivs.map((d) => ({ label: `KPI ${d.divisi}`, action: { type: "drill", divisi: d.divisi } as InsightAction })),
    });
  }

  // 4. Prioritas diagnosa (job function).
  const worstJf = data.job_functions.slice(0, 3);
  if (worstJf.length) {
    out.push({
      q: "Fungsi jabatan mana yang harus didiagnosa lebih dulu?",
      a: `Urutan capaian terendah: ${worstJf.map((j) => `${j.job_function} (${pct(j.achievement)})`).join(", ")}. ` +
        `Jalankan RCA pada fungsi teratas untuk menemukan akar masalah lewat Behavior Engineering Model.`,
      chips: worstJf.map((j) => ({ label: `Analisa ${j.job_function}`, action: { type: "rca", jobFunction: j.job_function } as InsightAction })),
    });
  }

  // 5. Konsentrasi KPI di bawah target.
  const redByDiv = new Map<string, number>();
  for (const h of data.heatmap) if (h.achievement < 100) redByDiv.set(h.divisi, (redByDiv.get(h.divisi) ?? 0) + 1);
  const topRed = [...redByDiv.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (topRed.length) {
    out.push({
      q: "Di mana KPI di bawah target paling terkonsentrasi?",
      a: `${data.overall.under_target} KPI di bawah target secara korporat. Konsentrasi tertinggi (sel di bawah 100% pada heatmap): ` +
        topRed.map(([d, n]) => `${d} (${n})`).join(", ") + ".",
      chips: topRed.map(([d]) => ({ label: `KPI ${d}`, action: { type: "drill", divisi: d } as InsightAction })),
    });
  }

  return out;
}

/**
 * Simulasi skenario ilustratif (ceteris paribus): proksi skor korporat sebagai
 * rata-rata capaian perspektif ditimbang jumlah KPI. Mengembalikan skor proyeksi
 * bila satu perspektif diubah ke `target`. Bersifat estimasi, bukan angka resmi.
 */
export function simulatePerspektif(data: CorporateKpi, perspektif: string, target: number): { baseline: number; projected: number } | null {
  if (!data.perspektif.length) return null;
  const totalW = data.perspektif.reduce((s, p) => s + p.kpi_count, 0) || 1;
  const baseline = round1(data.perspektif.reduce((s, p) => s + p.achievement * p.kpi_count, 0) / totalW);
  const projected = round1(
    data.perspektif.reduce((s, p) => s + (p.perspektif === perspektif ? target : p.achievement) * p.kpi_count, 0) / totalW,
  );
  return { baseline, projected };
}
