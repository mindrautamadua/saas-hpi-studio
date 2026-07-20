"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Building2, Target, Users, TrendingUp, TrendingDown, Minus, AlertTriangle, ArrowRight,
  Layers, X, Loader2, ChevronRight, Gauge, Sparkles, ShieldAlert, Lightbulb, ArrowUpRight,
} from "lucide-react";
import { fetchCorporateKpi, fetchDivisionKpis, type CorporateKpi, type DivisionKpiDetail, type TrendPoint } from "@/lib/data";
import { buildInsights, type CorporateInsights, type InsightCard, type InsightAction } from "@/lib/corporateInsights";
import { Card, PagePurpose, HelpTip, SkeletonList } from "@/components/ui";
import { useAuth } from "@/components/AuthContext";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const achColor = (a: number | null) =>
  a == null ? "text-[var(--muted)]" : a >= 100 ? "text-emerald-400" : a >= 80 ? "text-amber-400" : "text-red-400";
const achBar = (a: number | null) =>
  a == null ? "bg-slate-500" : a >= 100 ? "bg-emerald-500" : a >= 80 ? "bg-amber-500" : "bg-red-500";
const achStroke = (a: number | null) =>
  a == null ? "#64748b" : a >= 100 ? "#10b981" : a >= 80 ? "#f59e0b" : "#ef4444";
const dotCls = (a: number | null) =>
  a == null ? "bg-slate-500" : a >= 100 ? "bg-emerald-400" : a >= 90 ? "bg-amber-400" : a >= 80 ? "bg-amber-500" : "bg-red-500";
const heatCls = (a: number | null) => {
  if (a == null) return "bg-[var(--bg-card2)] text-[var(--muted)]";
  if (a >= 100) return "bg-emerald-500/25 text-emerald-300";
  if (a >= 90) return "bg-amber-500/15 text-amber-300";
  if (a >= 80) return "bg-amber-500/25 text-amber-200";
  return "bg-red-500/25 text-red-300";
};
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Badge delta MoM (▲/▼ + poin). */
function Delta({ cur, prev }: { cur: number; prev: number | null }) {
  if (prev == null) return null;
  const d = round1(cur - prev);
  const cls = d > 0 ? "text-emerald-400" : d < 0 ? "text-red-400" : "text-[var(--muted)]";
  const Icon = d > 0 ? TrendingUp : d < 0 ? TrendingDown : Minus;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${cls}`}>
      <Icon className="w-3 h-3" />{d > 0 ? "+" : ""}{d}
    </span>
  );
}

/** Sparkline SVG dari deret bulanan. */
function Sparkline({ series, color, className }: { series: TrendPoint[]; color: string; className?: string }) {
  if (series.length < 2) return null;
  const W = 100, H = 26, P = 2;
  const vals = series.map((s) => s.achievement);
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = max - min || 1;
  const pts = series.map((s, i) => {
    const x = P + (i / (series.length - 1)) * (W - 2 * P);
    const y = H - P - ((s.achievement - min) / span) * (H - 2 * P);
    return `${round1(x)},${round1(y)}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} style={{ width: "100%", height: 26 }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Radar/pentagon chart untuk perspektif BSC (nilai 0–100). */
function Radar({ axes, size = 200 }: { axes: { label: string; value: number }[]; size?: number }) {
  const n = axes.length;
  if (n < 3) return null;
  const cx = size / 2, cy = size / 2, R = size / 2 - 34;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, r: number) => [cx + r * Math.cos(angle(i)), cy + r * Math.sin(angle(i))];
  const poly = (r: number | ((i: number) => number)) =>
    axes.map((_, i) => pt(i, typeof r === "function" ? r(i) : r).map((v) => round1(v)).join(",")).join(" ");
  const valuePoly = poly((i) => (Math.min(100, Math.max(0, axes[i].value)) / 100) * R);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: "100%", maxWidth: size }}>
      {[0.5, 0.75, 1].map((ring) => (
        <polygon key={ring} points={poly(R * ring)} fill="none" stroke="var(--border)" strokeWidth={1} />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, R);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border)" strokeWidth={1} />;
      })}
      <polygon points={valuePoly} fill="rgba(129,140,248,0.25)" stroke="#818cf8" strokeWidth={2} />
      {axes.map((a, i) => {
        const [x, y] = pt(i, R * (Math.min(100, Math.max(0, a.value)) / 100));
        return <circle key={i} cx={x} cy={y} r={2.5} fill="#818cf8" />;
      })}
      {axes.map((a, i) => {
        const [x, y] = pt(i, R + 16);
        return (
          <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
            fontSize={9} fill="var(--muted)" style={{ fontWeight: 600 }}>
            {a.label.length > 16 ? a.label.slice(0, 15) + "…" : a.label}
          </text>
        );
      })}
    </svg>
  );
}

