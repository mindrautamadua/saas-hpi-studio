"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Save, Rocket, Sparkles, TrendingUp, Wallet, Target, History, ChevronDown, FileText } from "lucide-react";
import { factorByKey } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import { Card, Pill, PagePurpose, HelpTip, CodeBadge, Skeleton, SkeletonList, SkeletonTable } from "@/components/ui";
import {
  getEngagement, listSolutions, updateSolution, updateEngagement, listImplementationUpdates,
  type Engagement, type Solution, type ImplStatus, type KpiRow, type ImplementationUpdate,
} from "@/lib/data";

const STATUS: { key: ImplStatus; label: string; cls: string; bar: string }[] = [
  { key: "not_started", label: "Belum mulai", cls: "bg-slate-500/10 border-slate-500/20 text-slate-400", bar: "bg-slate-500" },
  { key: "in_progress", label: "Berjalan", cls: "bg-blue-500/10 border-blue-500/20 text-blue-400", bar: "bg-blue-500" },
  { key: "done", label: "Selesai", cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400", bar: "bg-emerald-500" },
  { key: "cancelled", label: "Dibatalkan", cls: "bg-red-500/10 border-red-500/20 text-red-400", bar: "bg-red-500" },
];
const statusCfg = (k: ImplStatus) => STATUS.find((s) => s.key === k) ?? STATUS[0];

const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "—" : d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};

const W1H_VIEW: { key: keyof Solution; label: string }[] = [
  { key: "what", label: "What" },
  { key: "success_indicator", label: "Success Indicator" },
  { key: "who", label: "Who" },
  { key: "when_plan", label: "When" },
  { key: "where_loc", label: "Where" },
  { key: "how_much", label: "How much" },
];

