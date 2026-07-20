"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Wallet, TrendingUp, Coins, Clock, Target, Layers, ArrowRight } from "lucide-react";
import { fetchCostImpact, type CostImpactItem } from "@/lib/data";
import { factorByKey } from "@/data/bemKnowledge";
import { Card, PagePurpose, HelpTip, SkeletonList } from "@/components/ui";
import { useAuth } from "@/components/AuthContext";

/** Format Rupiah ringkas: T / M / jt. */
function rp(n: number | null): string {
  if (n == null) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e12) return `Rp ${(n / 1e12).toLocaleString("id-ID", { maximumFractionDigits: 2 })} T`;
  if (abs >= 1e9) return `Rp ${(n / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
  if (abs >= 1e6) return `Rp ${(n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}
const roiColor = (r: number | null) => (r == null ? "text-[var(--muted)]" : r >= 3 ? "text-emerald-400" : r >= 1 ? "text-amber-400" : "text-red-400");

export default function CostImpactPage() {
  const router = useRouter();
  const { activeCompany } = useAuth();
  const companyId = activeCompany?.id ?? null;

  const [items, setItems] = useState<CostImpactItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;
    setItems(null); setErr(null);
    fetchCostImpact(companyId)
      .then((r) => { if (!cancelled) setItems(r); })
      .catch((e) => { if (!cancelled) setErr(String((e as Error)?.message ?? e)); });
    return () => { cancelled = true; };
  }, [companyId]);

  // Pisahkan solusi yang punya estimasi ROI vs belum.
  const withRoi = useMemo(() => (items ?? []).filter((s) => s.cost_idr && s.benefit_idr && s.cost_idr > 0), [items]);
  const pending = useMemo(() => (items ?? []).filter((s) => !(s.cost_idr && s.benefit_idr && s.cost_idr > 0)), [items]);

  const ranked = useMemo(
    () => [...withRoi].map((s) => ({
      ...s,
      roi: s.benefit_idr! / s.cost_idr!,
      payback: (s.cost_idr! * 12) / s.benefit_idr!,
    })).sort((a, b) => b.roi - a.roi),
    [withRoi],
  );

  const portfolio = useMemo(() => {
    const cost = withRoi.reduce((a, s) => a + (s.cost_idr ?? 0), 0);
    const benefit = withRoi.reduce((a, s) => a + (s.benefit_idr ?? 0), 0);
    return { cost, benefit, roi: cost > 0 ? benefit / cost : null, payback: benefit > 0 ? (cost * 12) / benefit : null, count: withRoi.length };
  }, [withRoi]);

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card className="p-6 mb-5 bg-gradient-to-br from-emerald-500/5 to-teal-500/5">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0"><Coins className="w-5 h-5 text-emerald-400" /></div>
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-[var(--foreground)]">Cost-Impact Analysis</h2>
              <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                Nilai bisnis dari solusi terpilih <span className="text-[var(--foreground)] font-medium">{activeCompany?.nama ?? "entitas"}</span> —
                bandingkan biaya vs manfaat tahunan, ROI, dan payback untuk memprioritaskan eksekusi.
              </p>
            </div>
          </div>
        </Card>

        <PagePurpose
          className="mb-5"
          maksud="Menerjemahkan solusi hasil diagnosa menjadi keputusan investasi — memprioritaskan yang memberi nilai terbesar per rupiah."
          tujuan="Menghitung ROI & payback tiap solusi, memetakannya pada kuadran biaya×manfaat, dan menyoroti quick win."
        />

        {err ? (
          <Card className="p-6 text-sm text-red-400">Gagal memuat: {err}</Card>
        ) : items === null ? (
          <SkeletonList rows={5} />
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <Layers className="w-8 h-8 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada solusi terpilih</p>
            <p className="text-xs text-[var(--muted)] mt-1">Pilih solusi di Solution Selection dan isi estimasi biaya &amp; manfaat agar muncul ber-ROI di sini.</p>
          </Card>
        ) : (
          <>
            {/* Portfolio summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Card className="p-4">
                <div className="flex items-center justify-between"><Wallet className="w-4 h-4 text-red-400" /></div>
                <p className="nums text-2xl font-bold tracking-tight mt-1 text-[var(--foreground)]">{rp(portfolio.cost)}</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">Total Estimasi Biaya</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><TrendingUp className="w-4 h-4 text-emerald-400" /></div>
                <p className="nums text-2xl font-bold tracking-tight mt-1 text-emerald-400">{rp(portfolio.benefit)}</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">Manfaat / Tahun</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><Coins className="w-4 h-4 text-amber-400" /><HelpTip content="ROI portofolio = total manfaat tahunan ÷ total biaya. ≥3× sangat baik." /></div>
                <p className={`nums text-2xl font-bold tracking-tight mt-1 ${roiColor(portfolio.roi)}`}>{portfolio.roi != null ? `${portfolio.roi.toFixed(1)}×` : "—"}</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">ROI Portofolio</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between"><Clock className="w-4 h-4 text-blue-400" /><HelpTip content="Payback = berapa bulan manfaat menutup biaya (biaya ÷ manfaat bulanan)." /></div>
                <p className="nums text-2xl font-bold tracking-tight mt-1 text-[var(--foreground)]">{portfolio.payback != null ? `${Math.round(portfolio.payback)} bln` : "—"}</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">Payback Rata-rata</p>
              </Card>
            </div>

            {/* Quadrant biaya × manfaat */}
            {withRoi.length > 0 && (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Kuadran Biaya × Manfaat</p>
                  <HelpTip content="Sumbu X = biaya, Y = manfaat tahunan. Kiri-atas (biaya rendah, manfaat tinggi) = Quick Win — prioritas eksekusi." />
                </div>
                <Card className="p-4 mb-5">
                  <Scatter items={ranked} onPick={(id) => { const s = ranked.find((x) => x.id === id); if (s) router.push(`/solution-selection/${s.engagement_id}`); }} />
                </Card>
              </>
            )}

            {/* Ranking ROI */}
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Peringkat ROI Solusi</p>
              <HelpTip content="Solusi diurutkan dari ROI tertinggi. Klik untuk membuka engagement-nya." />
            </div>
            <Card className="p-4 mb-5 overflow-x-auto">
              <table className="w-full text-[11px] min-w-[720px]">
                <thead>
                  <tr className="text-[var(--muted)] border-b border-[var(--border)] text-left">
                    <th className="py-2 pr-3 font-semibold">Solusi</th>
                    <th className="py-2 px-2 font-semibold">Engagement</th>
                    <th className="py-2 px-2 font-semibold text-right">Biaya</th>
                    <th className="py-2 px-2 font-semibold text-right">Manfaat/th</th>
                    <th className="py-2 px-2 font-semibold text-right">ROI</th>
                    <th className="py-2 px-2 font-semibold text-right">Payback</th>
                    <th className="py-2 pl-2 font-semibold text-center">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((s) => {
                    const f = factorByKey(s.factor_key ?? "");
                    return (
                      <tr key={s.id} className="border-b border-[var(--border)]/50 hover:bg-[var(--bg-card2)]/40 cursor-pointer" onClick={() => router.push(`/solution-selection/${s.engagement_id}`)}>
                        <td className="py-2 pr-3">
                          <span className="font-semibold text-[var(--foreground)]">{s.name}</span>
                          {f && <span className="block text-[9px] text-[var(--muted)]">{f.name}</span>}
                        </td>
                        <td className="py-2 px-2 text-[var(--muted)] truncate max-w-[160px]">{s.engagement_code ?? s.engagement_title}</td>
                        <td className="py-2 px-2 text-right nums text-[var(--muted)]">{rp(s.cost_idr)}</td>
                        <td className="py-2 px-2 text-right nums text-emerald-400">{rp(s.benefit_idr)}</td>
                        <td className={`py-2 px-2 text-right nums font-bold ${roiColor(s.roi)}`}>{s.roi.toFixed(1)}×</td>
                        <td className="py-2 px-2 text-right nums text-[var(--foreground)]">{Math.round(s.payback)} bln</td>
                        <td className="py-2 pl-2">
                          <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden w-20 mx-auto"><div className="h-full bg-emerald-500" style={{ width: `${s.progress ?? 0}%` }} /></div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>

            {/* Belum ada estimasi */}
            {pending.length > 0 && (
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-[var(--muted)]" />
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Belum Ada Estimasi Biaya/Manfaat ({pending.length})</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {pending.map((s) => (
                    <button key={s.id} onClick={() => router.push(`/solution-selection/${s.engagement_id}`)}
                      className="inline-flex items-center gap-1.5 text-[11px] text-[var(--foreground)] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 hover:border-emerald-500/40 cursor-pointer transition-colors">
                      {s.name} <ArrowRight className="w-3 h-3 text-[var(--muted)]" />
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[var(--muted)] mt-2">Lengkapi biaya &amp; manfaat di Solution Selection agar solusi ini masuk perhitungan ROI.</p>
              </Card>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}

type RankedItem = CostImpactItem & { roi: number; payback: number };

function Scatter({ items, onPick }: { items: RankedItem[]; onPick: (id: string) => void }) {
  const W = 640, H = 300, PL = 56, PR = 16, PT = 16, PB = 34;
  const maxCost = Math.max(...items.map((s) => s.cost_idr ?? 0), 1);
  const maxBen = Math.max(...items.map((s) => s.benefit_idr ?? 0), 1);
  const x = (c: number) => PL + (c / maxCost) * (W - PL - PR);
  const y = (b: number) => H - PB - (b / maxBen) * (H - PT - PB);
  const midX = PL + (W - PL - PR) / 2, midY = PT + (H - PT - PB) / 2;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: 520 }}>
        {/* guide medians */}
        <line x1={midX} y1={PT} x2={midX} y2={H - PB} stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={PL} y1={midY} x2={W - PR} y2={midY} stroke="var(--border)" strokeDasharray="3 3" />
        {/* axes */}
        <line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="var(--border-md)" />
        <line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="var(--border-md)" />
        <text x={(PL + W - PR) / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--muted)">Biaya →</text>
        <text x={14} y={(PT + H - PB) / 2} textAnchor="middle" fontSize={10} fill="var(--muted)" transform={`rotate(-90 14 ${(PT + H - PB) / 2})`}>Manfaat/th →</text>
        {/* quadrant label */}
        <text x={PL + 6} y={PT + 12} fontSize={9} fill="#10b981" style={{ fontWeight: 700 }}>QUICK WIN</text>
        {/* points + label nama solusi */}
        {items.map((s) => {
          const cx = x(s.cost_idr ?? 0), cy = y(s.benefit_idr ?? 0);
          const col = s.roi >= 3 ? "#10b981" : s.roi >= 1 ? "#f59e0b" : "#ef4444";
          // Penempatan label sadar-tepi agar tidak terpotong: titik di paruh kanan →
          // label ke kiri; dekat tepi atas → label di bawah titik.
          const rightHalf = cx > (PL + (W - PR)) / 2;
          const anchor = rightHalf ? "end" : "start";
          const tx = rightHalf ? cx - 9 : cx + 9;
          const ty = cy < PT + 16 ? cy + 14 : cy - 9;
          const short = s.name.length > 22 ? `${s.name.slice(0, 21)}…` : s.name;
          return (
            <g key={s.id} className="cursor-pointer" onClick={() => onPick(s.id)}>
              <circle cx={cx} cy={cy} r={6} fill={col} fillOpacity={0.75} stroke={col} strokeWidth={1.5} />
              <text x={tx} y={ty} textAnchor={anchor} fontSize={9} fontWeight={600} fill="var(--foreground)" style={{ paintOrder: "stroke", pointerEvents: "none" }}
                stroke="var(--bg-card)" strokeWidth={3} strokeLinejoin="round">{short}</text>
              <title>{s.name} · ROI {s.roi.toFixed(1)}× · biaya {rp(s.cost_idr ?? 0)} · manfaat {rp(s.benefit_idr ?? 0)}/th</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
