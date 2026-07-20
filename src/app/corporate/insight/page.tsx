"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BrainCircuit, Sparkles, TrendingUp, TrendingDown, ShieldAlert, Lightbulb, ChevronDown, ArrowUpRight,
  ArrowRight, SlidersHorizontal, Layers, MessageCircleQuestion,
} from "lucide-react";
import { fetchCorporateKpi, type CorporateKpi } from "@/lib/data";
import {
  buildInsights, buildExecutiveQuestions, simulatePerspektif,
  type CorporateInsights, type InsightCard, type InsightAction, type ExecQuestion,
} from "@/lib/corporateInsights";
import { Card, PagePurpose, HelpTip, SkeletonList } from "@/components/ui";
import { useAuth } from "@/components/AuthContext";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const achColor = (a: number | null) =>
  a == null ? "text-[var(--muted)]" : a >= 100 ? "text-emerald-400" : a >= 80 ? "text-amber-400" : "text-red-400";

const toneMeta: Record<InsightCard["tone"], { cls: string; icon: typeof TrendingUp; label: string }> = {
  positif: { cls: "text-emerald-400", icon: TrendingUp, label: "Positif" },
  penurunan: { cls: "text-red-400", icon: TrendingDown, label: "Penurunan" },
  risiko: { cls: "text-amber-400", icon: ShieldAlert, label: "Risiko" },
  rekomendasi: { cls: "text-indigo-400", icon: Lightbulb, label: "Rekomendasi" },
};

