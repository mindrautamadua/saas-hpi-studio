"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Trophy, TrendingUp, TrendingDown, Minus, Target, Coins, FileText, Layers, ArrowRight } from "lucide-react";
import { fetchOutcome, type OutcomeItem, type EngagementStatus } from "@/lib/data";
import { Card, PagePurpose, HelpTip, SkeletonList } from "@/components/ui";
import { useAuth } from "@/components/AuthContext";

const STATUS_META: Record<EngagementStatus, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-slate-500/10 border-slate-500/20 text-slate-400" },
  diagnosing: { label: "Diagnosa", cls: "bg-amber-500/10 border-amber-500/20 text-amber-400" },
  solution: { label: "Solusi", cls: "bg-blue-500/10 border-blue-500/20 text-blue-400" },
  done: { label: "Selesai", cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" },
};

const achColor = (a: number | null) => (a == null ? "text-[var(--muted)]" : a >= 100 ? "text-emerald-400" : a >= 80 ? "text-amber-400" : "text-red-400");
function rp(n: number): string {
  if (n >= 1e9) return `Rp ${(n / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
  if (n >= 1e6) return `Rp ${(n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

function DeltaBadge({ d }: { d: number | null }) {
  if (d == null) return <span className="text-[11px] text-[var(--muted)]">—</span>;
  const cls = d > 0 ? "text-emerald-400" : d < 0 ? "text-red-400" : "text-[var(--muted)]";
  const Icon = d > 0 ? TrendingUp : d < 0 ? TrendingDown : Minus;
  return <span className={`inline-flex items-center gap-0.5 text-[12px] font-bold ${cls}`}><Icon className="w-3.5 h-3.5" />{d > 0 ? "+" : ""}{d} poin</span>;
}

export default function OutcomePage() {
  const router = useRouter();
  const { activeCompany } = useAuth();
  const companyId = activeCompany?.id ?? null;

  const [items, setItems] = useState<OutcomeItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;
    setItems(null); setErr(null);
    fetchOutcome(companyId)
      .then((r) => { if (!cancelled) setItems(r); })
      .catch((e) => { if (!cancelled) setErr(String((e as Error)?.message ?? e)); });
    return () => { cancelled = true; };
  }, [companyId]);

  const withImpact = useMemo(() => (items ?? []).filter((i) => i.has_impact && i.delta != null), [items]);
  const summary = useMemo(() => {
    const positive = withImpact.filter((i) => (i.delta ?? 0) > 0).length;
    const avgDelta = withImpact.length ? Math.round((withImpact.reduce((a, i) => a + (i.delta ?? 0), 0) / withImpact.length) * 10) / 10 : null;
    const benefit = (items ?? []).reduce((a, i) => a + i.benefit, 0);
    return { total: items?.length ?? 0, measured: withImpact.length, positive, avgDelta, benefit };
  }, [items, withImpact]);

  const maxAbsDelta = useMemo(() => Math.max(1, ...withImpact.map((i) => Math.abs(i.delta ?? 0))), [withImpact]);

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card className="p-6 mb-5 bg-gradient-to-br from-emerald-500/5 to-cyan-500/5">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0"><Trophy className="w-5 h-5 text-emerald-400" /></div>
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-[var(--foreground)]">Portofolio Hasil</h2>
              <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                Bukti efektivitas intervensi <span className="text-[var(--foreground)] font-medium">{activeCompany?.nama ?? "entitas"}</span> —
                perbandingan capaian KPI saat engagement dibuat vs terkini, lintas seluruh engagement.
              </p>
            </div>
          </div>
        </Card>

        <PagePurpose
          className="mb-5"
          maksud="Membuktikan bahwa diagnosa & solusi benar-benar memperbaiki kinerja — bukan sekadar rencana."
          tujuan="Mengukur Δ capaian KPI (baseline vs terkini) tiap engagement, mengaitkannya ke solusi & nilai bisnis, dan menyoroti yang berdampak."
        />

        {err ? (
          <Card className="p-6 text-sm text-red-400">Gagal memuat: {err}</Card>
        ) : items === null ? (
          <SkeletonList rows={5} />
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <Layers className="w-8 h-8 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada engagement</p>
            <p className="text-xs text-[var(--muted)] mt-1">Mulai analisa di Root Cause Analysis; hasilnya akan terukur di sini.</p>
          </Card>
        ) : (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Card className="p-4">
                <div className="flex items-center justify-between"><Target className="w-4 h-4 text-blue-400" /><span className="nums text-2xl font-bold text-[var(--foreground)]">{summary.total}</span></div>
                <p className="text-[11px] text-[var(--muted)] mt-1">Engagement</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><TrendingUp className="w-4 h-4 text-emerald-400" /><HelpTip content="Rata-rata perubahan capaian KPI (poin) dari baseline ke terkini, di seluruh engagement yang terukur." /></div>
                <p className={`nums text-2xl font-bold mt-1 ${summary.avgDelta != null && summary.avgDelta > 0 ? "text-emerald-400" : summary.avgDelta != null && summary.avgDelta < 0 ? "text-red-400" : "text-[var(--foreground)]"}`}>
                  {summary.avgDelta != null ? `${summary.avgDelta > 0 ? "+" : ""}${summary.avgDelta}` : "—"}
                </p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">Rata-rata Δ Capaian (poin)</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><Trophy className="w-4 h-4 text-amber-400" /><span className="nums text-2xl font-bold text-emerald-400">{summary.positive}<span className="text-sm text-[var(--muted)]">/{summary.measured}</span></span></div>
                <p className="text-[11px] text-[var(--muted)] mt-1">Berdampak Positif</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><Coins className="w-4 h-4 text-emerald-400" /></div>
                <p className="nums text-2xl font-bold mt-1 text-emerald-400">{rp(summary.benefit)}</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">Estimasi Manfaat/th</p>
              </Card>
            </div>

            {/* Per-engagement impact */}
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Dampak per Engagement</p>
              <HelpTip content="Baseline = rata-rata capaian KPI saat engagement dibuat (snapshot). Terkini = capaian sekarang untuk KPI yang sama. Δ positif = gap menutup." />
            </div>
            <div className="space-y-2">
              {items.map((e) => {
                const st = STATUS_META[e.status] ?? STATUS_META.draft;
                const barW = e.delta != null ? (Math.abs(e.delta) / maxAbsDelta) * 100 : 0;
                return (
                  <Card key={e.id} className="p-3.5">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {e.code && <span className="text-[10px] font-mono font-bold text-[var(--muted)]">{e.code}</span>}
                          <p className="text-sm font-semibold text-[var(--foreground)] truncate">{e.title}</p>
                          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${st.cls}`}>{st.label}</span>
                        </div>
                        <p className="text-[10px] text-[var(--muted)] mt-0.5">
                          {e.job_function ?? "—"} · {e.solutions} solusi ({e.progress}% progress{e.done ? `, ${e.done} selesai` : ""})
                          {e.roi != null && <> · ROI {e.roi}×</>}
                        </p>
                      </div>

                      {/* baseline → current */}
                      {e.has_impact ? (
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <p className="text-[9px] text-[var(--muted)] uppercase tracking-wider">Baseline → Terkini</p>
                            <p className="text-[12px] font-semibold">
                              <span className={achColor(e.baseline)}>{e.baseline}%</span>
                              <span className="text-[var(--muted)] mx-1">→</span>
                              <span className={achColor(e.current)}>{e.current}%</span>
                            </p>
                          </div>
                          <div className="w-24 text-right">
                            <DeltaBadge d={e.delta} />
                            <p className="text-[9px] text-[var(--muted)] mt-0.5">{e.kpi_improved}/{e.kpi_total} KPI membaik</p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--muted)] shrink-0">Belum terukur (tanpa snapshot)</span>
                      )}

                      <button onClick={() => router.push(`/engagement-report/${e.id}`)} title="Laporan engagement"
                        className="p-2 rounded-lg text-[var(--muted)] hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer transition-colors shrink-0"><FileText className="w-4 h-4" /></button>
                    </div>

                    {/* delta bar */}
                    {e.delta != null && (
                      <div className="mt-2 h-1.5 rounded-full bg-[var(--bg-card2)] overflow-hidden flex">
                        <div className={`h-full ${e.delta >= 0 ? "bg-emerald-500 ml-auto" : "bg-red-500"}`} style={{ width: `${barW}%` }} />
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>

            <div className="flex items-center gap-2 mt-4 text-[10px] text-[var(--muted)]">
              <ArrowRight className="w-3 h-3" />
              Capaian terkini ditarik langsung dari data KPI (IHCMIS) untuk fungsi & divisi yang sama dengan snapshot engagement.
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
