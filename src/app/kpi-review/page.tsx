"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Users, Loader2, ChevronDown, Sparkles, Save, CheckCircle2, Eye, AlertTriangle,
  Target, Search, Building2,
} from "lucide-react";
import { Card, PagePurpose, SectionLabel, Pill, SkeletonList } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  listCompanies, listJobFunctions, listDivisions, fetchPersonKpis, fetchKpiReviews,
  saveKpiReview, generateKpiAiInsight,
  type CompanyOption, type JobFunctionOption, type DivisionOption,
  type PersonKpiSummary, type KpiReview, type KpiAiInsight, type ReviewStatus,
} from "@/lib/data";

const MONTHS = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const STATUS_META: Record<ReviewStatus, { label: string; cls: string; icon: typeof CheckCircle2 }> = {
  on_track: { label: "On Track", cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400", icon: CheckCircle2 },
  watch: { label: "Watch", cls: "bg-amber-500/10 border-amber-500/20 text-amber-400", icon: Eye },
  at_risk: { label: "At Risk", cls: "bg-red-500/10 border-red-500/20 text-red-400", icon: AlertTriangle },
};

/** Warna teks capaian: >=100 hijau, 80-99 amber, <80 merah. */
function achColor(a: number | null): string {
  if (a === null) return "text-[var(--muted)]";
  if (a >= 100) return "text-emerald-400";
  if (a >= 80) return "text-amber-400";
  return "text-red-400";
}

/** Saran status review dari capaian rata-rata (ambang sama dgn achColor):
 *  >=100 On Track, 80-99 Watch, <80 At Risk. Null bila capaian belum ada. */
function suggestStatus(a: number | null | undefined): ReviewStatus | null {
  if (a === null || a === undefined) return null;
  if (a >= 100) return "on_track";
  if (a >= 80) return "watch";
  return "at_risk";
}

export default function KpiReviewPage() {
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [jobFunctions, setJobFunctions] = useState<JobFunctionOption[]>([]);
  const [jobFunction, setJobFunction] = useState("");
  const [divisions, setDivisions] = useState<DivisionOption[]>([]);
  const [selDivisions, setSelDivisions] = useState<string[]>([]);

  const [people, setPeople] = useState<PersonKpiSummary[] | null>(null);
  const [period, setPeriod] = useState<{ year: number | null; month: number | null }>({ year: null, month: null });
  const [reviews, setReviews] = useState<Record<string, KpiReview>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [openNik, setOpenNik] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | "all">("all");

  // draft review state (per open person)
  const [draftStatus, setDraftStatus] = useState<ReviewStatus>("watch");
  const [draftNote, setDraftNote] = useState("");
  const [savingNik, setSavingNik] = useState<string | null>(null);
  const [aiNik, setAiNik] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<Record<string, KpiAiInsight>>({});

  // 1) load companies
  useEffect(() => {
    listCompanies().then(setCompanies).catch((e) => setError(e.message));
  }, []);

  // 2) company → job functions
  useEffect(() => {
    if (!companyId) { setJobFunctions([]); setJobFunction(""); return; }
    setJobFunctions([]); setJobFunction(""); setDivisions([]); setSelDivisions([]); setPeople(null);
    listJobFunctions(companyId).then(setJobFunctions).catch((e) => setError(e.message));
  }, [companyId]);

  // 3) job function → divisions
  useEffect(() => {
    if (!companyId || !jobFunction) { setDivisions([]); setSelDivisions([]); return; }
    setSelDivisions([]);
    listDivisions(companyId, jobFunction).then(setDivisions).catch(() => setDivisions([]));
  }, [companyId, jobFunction]);

  async function loadPeople() {
    if (!companyId || !jobFunction) return;
    setLoading(true); setError(null); setOpenNik(null);
    try {
      const [res, revs] = await Promise.all([
        fetchPersonKpis(companyId, jobFunction, selDivisions),
        fetchKpiReviews(companyId, jobFunction),
      ]);
      setPeople(res.people);
      setPeriod({ year: res.meta.year, month: res.meta.month });
      setReviews(Object.fromEntries(revs.map((r) => [r.nik_sap, r])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat data.");
      setPeople([]);
    } finally {
      setLoading(false);
    }
  }

  // auto-load saat job function dipilih / divisi berubah
  useEffect(() => {
    if (companyId && jobFunction) loadPeople();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, jobFunction, selDivisions]);

  const periodLabel = period.year ? `${MONTHS[period.month ?? 0] ?? ""} ${period.year}`.trim() : "—";

  const stats = useMemo(() => {
    const list = people ?? [];
    const avgs = list.map((p) => p.avgAchievement).filter((a): a is number => typeof a === "number");
    const avg = avgs.length ? Math.round((avgs.reduce((s, a) => s + a, 0) / avgs.length) * 10) / 10 : null;
    const reviewed = list.filter((p) => reviews[p.nik_sap]).length;
    const atRisk = list.filter((p) => reviews[p.nik_sap]?.status === "at_risk").length;
    return { total: list.length, avg, reviewed, atRisk };
  }, [people, reviews]);

  const filtered = useMemo(() => {
    let list = people ?? [];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((p) => p.nama.toLowerCase().includes(q) || (p.jabatan ?? "").toLowerCase().includes(q) || p.nik_sap.includes(q));
    }
    if (statusFilter !== "all") list = list.filter((p) => reviews[p.nik_sap]?.status === statusFilter);
    return list;
  }, [people, query, statusFilter, reviews]);

  function openPerson(p: PersonKpiSummary) {
    if (openNik === p.nik_sap) { setOpenNik(null); return; }
    setOpenNik(p.nik_sap);
    const existing = reviews[p.nik_sap];
    // Belum pernah direview → saran otomatis dari capaian (bisa diubah konsultan).
    setDraftStatus(existing?.status ?? suggestStatus(p.avgAchievement) ?? "watch");
    setDraftNote(existing?.note ?? "");
  }

  function toggleDivision(d: string) {
    setSelDivisions((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]);
  }

  async function handleSave(p: PersonKpiSummary) {
    setSavingNik(p.nik_sap);
    try {
      const saved = await saveKpiReview({
        companyId, nikSap: p.nik_sap, nama: p.nama, jabatan: p.jabatan, divisi: p.divisi,
        jobFunction, periodYear: period.year, periodMonth: period.month,
        status: draftStatus, note: draftNote || null,
        aiInsight: aiResult[p.nik_sap] ?? reviews[p.nik_sap]?.ai_insight ?? null,
        avgAchievement: p.avgAchievement,
      });
      setReviews((prev) => ({ ...prev, [p.nik_sap]: saved }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan review.");
    } finally {
      setSavingNik(null);
    }
  }

  async function handleAi(p: PersonKpiSummary) {
    setAiNik(p.nik_sap); setError(null);
    try {
      const insight = await generateKpiAiInsight({
        nama: p.nama, jabatan: p.jabatan, divisi: p.divisi, jobFunction,
        period: periodLabel, avgAchievement: p.avgAchievement, underTarget: p.underTarget, totalKpi: p.totalKpi,
        kpis: p.kpis,
      });
      setAiResult((prev) => ({ ...prev, [p.nik_sap]: insight }));
      setDraftStatus(insight.suggestedStatus ?? draftStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membuat AI insight.");
    } finally {
      setAiNik(null);
    }
  }

  const selectCls = "bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] cursor-pointer transition-colors duration-200 focus:border-[var(--primary)] outline-none";

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--foreground)]">Review KPI per Orang</h2>
            <p className="text-sm text-[var(--muted)]">Monitoring capaian KPI tiap pegawai & review kinerja berbantuan AI.</p>
          </div>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Memantau capaian KPI setiap pegawai dalam satu job function dan memberi penilaian (review) kinerja per orang."
          tujuan="Mengidentifikasi individu yang perlu perhatian, mencatat status & catatan review, serta memanfaatkan AI insight untuk rekomendasi tindak lanjut."
        />

        {/* Filter scope */}
        <Card className="p-4 mb-5">
          <SectionLabel>Pilih Scope</SectionLabel>
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)] flex items-center gap-1"><Building2 className="w-3 h-3" /> Perusahaan</span>
              <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={selectCls}>
                <option value="">— pilih perusahaan —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)] flex items-center gap-1"><Target className="w-3 h-3" /> Job Function</span>
              <select value={jobFunction} onChange={(e) => setJobFunction(e.target.value)} disabled={!companyId} className={cn(selectCls, !companyId && "opacity-50 cursor-not-allowed")}>
                <option value="">— pilih job function —</option>
                {jobFunctions.map((jf) => <option key={jf.job_function} value={jf.job_function}>{jf.job_function} ({jf.employees} org)</option>)}
              </select>
            </label>
          </div>

          {divisions.length > 0 && (
            <div className="mt-3">
              <span className="text-[11px] text-[var(--muted)]">Divisi (opsional, kosong = semua)</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {divisions.map((d) => {
                  const active = selDivisions.includes(d.divisi);
                  return (
                    <button
                      key={d.divisi}
                      onClick={() => toggleDivision(d.divisi)}
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors duration-200",
                        active
                          ? "bg-blue-500/15 border-blue-500/30 text-blue-400"
                          : "bg-[var(--bg-card2)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                      )}
                    >
                      {d.divisi} · {d.employees}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {/* Stats */}
        {people !== null && people.length > 0 && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { label: "Total Pegawai", value: stats.total, icon: Users, cls: "text-blue-400" },
                { label: "Capaian Rata-rata", value: stats.avg === null ? "—" : `${stats.avg}%`, icon: Target, cls: achColor(stats.avg) },
                { label: "Sudah Direview", value: `${stats.reviewed}/${stats.total}`, icon: CheckCircle2, cls: "text-emerald-400" },
                { label: "Status At Risk", value: stats.atRisk, icon: AlertTriangle, cls: "text-red-400" },
              ].map((s) => {
                const I = s.icon;
                return (
                  <Card key={s.label} className="p-4">
                    <div className="flex items-center justify-between">
                      <I className={`w-4 h-4 ${s.cls}`} />
                      <span className={cn("nums text-2xl font-bold tracking-tight", typeof s.value === "string" && s.value.includes("%") ? s.cls : "text-[var(--foreground)]")}>{s.value}</span>
                    </div>
                    <p className="text-[11px] text-[var(--muted)] mt-1">{s.label}</p>
                  </Card>
                );
              })}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
                Periode <span className="font-semibold text-[var(--foreground)]">{periodLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card2)] border border-[var(--border)]">
                  <Search className="w-3.5 h-3.5 text-[var(--muted)]" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama / jabatan / NIK"
                    className="bg-transparent outline-none text-xs text-[var(--foreground)] w-44 placeholder:text-[var(--muted)]"
                  />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as ReviewStatus | "all")} className={cn(selectCls, "py-1.5 text-xs")}>
                  <option value="all">Semua status</option>
                  <option value="on_track">On Track</option>
                  <option value="watch">Watch</option>
                  <option value="at_risk">At Risk</option>
                </select>
              </div>
            </div>
          </>
        )}

        {/* People list */}
        {loading ? (
          <SkeletonList rows={5} />
        ) : people === null ? (
          <Card className="p-10 text-center">
            <Users className="w-9 h-9 text-[var(--muted)] mx-auto mb-2" />
            <p className="text-sm text-[var(--muted)]">Pilih perusahaan &amp; job function untuk mulai monitoring.</p>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center">
            <Search className="w-9 h-9 text-[var(--muted)] mx-auto mb-2" />
            <p className="text-sm text-[var(--muted)]">Tidak ada pegawai yang cocok.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {filtered.map((p) => {
              const rev = reviews[p.nik_sap];
              const sm = rev ? STATUS_META[rev.status] : null;
              const suggested = suggestStatus(p.avgAchievement);
              const open = openNik === p.nik_sap;
              const insight = aiResult[p.nik_sap] ?? rev?.ai_insight ?? null;
              return (
                <Card key={p.nik_sap} className={cn("overflow-hidden transition-colors duration-200", open && "border-blue-500/30")}>
                  {/* Row header */}
                  <button onClick={() => openPerson(p)} className="w-full text-left p-3.5 flex items-center gap-3 cursor-pointer hover:bg-white/[0.02] transition-colors duration-200">
                    {p.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.foto_url} alt={p.nama} loading="lazy" className="w-9 h-9 rounded-full object-cover shrink-0 border border-[var(--border)]" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[var(--bg-card2)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[11px] font-bold text-[var(--muted)]">
                        {p.nama.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-[var(--foreground)] truncate">{p.nama}</h3>
                        {sm && <Pill className={sm.cls}><sm.icon className="w-3 h-3" /> {sm.label}</Pill>}
                      </div>
                      <p className="text-[11px] text-[var(--muted)] truncate">{p.jabatan || "—"}{p.divisi ? ` · ${p.divisi}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className={cn("nums text-base font-bold", achColor(p.avgAchievement))}>{p.avgAchievement === null ? "—" : `${p.avgAchievement}%`}</div>
                        <div className="text-[10px] text-[var(--muted)]">{p.underTarget}/{p.totalKpi} di bawah target</div>
                      </div>
                      <ChevronDown className={cn("w-4 h-4 text-[var(--muted)] transition-transform duration-200", open && "rotate-180")} />
                    </div>
                  </button>

                  {/* Expanded */}
                  {open && (
                    <div className="border-t border-[var(--border)] p-4 space-y-4">
                      {/* KPI table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
                              <th className="font-semibold pb-2 pr-3">KPI</th>
                              <th className="font-semibold pb-2 px-3 text-right">Sasaran</th>
                              <th className="font-semibold pb-2 px-3 text-right">Realisasi</th>
                              <th className="font-semibold pb-2 pl-3 text-right">Capaian</th>
                            </tr>
                          </thead>
                          <tbody>
                            {p.kpis.map((k) => (
                              <tr key={k.kode_kpi} className="border-t border-[var(--border)]">
                                <td className="py-2 pr-3">
                                  <div className="text-[var(--foreground)]">{k.kpi}</div>
                                  {k.perspektif && <div className="text-[10px] text-[var(--muted)]">{k.perspektif}</div>}
                                </td>
                                <td className="py-2 px-3 text-right nums text-[var(--muted)]">{k.sasaran ?? "—"}{k.satuan ? ` ${k.satuan}` : ""}</td>
                                <td className="py-2 px-3 text-right nums text-[var(--foreground)]">{k.realisasi ?? "—"}</td>
                                <td className={cn("py-2 pl-3 text-right nums font-semibold", achColor(k.achievement))}>{k.achievement === null ? "—" : `${k.achievement}%`}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* AI insight */}
                      {insight && (
                        <div className="rounded-lg bg-blue-500/[0.04] border border-blue-500/15 p-3 space-y-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-400"><Sparkles className="w-3.5 h-3.5" /> AI Insight</div>
                          <p className="text-xs text-[var(--foreground)] leading-relaxed">{insight.summary}</p>
                          <div className="grid md:grid-cols-3 gap-3">
                            <InsightList title="Kekuatan" items={insight.strengths} cls="text-emerald-400" />
                            <InsightList title="Perhatian" items={insight.concerns} cls="text-amber-400" />
                            <InsightList title="Rekomendasi" items={insight.recommendations} cls="text-blue-400" />
                          </div>
                        </div>
                      )}

                      {/* Review controls */}
                      <div className="flex flex-wrap items-end gap-3">
                        <div>
                          <span className="text-[11px] text-[var(--muted)] block mb-1">Status Review</span>
                          <div className="flex gap-1.5">
                            {(Object.keys(STATUS_META) as ReviewStatus[]).map((s) => {
                              const m = STATUS_META[s]; const active = draftStatus === s;
                              const isSuggested = suggested === s;
                              return (
                                <button
                                  key={s}
                                  onClick={() => setDraftStatus(s)}
                                  title={isSuggested ? `Tersaran otomatis dari capaian ${p.avgAchievement}%` : undefined}
                                  className={cn(
                                    "relative px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors duration-200 flex items-center gap-1",
                                    active ? m.cls : "bg-[var(--bg-card2)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]",
                                    !active && isSuggested && "border-dashed border-[var(--border-md)]"
                                  )}
                                >
                                  <m.icon className="w-3 h-3" /> {m.label}
                                  {isSuggested && (
                                    <Sparkles className="w-2.5 h-2.5 opacity-70" aria-label="tersaran otomatis" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {!rev && suggested && (
                            <span className="text-[10px] text-[var(--muted)] mt-1 block">
                              <Sparkles className="w-2.5 h-2.5 inline -mt-0.5 mr-0.5" />
                              Tersaran <span className="font-semibold text-[var(--foreground)]">{STATUS_META[suggested].label}</span> dari capaian {p.avgAchievement ?? "—"}% — bisa diubah.
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleAi(p)}
                          disabled={aiNik === p.nik_sap}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 cursor-pointer transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {aiNik === p.nik_sap ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          {aiNik === p.nik_sap ? "Menganalisa…" : "Analisa AI"}
                        </button>
                      </div>

                      <div>
                        <span className="text-[11px] text-[var(--muted)] block mb-1">Catatan Review</span>
                        <textarea
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          rows={2}
                          placeholder="Catatan konsultan untuk pegawai ini…"
                          className="w-full bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[10px] text-[var(--muted)]">
                          {rev ? `Terakhir direview: ${new Date(rev.updated_at).toLocaleString("id-ID")}` : "Belum pernah direview"}
                        </span>
                        {/* CTA utama halaman ini — amber (Trust & Authority, 1/viewport) */}
                        <button
                          onClick={() => handleSave(p)}
                          disabled={savingNik === p.nik_sap}
                          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {savingNik === p.nik_sap ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          Simpan Review
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}

function InsightList({ title, items, cls }: { title: string; items: string[]; cls: string }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <p className={cn("text-[10px] font-semibold uppercase tracking-wider mb-1", cls)}>{title}</p>
      <ul className="space-y-0.5">
        {items.map((it, i) => (
          <li key={i} className="text-[11px] text-[var(--foreground)] leading-snug flex gap-1.5">
            <span className={cn("shrink-0", cls)}>•</span> {it}
          </li>
        ))}
      </ul>
    </div>
  );
}