const toneMeta: Record<InsightCard["tone"], { cls: string; icon: typeof TrendingUp; label: string }> = {
  positif: { cls: "text-emerald-400", icon: TrendingUp, label: "Positif" },
  penurunan: { cls: "text-red-400", icon: TrendingDown, label: "Penurunan" },
  risiko: { cls: "text-amber-400", icon: AlertTriangle, label: "Risiko" },
  rekomendasi: { cls: "text-indigo-400", icon: Lightbulb, label: "Rekomendasi" },
};

export default function CorporateDashboard() {
  const router = useRouter();
  const { activeCompany } = useAuth();
  const companyId = activeCompany?.id ?? null;

  const [data, setData] = useState<CorporateKpi | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  // Periode terpilih (null = terakhir). Diisi dari data.periods.
  const [period, setPeriod] = useState<{ tahun: number; bulan: number } | null>(null);

  const [drill, setDrill] = useState<{ divisi: string; perspektif: string | null } | null>(null);
  const [drillRows, setDrillRows] = useState<DivisionKpiDetail[] | null>(null);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;
    setLoading(true); setErr(null);
    fetchCorporateKpi(companyId, period)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setErr(String((e as Error)?.message ?? e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [companyId, period]);

  // Buka drill divisi otomatis bila datang dari Executive AI Insight (?divisi=).
  useEffect(() => {
    const dv = new URLSearchParams(window.location.search).get("divisi");
    if (dv) setDrill({ divisi: dv, perspektif: null });
  }, []);

  useEffect(() => {
    if (!drill || !companyId) return;
    let cancelled = false;
    setDrillRows(null);
    fetchDivisionKpis(companyId, drill.divisi, drill.perspektif)
      .then((r) => { if (!cancelled) setDrillRows(r); })
      .catch(() => { if (!cancelled) setDrillRows([]); });
    return () => { cancelled = true; };
  }, [drill, companyId]);

  const insights: CorporateInsights | null = useMemo(() => (data ? buildInsights(data) : null), [data]);

  const persCols = useMemo(() => {
    const order = ["Financial", "Customer", "Internal Process", "Learning & Growth"];
    const present = new Set((data?.perspektif ?? []).map((p) => p.perspektif));
    const extras = (data?.perspektif ?? []).map((p) => p.perspektif).filter((p) => !order.includes(p));
    return [...order.filter((p) => present.has(p)), ...extras];
  }, [data]);
  const heatLookup = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of data?.heatmap ?? []) m.set(`${c.divisi}||${c.perspektif}`, c.achievement);
    return m;
  }, [data]);

  const periodLabel = data?.period ? `${MONTHS[data.period.bulan] ?? ""} ${data.period.tahun}` : "—";

  // Aksi kartu insight → RCA atau drill divisi.
  const runAction = (a?: InsightAction) => {
    if (!a) return;
    if (a.type === "rca") router.push(`/rca?jf=${encodeURIComponent(a.jobFunction)}`);
    else setDrill({ divisi: a.divisi, perspektif: null });
  };

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        {/* Hero */}
        <Card className="p-6 mb-5 bg-gradient-to-br from-indigo-500/5 to-violet-500/5">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-[var(--foreground)]">Ringkasan Korporat</h2>
              <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                Executive command center kesehatan KPI <span className="text-[var(--foreground)] font-medium">{activeCompany?.nama ?? "entitas"}</span> —
                skor komposit, perspektif Balanced Scorecard, divisi, dan fungsi jabatan. Temukan unit tertinggal, lalu mulai diagnosa akar masalahnya.
              </p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="text-[11px] text-[var(--muted)]">Periode</span>
              {data?.periods && data.periods.length > 0 ? (
                <select
                  value={data.period ? `${data.period.tahun}-${data.period.bulan}` : ""}
                  onChange={(e) => { const [y, m] = e.target.value.split("-").map(Number); setPeriod({ tahun: y, bulan: m }); }}
                  className="text-[11px] text-[var(--foreground)] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-indigo-500/50"
                >
                  {data.periods.map((p) => (
                    <option key={`${p.tahun}-${p.bulan}`} value={`${p.tahun}-${p.bulan}`}>{MONTHS[p.bulan]} {p.tahun}</option>
                  ))}
                </select>
              ) : (
                <span className="text-[11px] text-[var(--muted)] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5">{periodLabel}</span>
              )}
            </div>
          </div>
        </Card>

        <PagePurpose
          className="mb-5"
          maksud="Memberi pimpinan entitas pandangan menyeluruh atas kesehatan kinerja KPI existing, lintas perspektif BSC, divisi, dan fungsi jabatan."
          tujuan="Mengidentifikasi area berkinerja rendah sebagai titik masuk diagnosa (RCA), lalu menghubungkannya langsung ke Diagnostic Engine."
        />

        {loading ? (
          <SkeletonList rows={5} />
        ) : err ? (
          <Card className="p-6 text-sm text-red-400">Gagal memuat: {err}</Card>
        ) : !data?.overall || !insights ? (
          <Card className="p-10 text-center">
            <Layers className="w-8 h-8 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada data KPI untuk entitas ini</p>
            <p className="text-xs text-[var(--muted)] mt-1">Impor data pegawai &amp; KPI di menu Data Pegawai &amp; KPI agar dashboard corporate terisi.</p>
          </Card>
        ) : (
          <>
            {/* Alert banner */}
            {insights.alert && (
              <div className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3.5 ${insights.alert.level === "bad" ? "border-red-500/30 bg-red-500/10" : "border-amber-500/30 bg-amber-500/10"}`}>
                <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${insights.alert.level === "bad" ? "text-red-400" : "text-amber-400"}`} />
                <p className={`text-[12px] font-medium ${insights.alert.level === "bad" ? "text-red-300" : "text-amber-200"}`}>{insights.alert.message}</p>
              </div>
            )}

            {/* Scorecard */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <Target className="w-4 h-4 text-indigo-400" />
                  <Delta cur={data.overall.achievement} prev={data.overall.prev} />
                </div>
                <p className={`nums text-3xl font-bold tracking-tight mt-1 ${achColor(data.overall.achievement)}`}>{data.overall.achievement}%</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">Capaian Korporat (tertimbang)</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><Layers className="w-4 h-4 text-blue-400" /><span className="nums text-2xl font-bold text-[var(--foreground)]">{data.overall.kpi_count}</span></div>
                <p className="text-[11px] text-[var(--muted)] mt-1">KPI Dipantau</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><Users className="w-4 h-4 text-violet-400" /><span className="nums text-2xl font-bold text-[var(--foreground)]">{data.overall.employees}</span></div>
                <p className="text-[11px] text-[var(--muted)] mt-1">Pengemban KPI</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><AlertTriangle className="w-4 h-4 text-red-400" /><span className="nums text-2xl font-bold text-red-400">{data.overall.under_target}</span></div>
                <p className="text-[11px] text-[var(--muted)] mt-1">KPI di Bawah Target</p>
              </Card>
            </div>

            {/* Health Score + Radar  |  Executive Summary */}
            <div className="grid lg:grid-cols-2 gap-3 mb-5">
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Gauge className="w-4 h-4 text-indigo-400" />
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Executive Health Score</p>
                  <HelpTip content="Skor komposit kesehatan = capaian korporat tertimbang (0–100). Radar menampilkan capaian tiap perspektif Balanced Scorecard." />
                </div>
                <div className="flex items-center gap-4">
                  <div className="shrink-0 text-center">
                    <p className={`nums text-4xl font-bold tracking-tight ${insights.health.tone === "good" ? "text-emerald-400" : insights.health.tone === "warn" ? "text-amber-400" : "text-red-400"}`}>{insights.health.score}</p>
                    <p className="text-[10px] text-[var(--muted)]">/ 100</p>
                    <p className={`text-[11px] font-semibold mt-1 ${insights.health.tone === "good" ? "text-emerald-400" : insights.health.tone === "warn" ? "text-amber-400" : "text-red-400"}`}>{insights.health.label}</p>
                  </div>
                  <div className="flex-1 min-w-0 flex justify-center">
                    <Radar axes={data.perspektif.map((p) => ({ label: p.perspektif, value: p.achievement }))} />
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Executive Summary</p>
                  <span className="ml-auto text-[9px] font-semibold text-[var(--muted)] bg-[var(--bg-card2)] border border-[var(--border)] rounded px-1.5 py-0.5">RULE-BASED</span>
                </div>
                <p className="text-[12px] leading-relaxed text-[var(--foreground)]">{insights.narrative}</p>
                <p className="text-[9px] text-[var(--muted)] mt-3">Narasi diturunkan deterministik dari angka periode {periodLabel} — konsisten dengan data di bawah.</p>
              </Card>
            </div>

            {/* Executive KPI Strip — perspektif (command-center cards) */}
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Peta Balanced Scorecard</p>
              <HelpTip content="Capaian tertimbang per perspektif BSC, dengan tren 6 bulan dan perubahan dibanding bulan lalu (MoM)." />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              {data.perspektif.map((p) => (
                <Card key={p.perspektif} className="p-4">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${dotCls(p.achievement)}`} />
                    <p className="text-[11px] font-semibold text-[var(--muted)] truncate">{p.perspektif}</p>
                    <span className="ml-auto"><Delta cur={p.achievement} prev={p.prev} /></span>
                  </div>
                  <p className={`nums text-2xl font-bold mt-1 ${achColor(p.achievement)}`}>{p.achievement}%</p>
                  <Sparkline series={p.series} color={achStroke(p.achievement)} className="mt-1" />
                  <p className="text-[9px] text-[var(--muted)] mt-1">{p.kpi_count} KPI · capaian vs target</p>
                </Card>
              ))}
            </div>

            {/* Insight columns */}
            <div className="grid md:grid-cols-3 gap-3 mb-5">
              <InsightColumn title="Yang Membaik" subtitle="Sinyal positif" icon={TrendingUp} accent="text-emerald-400" cards={insights.membaik} onAction={runAction} />
              <InsightColumn title="Perhatian & Risiko" subtitle="Penurunan & eksposur" icon={ShieldAlert} accent="text-amber-400" cards={insights.risiko} onAction={runAction} />
              <InsightColumn title="Rekomendasi" subtitle="Tindak lanjut → diagnosa" icon={Lightbulb} accent="text-indigo-400" cards={insights.rekomendasi} onAction={runAction} />
            </div>

            {/* Tren korporat */}
            <Card className="p-4 mb-5">
              <div className="flex items-center gap-2 mb-3">
                <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Tren Capaian Korporat</p>
                <HelpTip content="Capaian tertimbang seluruh entitas per bulan." />
              </div>
              <div className="flex items-end gap-2 h-28">
                {data.trend.map((t) => {
                  const base = 60;
                  const h = Math.max(4, Math.min(100, ((t.achievement - base) / (100 - base)) * 100));
                  return (
                    <div key={`${t.tahun}-${t.bulan}`} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                      <span className="text-[10px] font-bold text-[var(--foreground)] nums">{t.achievement}</span>
                      <div className="w-full flex items-end h-full"><div className={`w-full rounded-t ${achBar(t.achievement)}`} style={{ height: `${h}%` }} /></div>
                      <span className="text-[9px] text-[var(--muted)]">{MONTHS[t.bulan]}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-[9px] text-[var(--muted)] mt-2">Skala bar dianchor pada baseline 60% untuk memperjelas pergerakan.</p>
            </Card>

            {/* Heatmap divisi × perspektif */}
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Heatmap Divisi × Perspektif</p>
              <HelpTip content="Capaian tertimbang tiap divisi pada tiap perspektif BSC. Klik nama divisi atau sel untuk melihat detail KPI di baliknya." />
            </div>
            <Card className="p-4 mb-5 overflow-x-auto">
              <table className="w-full text-[11px] min-w-[560px] border-collapse">
                <thead>
                  <tr className="text-[var(--muted)]">
                    <th className="text-left py-2 pr-3 font-semibold">Divisi</th>
                    {persCols.map((p) => <th key={p} className="px-1.5 py-2 font-semibold text-center whitespace-nowrap">{p}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.divisi.map((d) => (
                    <tr key={d.divisi} className="border-t border-[var(--border)]">
                      <td className="py-1.5 pr-3 whitespace-nowrap">
                        <button onClick={() => setDrill({ divisi: d.divisi, perspektif: null })} title={`Lihat detail KPI divisi ${d.divisi}`}
                          className="group inline-flex items-center gap-1 font-semibold text-[var(--foreground)] hover:text-indigo-400 cursor-pointer transition-colors">
                          {d.divisi}
                          <span className="opacity-70"><Delta cur={d.achievement} prev={d.prev} /></span>
                          <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      </td>
                      {persCols.map((p) => {
                        const a = heatLookup.get(`${d.divisi}||${p}`) ?? null;
                        return (
                          <td key={p} className="px-1 py-1 text-center">
                            <button onClick={() => a != null && setDrill({ divisi: d.divisi, perspektif: p })} disabled={a == null}
                              title={a == null ? "" : `Detail KPI ${d.divisi} — ${p}`}
                              className={`inline-block w-full rounded px-1.5 py-1 font-bold nums transition-transform ${heatCls(a)} ${a == null ? "cursor-default" : "cursor-pointer hover:scale-[1.04]"}`}>
                              {a == null ? "—" : a}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {/* Job functions — worst first, hook ke RCA */}
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Fungsi Jabatan — Prioritas Diagnosa</p>
              <HelpTip content="Fungsi jabatan diurutkan dari capaian terendah. Klik 'Mulai Analisa' untuk membuka RCA yang langsung ter-scope ke fungsi tersebut." />
            </div>
            <div className="space-y-2">
              {data.job_functions.map((j) => (
                <Card key={j.job_function} className="p-3 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-[var(--foreground)] truncate">{j.job_function}</p>
                      <Delta cur={j.achievement} prev={j.prev} />
                      <span className="text-[10px] text-[var(--muted)]">{j.kpi_count} KPI · {j.employees} pegawai</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--border)] mt-1.5 overflow-hidden max-w-md">
                      <div className={`h-full ${achBar(j.achievement)}`} style={{ width: `${Math.min(100, j.achievement)}%` }} />
                    </div>
                  </div>
                  <span className={`nums text-lg font-bold w-16 text-right ${achColor(j.achievement)}`}>{j.achievement}%</span>
                  <button onClick={() => router.push(`/rca?jf=${encodeURIComponent(j.job_function)}`)} title={`Mulai diagnosa RCA untuk fungsi ${j.job_function}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold cursor-pointer transition-colors shrink-0">
                    Mulai Analisa <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </Card>
              ))}
            </div>
          </>
        )}
      </motion.div>

      {drill && (
        <DrillModal divisi={drill.divisi} perspektif={drill.perspektif} period={periodLabel} rows={drillRows} onClose={() => setDrill(null)} />
      )}
    </div>
  );
}