export default function ImplementationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [eng, setEng] = useState<Engagement | null>(null);
  const [sols, setSols] = useState<Solution[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [evalingId, setEvalingId] = useState<string | null>(null);

  // KPI impact (baseline snapshot vs realisasi terkini)
  const [currentKpis, setCurrentKpis] = useState<KpiRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const e = await getEngagement(id);
        if (cancelled) return;
        if (!e) { setNotFound(true); setLoading(false); return; }
        setEng(e);
        const all = await listSolutions(id);
        if (!cancelled) setSols(all.filter((s) => s.is_selected));
      } catch (e2) {
        setErr(String((e2 as Error)?.message ?? e2));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // Ambil capaian KPI terkini untuk verifikasi dampak.
  useEffect(() => {
    const snap = eng?.kpi_snapshot;
    if (!eng?.company_id || !snap?.jobFunction) return;
    const qs = new URLSearchParams({ companyId: eng.company_id, jobFunction: snap.jobFunction });
    if (snap.divisions?.length) qs.set("divisions", snap.divisions.join(","));
    fetch(`/api/hpi/kpis?${qs.toString()}`)
      .then((r) => r.json())
      .then((j) => setCurrentKpis(j.kpis ?? []))
      .catch(() => setCurrentKpis([]));
  }, [eng]);

  function patchLocal(sid: string, patch: Partial<Solution>) {
    setSols((prev) => prev.map((s) => (s.id === sid ? { ...s, ...patch } : s)));
  }

  // Riwayat update implementasi per solusi (lazy-load saat panel dibuka).
  const [openHist, setOpenHist] = useState<Set<string>>(new Set());
  const [hist, setHist] = useState<Record<string, ImplementationUpdate[] | null>>({});

  const loadHist = useCallback(async (sid: string) => {
    setHist((prev) => ({ ...prev, [sid]: prev[sid] ?? null }));
    try {
      const rows = await listImplementationUpdates(sid);
      setHist((prev) => ({ ...prev, [sid]: rows }));
    } catch {
      setHist((prev) => ({ ...prev, [sid]: [] }));
    }
  }, []);

  function toggleHist(sid: string) {
    setOpenHist((prev) => {
      const next = new Set(prev);
      if (next.has(sid)) { next.delete(sid); return next; }
      next.add(sid);
      if (hist[sid] === undefined) loadHist(sid);
      return next;
    });
  }

  async function draftEval(s: Solution) {
    if (!eng) return;
    setEvalingId(s.id); setErr(null);
    try {
      const res = await fetch("/api/solutions/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engagement: { title: eng.title, client_unit: eng.client_unit, business_goal: eng.business_goal, performance_gap: eng.performance_gap },
          solution: {
            name: s.name, factor_key: s.factor_key, what: s.what, success_indicator: s.success_indicator,
            how_much: s.how_much, impl_status: s.impl_status, progress: s.progress, actual_result: s.actual_result,
          },
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Gagal mendraft evaluasi.");
      if (typeof j.eval_note === "string") patchLocal(s.id, { eval_note: j.eval_note });
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setEvalingId(null);
    }
  }

  const summary = useMemo(() => {
    const total = sols.length;
    const done = sols.filter((s) => s.impl_status === "done").length;
    const avg = total ? Math.round(sols.reduce((a, s) => a + (s.progress ?? 0), 0) / total) : 0;
    return { total, done, avg };
  }, [sols]);

  // Dampak KPI: baseline snapshot vs terkini, per kode_kpi.
  const kpiImpact = useMemo(() => {
    const base = eng?.kpi_snapshot?.kpis ?? [];
    if (!base.length || currentKpis === null) return null;
    const nowMap = new Map(currentKpis.map((k) => [k.kode_kpi, k]));
    const rows = base.map((b) => {
      const now = nowMap.get(b.kode_kpi);
      const before = b.achievement ?? null;
      const after = now?.achievement ?? null;
      const delta = before != null && after != null ? Math.round((after - before) * 100) / 100 : null;
      return { kode: b.kode_kpi, kpi: b.kpi, before, after, delta };
    });
    const withBoth = rows.filter((r) => r.before != null && r.after != null);
    const avgBefore = withBoth.length ? withBoth.reduce((a, r) => a + (r.before as number), 0) / withBoth.length : null;
    const avgAfter = withBoth.length ? withBoth.reduce((a, r) => a + (r.after as number), 0) / withBoth.length : null;
    return { rows, avgBefore, avgAfter, avgDelta: avgBefore != null && avgAfter != null ? Math.round((avgAfter - avgBefore) * 100) / 100 : null };
  }, [eng, currentKpis]);

  const save = useCallback(async () => {
    if (!eng) return;
    setSaving(true); setErr(null); setMsg(null);
    try {
      await Promise.all(sols.map((s) =>
        updateSolution(s.id, {
          impl_status: s.impl_status, progress: s.progress, work_change: s.work_change, actual_result: s.actual_result, eval_note: s.eval_note,
        })
      ));
      // Tandai engagement 'done' bila semua solusi selesai.
      const allDone = sols.length > 0 && sols.every((s) => s.impl_status === "done");
      if (allDone && eng.status !== "done") {
        await updateEngagement(eng.id, { status: "done", finalized_at: new Date().toISOString() });
        setEng((e) => (e ? { ...e, status: "done" } : e));
      }
      setMsg("Tersimpan.");
      setTimeout(() => setMsg(null), 2500);
      // Segarkan riwayat yang sedang terbuka agar entri baru muncul.
      openHist.forEach((sid) => loadHist(sid));
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setSaving(false);
    }
  }, [eng, sols, openHist, loadHist]);

  if (loading) {
    return (
      <div className="p-6 max-w-[1100px] mx-auto space-y-4" role="status" aria-label="Memuat…" aria-busy="true">
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div>
        </div>
        <SkeletonList rows={4} />
      </div>
    );
  }
  if (notFound || !eng) {
    return (
      <div className="p-10 text-center">
        <p className="text-sm font-semibold text-[var(--foreground)]">Engagement tidak ditemukan.</p>
        <button onClick={() => router.push("/implementation")} className="mt-3 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">← Kembali</button>
      </div>
    );
  }

  if (sols.length === 0) {
    return (
      <div className="p-6 max-w-[1100px] mx-auto">
        <button onClick={() => router.push("/implementation")} className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)] mb-4 cursor-pointer transition-colors duration-200"><ArrowLeft className="w-4 h-4" /> Daftar</button>
        <Card className="p-8 text-center">
          <Rocket className="w-9 h-9 text-[var(--muted)] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada solusi terpilih</p>
          <p className="text-xs text-[var(--muted)] mt-1">Centang solusi di Solution Selection untuk memulai program kerja.</p>
          <button onClick={() => router.push(`/solution-selection/${eng.id}`)} className="mt-3 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">Ke Solution Selection →</button>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1200px] mx-auto pb-24">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button onClick={() => router.push("/implementation")} className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"><ArrowLeft className="w-4 h-4" /> Daftar</button>
            <span className="text-[var(--border-md)]">·</span>
            <button onClick={() => router.push(`/solution-selection/${eng.id}`)} className="text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">← Solution Selection</button>
          </div>
          <div className="flex items-center gap-2">
            {msg && <span className="text-[11px] text-emerald-400">{msg}</span>}
            <button onClick={() => router.push(`/engagement-report/${eng.id}`)} className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--bg-card2)] hover:bg-[var(--bg-card)] border border-[var(--border-md)] text-[var(--foreground)] text-xs font-semibold cursor-pointer transition-colors duration-200">
              <FileText className="w-4 h-4" /> Laporan
            </button>
            <button onClick={save} disabled={saving} className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 border border-[var(--border-md)] text-white text-xs font-semibold cursor-pointer transition-colors duration-200 disabled:opacity-60">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
            </button>
          </div>
        </div>

        {/* Header */}
        <Card className="p-5 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <CodeBadge code={eng.code} />
                <h2 className="text-base font-bold text-[var(--foreground)]">{eng.title}</h2>
              </div>
              <p className="text-xs text-[var(--muted)] mt-0.5">{eng.client_unit || "—"} · Implementation &amp; Evaluation</p>
            </div>
            <div className="text-right shrink-0">
              <p className="nums text-2xl font-bold tracking-tight text-[var(--foreground)]">{summary.avg}%</p>
              <p className="nums text-[10px] text-[var(--muted)]">{summary.done}/{summary.total} solusi selesai</p>
            </div>
          </div>
          <div className="mt-3 h-2 rounded-full bg-[var(--bg-card2)] overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${summary.avg}%` }} />
          </div>
        </Card>

        <PagePurpose
          className="mb-4"
          maksud="Mengubah rencana 5W1H menjadi program kerja yang dieksekusi & dievaluasi (fase 6 — fase terakhir BPI&E)."
          tujuan="Melacak status & progres tiap solusi, mencatat realisasi vs Success Indicator, memverifikasi dampak ke KPI, dan menimbang cost/benefit."
        />

        {err && <div className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">{err}</div>}

        {/* Dampak KPI */}
        <Card className="p-4 mb-4">
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Verifikasi Dampak ke KPI (IHCMIS)</p>
            <HelpTip content={<span>Membandingkan capaian KPI <span className="font-semibold text-[var(--foreground)]">saat engagement dibuat</span> (snapshot) dengan <span className="font-semibold text-[var(--foreground)]">capaian terkini</span> untuk fungsi {eng.kpi_snapshot?.jobFunction ?? "-"}. Δ positif = gap menutup.</span>} />
          </div>
          {currentKpis === null ? (
            <SkeletonTable rows={2} cols={3} />
          ) : !kpiImpact ? (
            <p className="text-xs text-[var(--muted)]">Snapshot KPI tidak tersedia untuk engagement ini.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-4 mb-3 text-xs">
                <span className="text-[var(--muted)]">Rata-rata capaian: <span className="font-semibold text-[var(--foreground)]">{kpiImpact.avgBefore?.toFixed(1) ?? "-"}%</span> <span className="text-[var(--muted)]">→</span> <span className="font-semibold text-[var(--foreground)]">{kpiImpact.avgAfter?.toFixed(1) ?? "-"}%</span></span>
                {kpiImpact.avgDelta != null && (
                  <span className={`font-bold ${kpiImpact.avgDelta > 0 ? "text-emerald-400" : kpiImpact.avgDelta < 0 ? "text-red-400" : "text-[var(--muted)]"}`}>
                    Δ {kpiImpact.avgDelta > 0 ? "+" : ""}{kpiImpact.avgDelta} poin
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] min-w-[520px]">
                  <thead>
                    <tr className="text-[var(--muted)] border-b border-[var(--border)]">
                      <th className="text-left py-1.5 pr-3 font-semibold">KPI</th>
                      <th className="px-2 font-semibold text-right">Awal</th>
                      <th className="px-2 font-semibold text-right">Terkini</th>
                      <th className="px-2 font-semibold text-right">Δ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kpiImpact.rows.map((r) => (
                      <tr key={r.kode} className="border-b border-[var(--border)]/50">
                        <td className="py-1.5 pr-3 text-[var(--foreground)] truncate max-w-[260px]">{r.kpi}</td>
                        <td className="px-2 text-right text-[var(--muted)]">{r.before != null ? `${r.before}%` : "—"}</td>
                        <td className="px-2 text-right text-[var(--foreground)]">{r.after != null ? `${r.after}%` : "—"}</td>
                        <td className={`px-2 text-right font-semibold ${r.delta == null ? "text-[var(--muted)]" : r.delta > 0 ? "text-emerald-400" : r.delta < 0 ? "text-red-400" : "text-[var(--muted)]"}`}>
                          {r.delta == null ? "—" : `${r.delta > 0 ? "+" : ""}${r.delta}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-[var(--muted)] mt-2">Capaian terkini ditarik langsung dari IHCMIS (periode terakhir). Δ membandingkan dengan snapshot saat engagement dibuat.</p>
            </>
          )}
        </Card>

        {/* Cost / Benefit / ROI */}
        <Card className="p-4 mb-4">
          <div className="flex items-center gap-1.5 mb-3">
            <Wallet className="w-4 h-4 text-amber-400" />
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Cost / Benefit &amp; ROI (kualitatif)</p>
            <HelpTip content={<span>Biaya bersumber dari kolom <span className="font-semibold text-[var(--foreground)]">How much</span> (estimasi kualitatif). Manfaat = perbaikan capaian KPI (Δ) + Success Indicator yang tercapai. ROI di sini bersifat kualitatif, bukan angka rupiah pasti.</span>} />
          </div>
          <div className="grid sm:grid-cols-3 gap-3 mb-3">
            <div className="rounded-lg bg-[var(--bg-card2)] p-3">
              <p className="text-[10px] text-[var(--muted)] uppercase tracking-wider">Progres program</p>
              <p className="text-lg font-bold text-[var(--foreground)]">{summary.avg}%</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-card2)] p-3">
              <p className="text-[10px] text-[var(--muted)] uppercase tracking-wider">Dampak KPI (Δ rata2)</p>
              <p className={`text-lg font-bold ${kpiImpact?.avgDelta != null && kpiImpact.avgDelta > 0 ? "text-emerald-400" : "text-[var(--foreground)]"}`}>{kpiImpact?.avgDelta != null ? `${kpiImpact.avgDelta > 0 ? "+" : ""}${kpiImpact.avgDelta} poin` : "—"}</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-card2)] p-3">
              <p className="text-[10px] text-[var(--muted)] uppercase tracking-wider">Indikasi ROI</p>
              <p className="text-lg font-bold text-[var(--foreground)]">
                {kpiImpact?.avgDelta == null ? "—" : kpiImpact.avgDelta > 1 && summary.avg >= 50 ? "Positif" : kpiImpact.avgDelta > 0 ? "Awal positif" : "Belum terlihat"}
              </p>
            </div>
          </div>
          <div className="space-y-1.5">
            {sols.map((s) => (
              <div key={s.id} className="flex items-start gap-2 text-[11px]">
                <span className="text-[var(--foreground)] font-semibold min-w-0 truncate max-w-[40%]">{s.name}</span>
                <span className="text-[var(--muted)]">·</span>
                <span className="text-[var(--muted)] flex-1 min-w-0">{s.how_much?.trim() || "biaya belum diisi"}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Tracker per solusi */}
        <div className="flex items-center gap-2 mb-2">
          <Target className="w-4 h-4 text-emerald-400" />
          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Program Kerja — Tracking &amp; Evaluasi ({sols.length})</p>
        </div>
        <div className="space-y-3">
          {sols.map((s) => {
            const f = factorByKey(s.factor_key ?? "");
            const h = hue(f?.hue ?? "blue");
            const cfg = statusCfg(s.impl_status);
            return (
              <Card key={s.id} className="p-4">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <span className={`w-2 h-2 rounded-full ${h.dot}`} />
                  <h3 className="text-sm font-bold text-[var(--foreground)]">{s.name}</h3>
                  {f && <Pill className={`${h.bg} ${h.border} ${h.text}`}>{f.name}</Pill>}
                  <Pill className={`ml-auto ${cfg.cls}`}>{cfg.label}</Pill>
                </div>

                {/* 5W1H ringkas (read-only) */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 mb-3 rounded-lg bg-[var(--bg-card2)]/40 p-3">
                  {W1H_VIEW.map((v) => (
                    <div key={String(v.key)} className="min-w-0">
                      <span className="text-[9px] font-semibold text-[var(--muted)] uppercase tracking-wider">{v.label}</span>
                      <p className="text-[11px] text-[var(--foreground)] leading-snug">{(s[v.key] as string)?.trim() || "—"}</p>
                    </div>
                  ))}
                </div>

                {/* Status + progress */}
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <div className="flex items-center gap-1">
                    {STATUS.map((st) => (
                      <button
                        key={st.key}
                        onClick={() => patchLocal(s.id, { impl_status: st.key, ...(st.key === "done" ? { progress: 100 } : st.key === "not_started" ? { progress: 0 } : {}) })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${s.impl_status === st.key ? st.cls : "bg-[var(--bg-card2)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--border-md)]"}`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                    <input
                      type="range" min={0} max={100} step={5} value={s.progress ?? 0}
                      onChange={(e) => patchLocal(s.id, { progress: Number(e.target.value) })}
                      className="flex-1 accent-emerald-500"
                    />
                    <span className="text-[11px] font-bold text-[var(--foreground)] w-10 text-right">{s.progress ?? 0}%</span>
                  </div>
                </div>

                {/* Perubahan cara kerja */}
                <label className="block mb-2">
                  <span className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">Perubahan cara kerja</span>
                  <textarea
                    value={s.work_change ?? ""}
                    onChange={(e) => patchLocal(s.id, { work_change: e.target.value })}
                    placeholder="cara kerja apa yang berubah saat solusi ini dijalankan? (mis. proses/langkah/kebiasaan baru)"
                    rows={2}
                    className="w-full resize-y bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] leading-relaxed text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                  />
                </label>

                {/* Realisasi */}
                <label className="block mb-2">
                  <span className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">Realisasi (vs Success Indicator)</span>
                  <textarea
                    value={s.actual_result ?? ""}
                    onChange={(e) => patchLocal(s.id, { actual_result: e.target.value })}
                    placeholder="apa hasil nyata yang tercapai sejauh ini?"
                    rows={2}
                    className="w-full resize-y bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] leading-relaxed text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                  />
                </label>

                {/* Catatan evaluasi + AI */}
                <label className="block">
                  <span className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Catatan Evaluasi (formatif/sumatif)</span>
                    <button
                      onClick={() => draftEval(s)}
                      disabled={evalingId === s.id}
                      title="Draft evaluasi dengan AI"
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 disabled:opacity-60 text-[10px] font-semibold cursor-pointer transition-colors"
                    >
                      {evalingId === s.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />} Draft AI
                    </button>
                  </span>
                  <textarea
                    value={s.eval_note ?? ""}
                    onChange={(e) => patchLocal(s.id, { eval_note: e.target.value })}
                    placeholder="evaluasi: apakah Success Indicator tercapai? hambatan? langkah lanjut?"
                    rows={2}
                    className="w-full resize-y bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] leading-relaxed text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                  />
                </label>

                {/* Riwayat update implementasi & evaluasi */}
                <div className="mt-3 border-t border-[var(--border)] pt-2">
                  <button
                    onClick={() => toggleHist(s.id)}
                    className="flex items-center gap-1.5 text-[10px] font-semibold text-[var(--muted)] hover:text-[var(--foreground)] uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    <History className="w-3 h-3" />
                    Riwayat update
                    <ChevronDown className={`w-3 h-3 transition-transform ${openHist.has(s.id) ? "rotate-180" : ""}`} />
                  </button>

                  {openHist.has(s.id) && (
                    <div className="mt-2">
                      {hist[s.id] === undefined || hist[s.id] === null ? (
                        <p className="text-[11px] text-[var(--muted)] py-1">Memuat riwayat…</p>
                      ) : hist[s.id]!.length === 0 ? (
                        <p className="text-[11px] text-[var(--muted)] py-1">Belum ada riwayat. Perubahan status, progress, realisasi, atau catatan evaluasi akan tercatat di sini setelah disimpan.</p>
                      ) : (
                        <ol className="relative border-l border-[var(--border)] ml-1.5 space-y-3 py-1">
                          {hist[s.id]!.map((u) => {
                            const uc = statusCfg((u.impl_status ?? "not_started") as ImplStatus);
                            return (
                              <li key={u.id} className="ml-3.5 relative">
                                <span className={`absolute -left-[19px] top-1 w-2 h-2 rounded-full ${uc.bar}`} />
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[11px] font-semibold text-[var(--foreground)]">{u.note || "Diperbarui"}</span>
                                  {u.progress != null && (
                                    <span className="text-[10px] font-bold text-emerald-400">{u.progress}%</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-[var(--muted)] mt-0.5">
                                  <span>{fmtDateTime(u.created_at)}</span>
                                  {u.actor_name && <><span>·</span><span>{u.actor_name}</span></>}
                                </div>
                                {u.work_change?.trim() && (
                                  <p className="text-[10px] text-[var(--muted)] mt-1 line-clamp-2"><span className="font-semibold">Perubahan cara kerja:</span> {u.work_change.trim()}</p>
                                )}
                                {u.actual_result?.trim() && (
                                  <p className="text-[10px] text-[var(--muted)] mt-1 line-clamp-2"><span className="font-semibold">Realisasi:</span> {u.actual_result.trim()}</p>
                                )}
                                {u.eval_note?.trim() && (
                                  <p className="text-[10px] text-[var(--muted)] mt-0.5 line-clamp-2"><span className="font-semibold">Evaluasi:</span> {u.eval_note.trim()}</p>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
