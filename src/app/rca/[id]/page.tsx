"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { ArrowLeft, Loader2, Save, Sparkles, Check, Target } from "lucide-react";
import { BEM_FACTORS, factorByKey } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import { Card, Pill, PagePurpose, HelpTip, CodeBadge, Skeleton, SkeletonList } from "@/components/ui";
import { BemFishbone, severityOf } from "@/components/BemFishbone";
import { CollectionPanel } from "@/components/CollectionPanel";
import {
  getEngagement, getLatestAssessment, upsertAssessment, updateEngagement, listOrgUnits,
  type Engagement, type FactorResponse, type AiRcaResult, type SelectedSolution, type OrgUnit,
} from "@/lib/data";

function Icon({ name, className }: { name: string; className?: string }) {
  const C = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] ?? Icons.Square;
  return <C className={className} />;
}

const PROBE_LABELS = ["1", "2", "3", "4", "5"];
function probeColor(v: number, active: boolean): string {
  if (!active) return "bg-[var(--bg-card2)] text-[var(--muted)] border-[var(--border)]";
  if (v <= 2) return "bg-red-500 text-white border-red-500";
  if (v === 3) return "bg-amber-500 text-white border-amber-500";
  return "bg-emerald-500 text-white border-emerald-500";
}

function emptyResponse(): FactorResponse {
  return { probes: [0, 0, 0, 0, 0, 0], score: 0, note: "", causes: [] }; // 6 probe/faktor (hal. 59)
}

function avg(probes: number[]): number {
  const rated = probes.filter((p) => p > 0);
  if (rated.length === 0) return 0;
  return rated.reduce((a, b) => a + b, 0) / rated.length;
}