function InsightColumn({
  title, subtitle, icon: Icon, accent, cards, onAction,
}: {
  title: string; subtitle: string; icon: typeof TrendingUp; accent: string;
  cards: InsightCard[]; onAction: (a?: InsightAction) => void;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`w-4 h-4 ${accent}`} />
        <div>
          <p className="text-[11px] font-bold text-[var(--foreground)] leading-none">{title}</p>
          <p className="text-[9px] text-[var(--muted)] mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-2">
        {cards.length === 0 ? (
          <p className="text-[11px] text-[var(--muted)] py-2">Tidak ada.</p>
        ) : cards.map((c, i) => {
          const tm = toneMeta[c.tone];
          const TIcon = tm.icon;
          return (
            <div key={i} className="rounded-lg border border-[var(--border)] bg-[var(--bg-card2)] p-2.5">
              <div className="flex items-center gap-1.5">
                <TIcon className={`w-3 h-3 ${tm.cls}`} />
                <span className={`text-[9px] font-bold uppercase tracking-wider ${tm.cls}`}>{tm.label}</span>
              </div>
              <p className="text-[11px] font-semibold text-[var(--foreground)] mt-1 leading-snug">{c.title}</p>
              <p className="text-[10px] text-[var(--muted)] mt-0.5 leading-snug">{c.detail}</p>
              {c.action && (
                <button onClick={() => onAction(c.action)}
                  className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors">
                  {c.action.type === "rca" ? "Mulai Analisa" : "Lihat KPI"} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function DrillModal({
  divisi, perspektif, period, rows, onClose,
}: {
  divisi: string; perspektif: string | null; period: string;
  rows: DivisionKpiDetail[] | null; onClose: () => void;
}) {
  const avg = rows && rows.length ? round1(rows.reduce((a, r) => a + (r.achievement ?? 0), 0) / rows.length) : null;
  const under = rows ? rows.filter((r) => (r.achievement ?? 0) < 100).length : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[var(--border-md)] bg-[var(--bg-card)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 p-4 border-b border-[var(--border)]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Building2 className="w-4 h-4 text-indigo-400 shrink-0" />
              <h3 className="text-sm font-bold text-[var(--foreground)]">{divisi}</h3>
              {perspektif && <span className="text-[10px] font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded px-2 py-0.5">{perspektif}</span>}
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-1">
              Detail KPI · periode {period}
              {avg != null && <> · rata-rata <span className={achColor(avg)}>{avg}%</span> · {under} di bawah target</>}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] transition-colors shrink-0"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {rows === null ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--muted)]"><Loader2 className="w-4 h-4 animate-spin" /> Memuat detail…</div>
          ) : rows.length === 0 ? (
            <p className="text-sm text-[var(--muted)] text-center py-10">Tidak ada KPI dengan realisasi untuk divisi ini.</p>
          ) : (
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-[var(--muted)] text-left border-b border-[var(--border)]">
                  <th className="pb-2 pr-2 font-semibold">KPI</th>
                  {!perspektif && <th className="pb-2 px-2 font-semibold whitespace-nowrap">Perspektif</th>}
                  <th className="pb-2 px-2 text-right font-semibold">Sasaran</th>
                  <th className="pb-2 px-2 text-right font-semibold">Realisasi</th>
                  <th className="pb-2 pl-2 text-right font-semibold">Capaian</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.kode_kpi} className="border-b border-[var(--border)]/50">
                    <td className="py-2 pr-2">
                      <span className="font-semibold text-[var(--foreground)]">{r.kpi}</span>
                      <span className="text-[9px] text-[var(--muted)] ml-1.5 uppercase">{r.kode_kpi}</span>
                      <span className="block text-[9px] text-[var(--muted)]">{r.n_pengemban} pengemban{r.satuan ? ` · ${r.satuan}` : ""}</span>
                    </td>
                    {!perspektif && <td className="py-2 px-2 text-[var(--muted)] whitespace-nowrap">{r.perspektif ?? "—"}</td>}
                    <td className="py-2 px-2 text-right nums text-[var(--muted)]">{r.avg_sasaran ?? "—"}</td>
                    <td className="py-2 px-2 text-right nums text-[var(--muted)]">{r.avg_realisasi ?? "—"}</td>
                    <td className={`py-2 pl-2 text-right nums font-bold ${achColor(r.achievement)}`}>{r.achievement != null ? `${r.achievement}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