export default function ExecutiveInsightPage() {
  const router = useRouter();
  const { activeCompany } = useAuth();
  const companyId = activeCompany?.id ?? null;

  const [data, setData] = useState<CorporateKpi | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [openQ, setOpenQ] = useState<number | null>(0);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;
    setLoading(true); setErr(null);
    fetchCorporateKpi(companyId)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setErr(String((e as Error)?.message ?? e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [companyId]);

  const insights: CorporateInsights | null = useMemo(() => (data ? buildInsights(data) : null), [data]);
  const questions: ExecQuestion[] = useMemo(() => (data ? buildExecutiveQuestions(data) : []), [data]);
  const periodLabel = data?.period ? `${MONTHS[data.period.bulan] ?? ""} ${data.period.tahun}` : "—";

  const runAction = (a?: InsightAction) => {
    if (!a) return;
    if (a.type === "rca") router.push(`/rca?jf=${encodeURIComponent(a.jobFunction)}`);
    else router.push(`/corporate?divisi=${encodeURIComponent(a.divisi)}`);
  };

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card className="p-6 mb-5 bg-gradient-to-br from-violet-500/5 to-indigo-500/5">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center shrink-0">
              <BrainCircuit className="w-5 h-5 text-violet-400" />
            </div>
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-[var(--foreground)]">Executive AI Insight</h2>
              <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                Copilot eksekutif: ringkasan otomatis, analisis akar masalah, rekomendasi, dan simulasi skenario —
                seluruhnya diturunkan <span className="text-[var(--foreground)] font-medium">deterministik</span> dari angka KPI {activeCompany?.nama ?? "entitas"}.
              </p>
            </div>
            <span className="ml-auto text-[10px] font-semibold text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded-lg px-3 py-1.5">RULE-BASED ENGINE</span>
          </div>
        </Card>

        <PagePurpose
          className="mb-5"
          maksud="Menerjemahkan angka KPI korporat menjadi jawaban eksekutif: apa yang terjadi, mengapa, dan tindak lanjut apa."
          tujuan="Menjembatani monitoring ke diagnosa — tiap temuan bisa langsung dibawa ke drill-down divisi atau RCA fungsi jabatan."
        />

        {loading ? (
          <SkeletonList rows={5} />
        ) : err ? (
          <Card className="p-6 text-sm text-red-400">Gagal memuat: {err}</Card>
        ) : !data?.overall || !insights ? (
          <Card className="p-10 text-center">
            <Layers className="w-8 h-8 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada data KPI untuk entitas ini</p>
            <p className="text-xs text-[var(--muted)] mt-1">Impor data pegawai &amp; KPI agar insight korporat terisi.</p>
          </Card>
        ) : (
          <>
            {/* Executive Summary */}
            <Card className="p-5 mb-5 bg-gradient-to-br from-indigo-500/[0.07] to-transparent">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-violet-400" />
                <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Executive Summary</p>
                <span className="ml-auto text-[9px] font-semibold text-[var(--muted)] bg-[var(--bg-card2)] border border-[var(--border)] rounded px-1.5 py-0.5">AUTO · {periodLabel}</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--foreground)]">{insights.narrative}</p>
            </Card>

            <div className="grid lg:grid-cols-2 gap-3 mb-5">
              {/* Tanya Eksekutif */}
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <MessageCircleQuestion className="w-4 h-4 text-indigo-400" />
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Tanya Eksekutif</p>
                  <HelpTip content="Pertanyaan kunci dengan jawaban akar masalah, diturunkan dari angka hari ini. Chip mengarah ke drill-down atau diagnosa." />
                </div>
                <div className="space-y-1.5">
                  {questions.map((qq, i) => (
                    <div key={i} className="rounded-lg border border-[var(--border)] bg-[var(--bg-card2)] overflow-hidden">
                      <button onClick={() => setOpenQ(openQ === i ? null : i)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-left cursor-pointer hover:bg-[var(--bg-card)] transition-colors">
                        <span className="text-[11px] font-semibold text-[var(--foreground)] flex-1">{qq.q}</span>
                        <ChevronDown className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform ${openQ === i ? "rotate-180" : ""}`} />
                      </button>
                      {openQ === i && (
                        <div className="px-3 pb-3">
                          <p className="text-[11px] text-[var(--muted)] leading-relaxed">{qq.a}</p>
                          {qq.chips.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {qq.chips.map((c, ci) => (
                                <button key={ci} onClick={() => runAction(c.action)}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-2 py-0.5 cursor-pointer transition-colors">
                                  {c.label} <ArrowUpRight className="w-3 h-3" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              {/* Simulasi Skenario */}
              <ScenarioSim data={data} />
            </div>

            {/* Insight columns */}
            <div className="grid md:grid-cols-3 gap-3">
              <InsightColumn title="Yang Membaik" subtitle="Sinyal positif" icon={TrendingUp} accent="text-emerald-400" cards={insights.membaik} onAction={runAction} />
              <InsightColumn title="Perhatian & Risiko" subtitle="Penurunan & eksposur" icon={ShieldAlert} accent="text-amber-400" cards={insights.risiko} onAction={runAction} />
              <InsightColumn title="Rekomendasi" subtitle="Tindak lanjut → diagnosa" icon={Lightbulb} accent="text-indigo-400" cards={insights.rekomendasi} onAction={runAction} />
            </div>

            <p className="text-[10px] text-[var(--muted)] mt-4 leading-relaxed">
              Mesin insight menghasilkan narasi secara deterministik (rule-based) dari angka realisasi KPI — bukan model generatif — sehingga pernyataan selalu konsisten dengan data. Simulasi bersifat ilustratif.
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}

function ScenarioSim({ data }: { data: CorporateKpi }) {
  const [persp, setPersp] = useState(() => [...data.perspektif].sort((a, b) => a.achievement - b.achievement)[0]?.perspektif ?? "");
  const current = data.perspektif.find((p) => p.perspektif === persp);
  const [target, setTarget] = useState(() => Math.min(100, Math.round((current?.achievement ?? 90) + 5)));

  const sim = useMemo(() => simulatePerspektif(data, persp, target), [data, persp, target]);
  const gain = sim ? Math.round((sim.projected - sim.baseline) * 100) / 100 : 0;

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
        <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Simulasi Skenario</p>
        <HelpTip content="Estimasi ceteris paribus: bila capaian satu perspektif dinaikkan ke target, berapa proyeksi skor korporat (proksi rata-rata perspektif ditimbang jumlah KPI). Ilustratif, bukan angka resmi." />
      </div>

      <label className="block mb-3">
        <span className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Perspektif</span>
        <select value={persp} onChange={(e) => { const np = e.target.value; setPersp(np); const c = data.perspektif.find((p) => p.perspektif === np); setTarget(Math.min(100, Math.round((c?.achievement ?? 90) + 5))); }}
          className="w-full mt-1 bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--foreground)] cursor-pointer focus:outline-none focus:border-indigo-500/50">
          {data.perspektif.map((p) => <option key={p.perspektif} value={p.perspektif}>{p.perspektif} — capaian {p.achievement}%</option>)}
        </select>
      </label>

      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Target capaian perspektif</span>
          <span className="text-[11px] font-bold text-indigo-400 nums">{target}%</span>
        </div>
        <input type="range" min={0} max={120} step={1} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="w-full accent-indigo-500" />
        <div className="flex justify-between text-[9px] text-[var(--muted)] mt-0.5"><span>0%</span><span>saat ini {current?.achievement ?? "—"}%</span><span>120%</span></div>
      </div>

      {sim && (
        <div className="rounded-lg border border-indigo-500/20 bg-indigo-500/[0.06] p-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] text-[var(--muted)]">Proyeksi skor korporat</p>
              <p className={`nums text-2xl font-bold ${achColor(sim.projected)}`}>{sim.projected}%</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-[var(--muted)]">dari {sim.baseline}% (proksi)</p>
              <p className={`text-[11px] font-bold ${gain > 0 ? "text-emerald-400" : gain < 0 ? "text-red-400" : "text-[var(--muted)]"}`}>{gain > 0 ? "+" : ""}{gain} poin</p>
            </div>
          </div>
          <p className="text-[9px] text-[var(--muted)] mt-2">Estimasi ceteris paribus (faktor lain dianggap tetap) — untuk ilustrasi arah dampak, bukan proyeksi resmi.</p>
        </div>
      )}
    </Card>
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
                  {c.action.type === "rca" ? "Mulai Analisa" : "Lihat KPI"} <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