export default function RcaWorkbenchPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [eng, setEng] = useState<Engagement | null>(null);
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [contextNotes, setContextNotes] = useState("");
  const [practiceNotes, setPracticeNotes] = useState("");
  const [responses, setResponses] = useState<Record<string, FactorResponse>>(
    () => Object.fromEntries(BEM_FACTORS.map((f) => [f.key, emptyResponse()]))
  );
  const [selectedSolutions, setSelectedSolutions] = useState<SelectedSolution[]>([]);
  const [aiResult, setAiResult] = useState<AiRcaResult | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [orgUnits, setOrgUnits] = useState<OrgUnit[]>([]);

  // Form tambah solusi manual (konsultan) di panel rekomendasi
  const [customName, setCustomName] = useState("");
  const [customDetail, setCustomDetail] = useState("");
  const [customFactor, setCustomFactor] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const e = await getEngagement(id);
        if (cancelled) return;
        if (!e) { setNotFound(true); setLoading(false); return; }
        setEng(e);
        // Org unit aktif company ini (untuk mengubah scope engagement). Diam-diam bila gagal.
        if (e.company_id) listOrgUnits(e.company_id).then((u) => { if (!cancelled) setOrgUnits(u.filter((x) => x.is_active)); }).catch(() => {});
        const a = await getLatestAssessment(id);
        if (cancelled) return;
        if (a) {
          setAssessmentId(a.id);
          setContextNotes(a.context_notes ?? "");
          setPracticeNotes(a.practice_notes ?? "");
          setResponses({
            ...Object.fromEntries(BEM_FACTORS.map((f) => [f.key, emptyResponse()])),
            ...(a.responses ?? {}),
          });
          setSelectedSolutions(a.selected_solutions ?? []);
          setAiResult(a.ai_result ?? null);
        }
      } catch (e2) {
        setErr(String((e2 as Error)?.message ?? e2));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  async function changeOrgUnit(orgUnitId: string) {
    if (!eng) return;
    const prev = eng;
    const name = orgUnitId ? orgUnits.find((u) => u.id === orgUnitId)?.name ?? null : null;
    setEng({ ...eng, org_unit_id: orgUnitId || null, org_unit_name: name }); // optimistic
    try { await updateEngagement(eng.id, { org_unit_id: orgUnitId || null }); }
    catch (e) { setErr(String((e as Error)?.message ?? e)); setEng(prev); }
  }

  function setProbe(fk: string, idx: number, val: number) {
    setResponses((prev) => {
      const r = prev[fk] ?? emptyResponse();
      const probes = [...r.probes];
      probes[idx] = probes[idx] === val ? 0 : val; // toggle off if same
      return { ...prev, [fk]: { ...r, probes, score: avg(probes) } };
    });
  }
  function setNote(fk: string, note: string) {
    setResponses((prev) => ({ ...prev, [fk]: { ...(prev[fk] ?? emptyResponse()), note } }));
  }
  function toggleCause(fk: string, cause: string) {
    setResponses((prev) => {
      const r = prev[fk] ?? emptyResponse();
      const has = r.causes.includes(cause);
      return { ...prev, [fk]: { ...r, causes: has ? r.causes.filter((c) => c !== cause) : [...r.causes, cause] } };
    });
  }

  const ranked = useMemo(() => {
    return BEM_FACTORS
      .map((f) => ({ f, sev: severityOf(responses[f.key]?.score ?? 0), causes: responses[f.key]?.causes.length ?? 0 }))
      .filter((x) => x.sev > 0 || x.causes > 0)
      .sort((a, b) => b.sev - a.sev);
  }, [responses]);

  const ratedCount = useMemo(
    () => BEM_FACTORS.filter((f) => (responses[f.key]?.score ?? 0) > 0).length,
    [responses]
  );

  // Blok analisa (Fishbone/severity/AI/Solution) baru relevan setelah ada data penilaian.
  const hasData = ratedCount > 0 || !!aiResult || selectedSolutions.length > 0;

  function isSolutionSelected(fk: string, name: string) {
    return selectedSolutions.some((s) => s.factorKey === fk && s.solution === name);
  }
  function toggleSolution(s: SelectedSolution) {
    setSelectedSolutions((prev) =>
      prev.some((x) => x.factorKey === s.factorKey && x.solution === s.solution)
        ? prev.filter((x) => !(x.factorKey === s.factorKey && x.solution === s.solution))
        : [...prev, s]
    );
  }
  function removeSolution(fk: string, name: string) {
    setSelectedSolutions((prev) => prev.filter((x) => !(x.factorKey === fk && x.solution === name)));
  }
  function addCustomSolution() {
    const name = customName.trim();
    if (!name) return;
    // Cegah duplikat nama (lintas faktor) — samakan seperti dedup by-name saat seed.
    if (selectedSolutions.some((x) => x.solution.toLowerCase() === name.toLowerCase())) {
      setErr("Solusi dengan nama itu sudah ada di daftar terpilih.");
      return;
    }
    setSelectedSolutions((prev) => [
      ...prev,
      { factorKey: customFactor || "", solution: name, detail: customDetail.trim() || undefined, source: "manual" },
    ]);
    setCustomName(""); setCustomDetail(""); setCustomFactor(""); setErr(null);
  }

  const runAi = useCallback(async () => {
    if (!eng) return;
    setAiLoading(true); setErr(null);
    try {
      const res = await fetch("/api/rca/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engagement: {
            title: eng.title, client_unit: eng.client_unit, business_goal: eng.business_goal,
            performance_gap: eng.performance_gap, current_performance: eng.current_performance,
            target_performance: eng.target_performance, job_functions: eng.job_functions,
          },
          contextNotes,
          practiceNotes,
          responses,
          kpiContext: eng.kpi_snapshot
            ? {
                jobFunction: eng.kpi_snapshot.jobFunction,
                avgAchievement: eng.kpi_snapshot.meta.avgAchievement,
                underTarget: eng.kpi_snapshot.meta.underTarget,
                totalKpi: eng.kpi_snapshot.meta.totalKpi,
                gapKpis: eng.kpi_snapshot.kpis
                  .filter((k) => (Number(k.achievement) || 0) < 100)
                  .slice(0, 12)
                  .map((k) => ({ kpi: k.kpi, achievement: k.achievement, satuan: k.satuan, perspektif: k.perspektif })),
                strongKpis: eng.kpi_snapshot.kpis
                  .filter((k) => (Number(k.achievement) || 0) >= 100)
                  .sort((a, b) => (Number(b.achievement) || 0) - (Number(a.achievement) || 0))
                  .slice(0, 8)
                  .map((k) => ({ kpi: k.kpi, achievement: k.achievement, satuan: k.satuan, perspektif: k.perspektif })),
              }
            : null,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Gagal menganalisa.");
      setAiResult(j.result as AiRcaResult);
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setAiLoading(false);
    }
  }, [eng, contextNotes, practiceNotes, responses]);

  const save = useCallback(async () => {
    if (!eng) return;
    setSaving(true); setErr(null); setMsg(null);
    try {
      const selectedCauses = BEM_FACTORS.flatMap((f) =>
        (responses[f.key]?.causes ?? []).map((c) => ({ factorKey: f.key, cause: c }))
      );
      const a = await upsertAssessment(eng.id, assessmentId, {
        context_notes: contextNotes,
        practice_notes: practiceNotes,
        responses,
        selected_causes: selectedCauses,
        selected_solutions: selectedSolutions,
        ai_result: aiResult,
      });
      setAssessmentId(a.id);
      // Jangan pernah menurunkan engagement yang sudah difinalkan (done) saat menyimpan RCA.
      const newStatus = eng.status === "done"
        ? "done"
        : aiResult ? (selectedSolutions.length ? "solution" : "diagnosing") : eng.status === "draft" ? "diagnosing" : eng.status;
      if (newStatus !== eng.status) {
        await updateEngagement(eng.id, { status: newStatus });
        setEng((e) => (e ? { ...e, status: newStatus } : e));
      }
      setMsg("Tersimpan.");
      setTimeout(() => setMsg(null), 2500);
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setSaving(false);
    }
  }, [eng, assessmentId, contextNotes, practiceNotes, responses, selectedSolutions, aiResult]);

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
        <button onClick={() => router.push("/rca")} className="mt-3 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">← Kembali ke daftar</button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1200px] mx-auto pb-24">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <button onClick={() => router.push("/rca")} className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors duration-200">
            <ArrowLeft className="w-4 h-4" /> Daftar
          </button>
          <div className="flex items-center gap-2">
            {eng.finalized_at && <Pill className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400">Final</Pill>}
            {msg && <span className="text-[11px] text-emerald-400 max-w-[280px] truncate">{msg}</span>}
            <button
              onClick={save}
              disabled={saving}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--bg-card2)] hover:bg-[var(--bg-card)] border border-[var(--border-md)] text-[var(--foreground)] text-xs font-semibold cursor-pointer transition-colors duration-200 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
            </button>
            <button
              onClick={async () => {
                await save();
                const now = new Date().toISOString();
                await updateEngagement(eng.id, { finalized_at: now });
                setEng((e) => (e ? { ...e, finalized_at: now } : e));
              }}
              disabled={saving}
              title="Tandai RCA konsolidasi sebagai final"
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100 disabled:opacity-60"
            >
              <Check className="w-4 h-4" /> Finalkan
            </button>
          </div>
        </div>

        {/* Engagement header */}
        <Card className="p-5 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <CodeBadge code={eng.code} />
                <h2 className="text-base font-bold text-[var(--foreground)]">{eng.title}</h2>
              </div>
              <p className="text-xs text-[var(--muted)] mt-0.5">{eng.client_unit || "—"}{eng.consultant ? ` · ${eng.consultant}` : ""}</p>
              {eng.business_goal && <p className="text-xs text-[var(--foreground)] mt-2">{eng.business_goal}</p>}
              <div className="flex flex-wrap gap-2 mt-3">
                {orgUnits.length > 0 ? (
                  <label className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 pl-2.5 pr-1.5 py-0.5 text-[11px]">
                    <span className="font-medium">Unit:</span>
                    <select
                      value={eng.org_unit_id ?? ""}
                      onChange={(e) => changeOrgUnit(e.target.value)}
                      title="Ubah unit organisasi (scope engagement)"
                      className="bg-transparent text-violet-400 outline-none cursor-pointer max-w-[180px] [&>option]:bg-[var(--bg-card)] [&>option]:text-[var(--foreground)]"
                    >
                      <option value="">seluruh perusahaan</option>
                      {orgUnits.map((u) => <option key={u.id} value={u.id}>{"· ".repeat(u.depth)}{u.name}</option>)}
                    </select>
                  </label>
                ) : eng.org_unit_name && (
                  <Pill className="bg-violet-500/10 border-violet-500/20 text-violet-400">Unit: {eng.org_unit_name}</Pill>
                )}
                {eng.target_performance && <Pill className="bg-blue-500/10 border-blue-500/20 text-blue-400">Target: {eng.target_performance}</Pill>}
                {eng.current_performance && <Pill className="bg-slate-500/10 border-slate-500/20 text-slate-400">Current: {eng.current_performance}</Pill>}
                {eng.performance_gap && <Pill className="bg-amber-500/10 border-amber-500/20 text-amber-400">Gap: {eng.performance_gap}</Pill>}
              </div>
              {eng.job_functions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {eng.job_functions.map((j) => (
                    <span key={j} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg-card2)] text-[var(--muted)] border border-[var(--border)]">{j}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* KPI snapshot — bukti capaian dari IHCMIS */}
        {eng.kpi_snapshot && eng.kpi_snapshot.kpis.length > 0 && (
          <Card className="p-4 mb-4 bg-emerald-500/[0.03] border-emerald-500/20">
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Icons.Database className="w-4 h-4 text-emerald-400" />
                <p className="text-[11px] font-semibold text-[var(--foreground)]">
                  KPI fungsi <span className="text-emerald-400">{eng.kpi_snapshot.jobFunction}</span> — bukti capaian dari IHCMIS
                </p>
                {eng.kpi_snapshot.meta.year && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                    Tahun {eng.kpi_snapshot.meta.year}{eng.kpi_snapshot.meta.month ? ` · bln ${eng.kpi_snapshot.meta.month}` : ""}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[var(--muted)]">
                capaian {eng.kpi_snapshot.meta.avgAchievement}% · {eng.kpi_snapshot.meta.underTarget}/{eng.kpi_snapshot.meta.totalKpi} di bawah target
              </span>
            </div>
            {eng.kpi_snapshot.divisions?.length > 0 && (
              <p className="text-[10px] text-[var(--muted)] mb-2">Lingkup divisi: {eng.kpi_snapshot.divisions.join(" · ")}</p>
            )}
            <div className="max-h-48 overflow-y-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-[var(--muted)] text-left sticky top-0 bg-[var(--bg-card)]">
                    <th className="py-1 pr-2 font-semibold">KPI</th>
                    <th className="py-1 px-2 font-semibold text-right">Sasaran</th>
                    <th className="py-1 px-2 font-semibold text-right">Realisasi</th>
                    <th className="py-1 pl-2 font-semibold text-right">Capaian</th>
                  </tr>
                </thead>
                <tbody>
                  {eng.kpi_snapshot.kpis.map((k) => {
                    const a = Number(k.achievement) || 0;
                    const cls = a >= 100 ? "text-emerald-400" : a >= 80 ? "text-amber-400" : "text-red-400";
                    return (
                      <tr key={k.kode_kpi} className="border-t border-[var(--border)]/50">
                        <td className="py-1 pr-2 text-[var(--foreground)]">{k.kpi} <span className="text-[var(--muted)]">{k.satuan ? `(${k.satuan})` : ""}</span></td>
                        <td className="py-1 px-2 text-right text-[var(--muted)]">{k.avg_sasaran ?? "—"}</td>
                        <td className="py-1 px-2 text-right text-[var(--muted)]">{k.avg_realisasi ?? "—"}</td>
                        <td className={`py-1 pl-2 text-right font-bold ${cls}`}>{k.achievement != null ? `${k.achievement}%` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-[var(--muted)] mt-2">KPI di bawah target = sinyal gap yang dicari akar penyebabnya pada 6 faktor BEM (dipakai AI sebagai bukti).</p>
          </Card>
        )}

        {/* Pengumpulan data terdistribusi (partisipan mengisi sendiri) */}
        <CollectionPanel
          engagementId={eng.id}
          hasSnapshot={!!eng.kpi_snapshot}
          deadline={eng.deadline}
          onSaveDeadline={async (iso) => { await updateEngagement(eng.id, { deadline: iso }); setEng((e) => (e ? { ...e, deadline: iso } : e)); }}
          onAggregate={(resp, notes, practice, n) => {
            setResponses((prev) => ({ ...prev, ...resp }));
            setContextNotes(notes);
            setPracticeNotes(practice);
            setMsg(`Agregasi ${n} isian dimuat ke konsolidasi — tinjau & sesuaikan, lalu Finalkan.`);
            setTimeout(() => setMsg(null), 4000);
          }}
        />

        <PagePurpose
          className="mb-4"
          maksud="Workbench Influence/Cause Analysis — mendiagnosa akar masalah gap performa melalui 6 faktor Behavior Engineering Model (BEM)."
          tujuan="Menilai tiap faktor (skala 1–5), mencentang root cause, memvisualkan fishbone, lalu menghasilkan rekomendasi solusi (AI) sebagai input fase Solution Selection."
        />

        {err && <div className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">{err}</div>}

        {/* Context notes */}
        <Card className="p-4 mb-4">
          <div className="flex items-center gap-1.5 mb-2">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Narasi Gejala / Observasi Lapangan</p>
            <span className="text-[9px] text-[var(--muted)]">(opsional · disarankan)</span>
            <HelpTip
              content={
                <span>
                  <span className="font-semibold text-[var(--foreground)]">Bukti kualitatif</span> dari lapangan — pelengkap angka KPI.
                  Catat keluhan performer, temuan FGD/interview/observasi (BPI hal. 57).
                  <br /><br />
                  <span className="font-semibold text-[var(--foreground)]">Gunanya:</span> dikirim ke AI bersama skor 6 faktor &amp; KPI gap untuk memetakan gejala → faktor BEM yang tepat. Makin kaya narasi, makin tajam diagnosanya.
                  <br /><br />
                  <span className="text-[var(--muted)]">Contoh: “RM mengeluh data prospek kurang, kendaraan dinas sering mogok, bonus prestasi tidak jelas.”</span>
                  <br /><br />
                  <span className="text-[var(--muted)]">Tidak wajib — engagement tetap bisa disimpan &amp; dianalisa tanpa ini.</span>
                </span>
              }
            />
          </div>
          <textarea
            value={contextNotes}
            onChange={(e) => setContextNotes(e.target.value)}
            rows={14}
            placeholder="Catat gejala, keluhan performer, hasil FGD/interview/observasi… (jadi konteks untuk AI memetakan faktor BEM)"
            className="w-full min-h-[220px] max-h-[60vh] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50 resize-y leading-relaxed"
          />
        </Card>

        {/* Praktik kerja positif (cara kerja pada KPI tercapai) */}
        <Card className="p-4 mb-4 border-emerald-500/20">
          <div className="flex items-center gap-1.5 mb-2">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">Praktik Kerja Positif</p>
            <span className="text-[9px] text-[var(--muted)]">(dari isian karyawan · KPI tercapai)</span>
            <HelpTip
              content={
                <span>
                  <span className="font-semibold text-[var(--foreground)]">Cara kerja pada KPI yang tercapai (≥100%)</span> — bukan gejala masalah, tapi praktik baik yang berhasil.
                  <br /><br />
                  <span className="font-semibold text-[var(--foreground)]">Gunanya:</span> dikirim ke AI untuk mengenali praktik yang layak <span className="font-semibold text-[var(--foreground)]">distandarkan/direplikasi</span> (muncul sebagai “Praktik Baik untuk Distandarkan” pada hasil analisa).
                </span>
              }
            />
          </div>
          <textarea
            value={practiceNotes}
            onChange={(e) => setPracticeNotes(e.target.value)}
            rows={5}
            placeholder="Terisi otomatis saat menarik & agregasi isian — cara kerja pada KPI yang tercapai. Bisa ditinjau/disunting."
            className="w-full min-h-[110px] max-h-[50vh] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-emerald-500/50 resize-y leading-relaxed"
          />
        </Card>

        {/* 6-factor assessment */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">
              Penilaian 6 Faktor BEM · {ratedCount}/6 dinilai
            </p>
            <HelpTip
              content={
                <span>
                  Nilai tiap faktor lewat 6 pernyataan (probe) skala <span className="font-semibold text-[var(--foreground)]">1–5</span> (1 = sangat tidak setuju, 5 = sangat setuju). Skor <span className="font-semibold text-[var(--foreground)]">rendah</span> (kurang setuju) = kondisi faktor lebih bermasalah → <span className="font-semibold text-[var(--foreground)]">severity tinggi</span> → kandidat akar masalah.
                  <br /><br />
                  Prinsip BEM: dahulukan faktor <span className="text-sky-400">lingkungan</span> sebelum faktor <span className="text-emerald-400">individu</span>. Centang root cause tipikal &amp; beri catatan agar diagnosa AI lebih akurat.
                </span>
              }
            />
          </div>
          <span className="text-[10px] text-[var(--muted)]">1 = sangat tidak setuju · 5 = sangat setuju</span>
        </div>

        <div className="space-y-3">
          {BEM_FACTORS.map((f) => {
            const h = hue(f.hue);
            const r = responses[f.key] ?? emptyResponse();
            const sev = severityOf(r.score);
            return (
              <Card key={f.key} className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-lg ${h.bg} ${h.border} border flex items-center justify-center shrink-0`}>
                    <Icon name={f.icon} className={`w-4.5 h-4.5 ${h.text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[var(--foreground)]">{f.name}</h3>
                          <span className="text-[11px] text-[var(--muted)]">· {f.nameId}</span>
                        </div>
                        <p className="text-[11px] text-[var(--muted)] italic mt-0.5">“{f.diagnosticQuestion}”</p>
                      </div>
                      {sev > 0 && (
                        <Pill className={sev >= 60 ? "bg-red-500/10 border-red-500/20 text-red-400" : sev >= 35 ? "bg-amber-500/10 border-amber-500/20 text-amber-400" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"}>
                          severity {sev}
                        </Pill>
                      )}
                    </div>

                    {/* probes */}
                    <div className="mt-3 space-y-2">
                      {f.probes.map((p, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <span className="flex-1 text-[11px] text-[var(--foreground)]">{p}</span>
                          <div className="flex gap-1 shrink-0">
                            {PROBE_LABELS.map((lbl, vi) => {
                              const val = vi + 1;
                              const active = r.probes[idx] === val;
                              return (
                                <button
                                  key={val}
                                  onClick={() => setProbe(f.key, idx, val)}
                                  className={`w-7 h-7 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors duration-200 ${probeColor(val, active)}`}
                                >
                                  {lbl}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* causes checklist */}
                    <details className="mt-3 group">
                      <summary className="text-[11px] font-semibold text-[var(--muted)] cursor-pointer hover:text-[var(--foreground)] flex items-center gap-1.5">
                        <Icons.ListChecks className="w-3.5 h-3.5" />
                        Root cause tipikal ({r.causes.length} dicentang)
                      </summary>
                      <div className="grid md:grid-cols-2 gap-x-4 gap-y-1 mt-2">
                        {f.causes.map((c) => {
                          const checked = r.causes.includes(c);
                          return (
                            <label key={c} className="flex items-start gap-2 cursor-pointer group/c">
                              <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${checked ? `${h.dot} border-transparent` : "border-[var(--border-md)]"}`}>
                                {checked && <Check className="w-3 h-3 text-white" />}
                              </span>
                              <input type="checkbox" checked={checked} onChange={() => toggleCause(f.key, c)} className="hidden" />
                              <span className={`text-[11px] ${checked ? "text-[var(--foreground)]" : "text-[var(--muted)]"} group-hover/c:text-[var(--foreground)]`}>{c}</span>
                            </label>
                          );
                        })}
                      </div>
                    </details>

                    <input
                      value={r.note}
                      onChange={(e) => setNote(f.key, e.target.value)}
                      placeholder="Catatan faktor (opsional)…"
                      className="w-full mt-3 bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* ── Blok analisa: muncul setelah ada data penilaian ── */}
        {!hasData ? (
          <Card className="p-5 mt-4 bg-gradient-to-br from-blue-500/[0.03] to-transparent">
            <div className="flex items-start gap-3">
              <Icons.Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[var(--foreground)]">Tahap analisa aktif setelah penilaian terisi</p>
                <p className="text-[11px] text-[var(--muted)] mt-1 leading-relaxed">
                  Fishbone, peringkat severity, sintesis AI, dan Solution Selection akan muncul begitu ada data penilaian 6 faktor —
                  kumpulkan dari karyawan lalu <span className="text-[var(--foreground)] font-medium">“Tarik &amp; agregasi”</span>, atau nilai manual di atas.
                </p>
              </div>
            </div>
          </Card>
        ) : (
        <>
        {/* Fishbone */}
        <Card className="p-4 mt-4">
          <div className="flex items-center gap-1.5 mb-3">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Fishbone (Ishikawa) — Environment vs Individual</p>
            <HelpTip
              content={
                <span>
                  Diagram Ishikawa BEM: cabang <span className="text-sky-400">atas</span> = faktor lingkungan, cabang <span className="text-emerald-400">bawah</span> = faktor individu, bertemu di tulang “Performance Gap”. Tiap cabang menampilkan root cause yang Anda centang + angka severity faktornya.
                </span>
              }
            />
          </div>
          <BemFishbone responses={responses} />
        </Card>

        {/* Ranked severity */}
        {ranked.length > 0 && (
          <Card className="p-4 mt-3">
            <div className="flex items-center gap-1.5 mb-3">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Peringkat Faktor (severity)</p>
              <HelpTip
                content={
                  <span>
                    Severity <span className="font-semibold text-[var(--foreground)]">0–100</span> diturunkan dari skor faktor (skor 5 → 0, skor 1 → 100). Makin tinggi makin besar kemungkinan faktor itu menjadi akar masalah. Diurutkan dari yang paling berat.
                  </span>
                }
              />
            </div>
            <div className="space-y-2">
              {ranked.map(({ f, sev, causes }) => {
                const h = hue(f.hue);
                return (
                  <div key={f.key} className="flex items-center gap-3">
                    <span className="text-[11px] text-[var(--foreground)] w-44 shrink-0 truncate">{f.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--bg-card2)] overflow-hidden">
                      <div className={`h-full ${h.dot}`} style={{ width: `${Math.max(sev, 4)}%` }} />
                    </div>
                    <span className="text-[11px] font-bold text-[var(--foreground)] w-10 text-right">{sev}</span>
                    <span className="text-[10px] text-[var(--muted)] w-16 text-right">{causes} cause</span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* AI analysis */}
        <Card className="p-5 mt-4">
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-bold text-[var(--foreground)]">AI Root Cause &amp; Solution Synthesis</h3>
            </div>
            <button
              onClick={runAi}
              disabled={aiLoading || ratedCount === 0}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-violet-500 hover:bg-violet-600 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors duration-200"
            >
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {aiResult ? "Analisa Ulang" : "Analisa dengan AI"}
            </button>
          </div>
          <p className="text-[11px] text-[var(--muted)]">
            AI memetakan gejala + skor 6 faktor menjadi diagnosa akar masalah dan rekomendasi solusi, di-ground ke knowledge base BEM.
            {ratedCount === 0 && <span className="text-amber-400"> Nilai minimal satu faktor dulu.</span>}
          </p>

          {aiResult && (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-violet-500/5 border border-violet-500/20 p-3">
                <p className="text-xs text-[var(--foreground)] leading-relaxed">{aiResult.summary}</p>
              </div>

              {aiResult.rootCauses?.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Akar Masalah Teridentifikasi</p>
                  <div className="space-y-1.5">
                    {aiResult.rootCauses.map((rc, i) => {
                      const f = factorByKey(rc.factorKey);
                      const h = hue(f?.hue ?? "blue");
                      return (
                        <div key={i} className="flex items-start gap-2 text-[11px]">
                          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${h.dot} shrink-0`} />
                          <div>
                            <span className="font-semibold text-[var(--foreground)]">{rc.cause}</span>
                            <span className={`ml-1.5 ${h.text}`}>· {f?.name ?? rc.factorKey}</span>
                            {rc.evidence && <span className="text-[var(--muted)]"> — {rc.evidence}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(aiResult.goodPractices?.length ?? 0) > 0 && (
                <div>
                  <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider mb-2">Praktik Baik untuk Distandarkan</p>
                  <div className="space-y-1.5">
                    {aiResult.goodPractices!.map((gp, i) => {
                      const f = factorByKey(gp.factorKey);
                      return (
                        <div key={i} className="flex items-start gap-2 text-[11px]">
                          <Check className="mt-0.5 w-3 h-3 text-emerald-400 shrink-0" />
                          <div>
                            <span className="font-semibold text-[var(--foreground)]">{gp.practice}</span>
                            {f && <span className="ml-1.5 text-emerald-400/80">· {f.name}</span>}
                            {gp.evidence && <span className="text-[var(--muted)]"> — {gp.evidence}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {aiResult.recommendations?.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Rekomendasi Solusi — klik untuk memilih</p>
                  <div className="grid md:grid-cols-2 gap-2">
                    {aiResult.recommendations.map((rec, i) => {
                      const f = factorByKey(rec.factorKey);
                      const h = hue(f?.hue ?? "blue");
                      const sel = isSolutionSelected(rec.factorKey, rec.solution);
                      return (
                        <button
                          key={i}
                          onClick={() => toggleSolution({ factorKey: rec.factorKey, solution: rec.solution, detail: rec.rationale, source: "ai" })}
                          className={`text-left rounded-lg border p-3 cursor-pointer transition-colors duration-200 ${sel ? `${h.bg} ${h.border}` : "bg-[var(--bg-card2)] border-[var(--border)] hover:border-[var(--border-md)]"}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[var(--foreground)]">{rec.solution}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {typeof rec.benchmarkScore === "number" && <span className="text-[10px] font-bold text-emerald-400">ROI {rec.benchmarkScore}</span>}
                              {sel && <Check className={`w-3.5 h-3.5 ${h.text}`} />}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className={`text-[10px] ${h.text}`}>{f?.name ?? rec.factorKey}</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[var(--muted)] border border-[var(--border)]">{rec.type}</span>
                          </div>
                          {rec.rationale && <p className="text-[10px] text-[var(--muted)] mt-1.5 leading-relaxed">{rec.rationale}</p>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tambah solusi sendiri (konsultan) */}
              <div className="rounded-lg border border-dashed border-[var(--border-md)] p-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <Icons.Plus className="w-3.5 h-3.5 text-blue-400" />
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Tambah solusi sendiri</p>
                  <HelpTip content={<span>Untuk solusi kontekstual yang tidak muncul dari rekomendasi AI. Ditandai <span className="font-semibold text-[var(--foreground)]">manual</span> dan langsung masuk daftar solusi terpilih.</span>} />
                </div>
                <div className="grid sm:grid-cols-[1fr_auto] gap-2">
                  <input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCustomSolution()}
                    placeholder="Nama solusi (mis. Integrasi core-banking dengan LOS)…"
                    className="bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                  />
                  <select
                    value={customFactor}
                    onChange={(e) => setCustomFactor(e.target.value)}
                    title="Kaitkan ke faktor BEM (opsional)"
                    className="bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[11px] text-[var(--foreground)] focus:outline-none focus:border-blue-500/50 cursor-pointer"
                  >
                    <option value="">Faktor (opsional)…</option>
                    {BEM_FACTORS.map((f) => <option key={f.key} value={f.key}>{f.name}</option>)}
                  </select>
                </div>
                <div className="grid sm:grid-cols-[1fr_auto] gap-2 mt-2">
                  <input
                    value={customDetail}
                    onChange={(e) => setCustomDetail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCustomSolution()}
                    placeholder="Rasional / detail singkat (opsional)…"
                    className="bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                  />
                  <button
                    onClick={addCustomSolution}
                    disabled={!customName.trim()}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100"
                  >
                    <Icons.Plus className="w-3.5 h-3.5" /> Tambah
                  </button>
                </div>
              </div>

              {aiResult.generatedAt && (
                <p className="text-[9px] text-[var(--muted)]">Dihasilkan: {new Date(aiResult.generatedAt).toLocaleString("id-ID")}</p>
              )}
            </div>
          )}
        </Card>

        {/* Selected solutions summary */}
        {selectedSolutions.length > 0 && (
          <Card className="p-4 mt-3">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Solusi Dipilih ({selectedSolutions.length}) — kandidat untuk Solution Selection</p>
            <div className="flex flex-wrap gap-2">
              {selectedSolutions.map((s, i) => {
                const f = factorByKey(s.factorKey);
                const h = hue(f?.hue ?? "blue");
                const manual = s.source === "manual";
                return (
                  <span key={i} className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full border text-[11px] font-medium ${h.bg} ${h.border} ${h.text}`}>
                    {s.solution}
                    <span className={`text-[8px] font-bold uppercase tracking-wider px-1 py-0.5 rounded ${manual ? "bg-blue-500/15 text-blue-300" : "bg-violet-500/15 text-violet-300"}`} title={manual ? "Ditambahkan konsultan" : "Rekomendasi AI"}>
                      {manual ? "manual" : "AI"}
                    </span>
                    <button
                      onClick={() => removeSolution(s.factorKey, s.solution)}
                      title="Hapus dari daftar"
                      aria-label={`Hapus ${s.solution}`}
                      className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-red-500/20 hover:text-red-300 cursor-pointer transition-colors"
                    >
                      <Icons.X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          </Card>
        )}

        {/* Next phase CTA */}
        <Card className="p-4 mt-3 bg-gradient-to-br from-amber-500/[0.05] to-transparent">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <Icons.Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[var(--foreground)]">Lanjut ke Solution Selection (fase 5)</p>
                <p className="text-[11px] text-[var(--muted)]">
                  {selectedSolutions.length > 0
                    ? `${selectedSolutions.length} solusi terpilih akan dibawa sebagai kandidat untuk di-scoring & dikustomisasi 5W1H.`
                    : "Pilih dulu solusi di panel AI di atas, lalu lanjut untuk men-scoring & kustomisasi 5W1H."}
                </p>
              </div>
            </div>
            <button
              onClick={async () => { await save(); router.push(`/solution-selection/${eng.id}`); }}
              disabled={saving}
              title="Simpan pilihan lalu buka Solution Selection"
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100 shrink-0"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icons.ArrowRight className="w-4 h-4" />}
              Solution Selection
            </button>
          </div>
        </Card>
        </>
        )}
      </motion.div>
    </div>
  );
}
