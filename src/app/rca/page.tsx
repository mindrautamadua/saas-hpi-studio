"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Crosshair, ArrowRight, Loader2, Trash2, Database, ChevronDown, Check, Search, FileText } from "lucide-react";
import {
  listEngagements, createEngagement, deleteEngagement, listOrgUnits,
  type Engagement, type EngagementStatus, type JobFunctionOption,
  type DivisionOption, type KpiRow, type KpiSnapshot, type OrgUnit,
} from "@/lib/data";
import { Card, Pill, PagePurpose, HelpTip, CodeBadge, SkeletonList } from "@/components/ui";
import { useAuth } from "@/components/AuthContext";

const STATUS_META: Record<EngagementStatus, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-slate-500/10 border-slate-500/20 text-slate-400" },
  diagnosing: { label: "Diagnosa", cls: "bg-amber-500/10 border-amber-500/20 text-amber-400" },
  solution: { label: "Solusi", cls: "bg-blue-500/10 border-blue-500/20 text-blue-400" },
  done: { label: "Selesai", cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" },
};

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const round1 = (n: number) => Math.round(n * 10) / 10;
const achColor = (a: number) => (a >= 100 ? "text-emerald-400" : a >= 80 ? "text-amber-400" : "text-red-400");

function computeMeta(kpis: KpiRow[]): KpiSnapshot["meta"] {
  // Hanya KPI dengan capaian numerik yang dihitung; achievement null (realisasi belum
  // masuk) DIABAIKAN, bukan dianggap 0% — agar rata-rata & gap tidak terdistorsi.
  const rated = kpis.filter((k) => k.achievement !== null && k.achievement !== undefined && !Number.isNaN(Number(k.achievement)));
  const capped = rated.map((k) => Math.min(Math.max(Number(k.achievement), 0), 100));
  const avg = capped.length ? capped.reduce((a, b) => a + b, 0) / capped.length : 0;
  return {
    year: kpis[0]?.tahun ?? null,
    month: kpis[0]?.bulan ?? null,
    avgAchievement: round1(avg),
    gap: round1(100 - avg),
    totalKpi: kpis.length,
    underTarget: rated.filter((k) => Number(k.achievement) < 100).length,
  };
}

function Field({ label, value, onChange, placeholder, className, help }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; className?: string; help?: React.ReactNode }) {
  return (
    <label className={className}>
      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">{label}{help && <HelpTip content={help} />}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50" />
    </label>
  );
}

function Select({ label, value, onChange, children, className, disabled, help }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode; className?: string; disabled?: boolean; help?: React.ReactNode }) {
  return (
    <label className={className}>
      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">{label}{help && <HelpTip content={help} />}</span>
      <div className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}
          className="w-full appearance-none bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 pr-8 text-xs text-[var(--foreground)] focus:outline-none focus:border-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed">
          {children}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </label>
  );
}

export default function RcaListPage() {
  const router = useRouter();
  const { user, activeCompany } = useAuth();
  // PIC engagement = konsultan yang login. Hanya peran non-viewer (consultant/
  // owner/admin) yang boleh membuat engagement — sejalan dengan guard canWrite server.
  const canCreate = activeCompany ? activeCompany.role !== "viewer" : false;

  const [items, setItems] = useState<Engagement[] | null>(null);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Prefill dari Dashboard Corporate: /rca?jf=<fungsi> membuka form & memilih fungsi.
  const [pendingJf, setPendingJf] = useState<string | null>(null);

  const [years, setYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [jobFns, setJobFns] = useState<JobFunctionOption[]>([]);
  const [divisions, setDivisions] = useState<DivisionOption[]>([]);
  const [selectedDivs, setSelectedDivs] = useState<string[]>([]);
  const [allKpis, setAllKpis] = useState<KpiRow[]>([]);
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(new Set());

  const [jfLoading, setJfLoading] = useState(false);
  const [divLoading, setDivLoading] = useState(false);
  const [kpiLoading, setKpiLoading] = useState(false);

  const [orgUnits, setOrgUnits] = useState<OrgUnit[]>([]);

  const [form, setForm] = useState({
    jobFunction: "", orgUnitId: "",
    title: "", client_unit: "", business_goal: "",
    target_performance: "", current_performance: "", performance_gap: "",
  });

  function load() { listEngagements().then(setItems).catch((e) => setErr(String(e?.message ?? e))); }
  useEffect(load, []);

  // Baca ?jf= sekali saat mount → buka form & tandai fungsi untuk diprefill.
  useEffect(() => {
    const jf = new URLSearchParams(window.location.search).get("jf");
    if (jf) { setPendingJf(jf); setShowForm(true); }
  }, []);

  // Setelah daftar job function termuat, terapkan pilihan prefill satu kali.
  useEffect(() => {
    if (!pendingJf || !jobFns.length) return;
    if (jobFns.some((j) => j.job_function === pendingJf)) onJobFunction(pendingJf);
    setPendingJf(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingJf, jobFns]);

  // Saat form dibuka, muat struktur & job function dari PERUSAHAAN AKTIF (bukan pilih
  // konsultan). PIC sudah pasti = user login; company diambil dari header switcher.
  const companyId = activeCompany?.id ?? null;
  useEffect(() => {
    if (!showForm || !companyId) return;
    let canceled = false;
    async function loadCompanyMeta(cid: string) {
      // Muat org unit company aktif (untuk scope engagement). Diam-diam bila gagal.
      listOrgUnits(cid).then((u) => { if (!canceled) setOrgUnits(u.filter((x) => x.is_active)); }).catch(() => { if (!canceled) setOrgUnits([]); });
      // Tahun data KPI tersedia → default ke tahun terbaru (item pertama).
      fetch(`/api/hpi/kpi-years?companyId=${cid}`).then((r) => r.json())
        .then((j) => { if (!canceled && Array.isArray(j.years)) { setYears(j.years); setSelectedYear((prev) => prev ?? j.years[0] ?? null); } })
        .catch(() => {});
      setJfLoading(true);
      try {
        const j = await (await fetch(`/api/hpi/job-functions?companyId=${cid}`)).json();
        if (canceled) return;
        if (j.jobFunctions) setJobFns(j.jobFunctions); else if (j.error) setErr(j.error);
      } catch (e) {
        if (!canceled) setErr(String((e as Error)?.message ?? e));
      } finally {
        if (!canceled) setJfLoading(false);
      }
    }
    loadCompanyMeta(companyId);
    return () => { canceled = true; };
  }, [showForm, companyId]);
  const selectedKpis = useMemo(() => allKpis.filter((k) => selectedCodes.has(k.kode_kpi)), [allKpis, selectedCodes]);

  // recompute autofill performance fields whenever the selected KPI set / divisi changes.
  // Hanya menimpa field yang MASIH berisi nilai auto sebelumnya (atau kosong) — suntingan
  // manual user dipertahankan (lastAutoRef melacak nilai auto terakhir per field).
  const lastAutoRef = useRef<{ client_unit: string; target_performance: string; current_performance: string; performance_gap: string }>(
    { client_unit: "", target_performance: "", current_performance: "", performance_gap: "" }
  );
  function applyAutofill(kpis: KpiRow[], divs: string[]) {
    const m = computeMeta(kpis);
    const period = m.year ? ` (per ${MONTHS[m.month ?? 0] ?? ""} ${m.year})` : "";
    const next = {
      client_unit: divs.length ? divs.join(", ") : "",
      target_performance: `Capaian 100% (${m.totalKpi} KPI terpilih tercapai)`,
      current_performance: `Capaian rata-rata ${m.avgAchievement}%${period}`,
      performance_gap: `${m.gap} poin · ${m.underTarget}/${m.totalKpi} KPI di bawah target`,
    };
    const prev = lastAutoRef.current;
    setForm((f) => {
      // Pertahankan nilai user bila ia sudah mengedit (berbeda dari auto sebelumnya & tak kosong).
      const keep = (cur: string, was: string) => (cur === "" || cur === was ? null : cur);
      return {
        ...f,
        client_unit: next.client_unit === "" ? f.client_unit : (keep(f.client_unit, prev.client_unit) ?? next.client_unit),
        target_performance: keep(f.target_performance, prev.target_performance) ?? next.target_performance,
        current_performance: keep(f.current_performance, prev.current_performance) ?? next.current_performance,
        performance_gap: keep(f.performance_gap, prev.performance_gap) ?? next.performance_gap,
      };
    });
    lastAutoRef.current = { ...next, client_unit: next.client_unit || prev.client_unit };
  }

  async function onJobFunction(jf: string) {
    setForm((f) => ({ ...f, jobFunction: jf, title: f.title || (jf ? `Perbaikan performa fungsi ${jf}` : ""), business_goal: f.business_goal || (jf ? `Meningkatkan capaian KPI fungsi ${jf}` : "") }));
    setDivisions([]); setSelectedDivs([]); setAllKpis([]); setSelectedCodes(new Set());
    if (!jf || !companyId) return;
    setDivLoading(true); setErr(null);
    try {
      const j = await (await fetch(`/api/hpi/divisions?companyId=${companyId}&jobFunction=${encodeURIComponent(jf)}`)).json();
      if (j.error) { setErr(j.error); return; }
      const divs = (j.divisions ?? []) as DivisionOption[];
      setDivisions(divs);
      const all = divs.map((d) => d.divisi);
      setSelectedDivs(all);
      await fetchKpis(jf, all);
    } finally { setDivLoading(false); }
  }

  // Ganti tahun data → tarik ulang KPI untuk fungsi & divisi terpilih pada tahun itu.
  function onYear(y: number) {
    setSelectedYear(y);
    if (form.jobFunction && selectedDivs.length) fetchKpis(form.jobFunction, selectedDivs, y);
  }

  async function fetchKpis(jf: string, divs: string[], year: number | null = selectedYear) {
    if (!companyId) return;
    setKpiLoading(true);
    try {
      const qs = `companyId=${companyId}&jobFunction=${encodeURIComponent(jf)}${divs.length ? `&divisions=${encodeURIComponent(divs.join(","))}` : ""}${year ? `&tahun=${year}` : ""}`;
      const j = await (await fetch(`/api/hpi/kpis?${qs}`)).json();
      if (j.error) { setErr(j.error); return; }
      const kpis = (j.kpis ?? []) as KpiRow[];
      setAllKpis(kpis);
      // default: hanya KPI yang ada gap (capaian < 100). Bila tak ada, pilih semua.
      const gap = kpis.filter((k) => (Number(k.achievement) || 0) < 100).map((k) => k.kode_kpi);
      const def = new Set(gap.length ? gap : kpis.map((k) => k.kode_kpi));
      setSelectedCodes(def);
      applyAutofill(kpis.filter((k) => def.has(k.kode_kpi)), divs);
    } finally { setKpiLoading(false); }
  }

  function toggleDiv(divisi: string) {
    const next = selectedDivs.includes(divisi) ? selectedDivs.filter((d) => d !== divisi) : [...selectedDivs, divisi];
    setSelectedDivs(next);
    if (form.jobFunction && next.length) fetchKpis(form.jobFunction, next);
    else { setAllKpis([]); setSelectedCodes(new Set()); }
  }

  function toggleKpi(code: string) {
    const next = new Set(selectedCodes);
    if (next.has(code)) next.delete(code); else next.add(code);
    setSelectedCodes(next);
    applyAutofill(allKpis.filter((k) => next.has(k.kode_kpi)), selectedDivs);
  }
  function selectKpis(which: "all" | "none" | "gap") {
    let next: Set<string>;
    if (which === "all") next = new Set(allKpis.map((k) => k.kode_kpi));
    else if (which === "none") next = new Set();
    else next = new Set(allKpis.filter((k) => (Number(k.achievement) || 0) < 100).map((k) => k.kode_kpi));
    setSelectedCodes(next);
    applyAutofill(allKpis.filter((k) => next.has(k.kode_kpi)), selectedDivs);
  }

  async function submit() {
    if (!form.title.trim()) { setErr("Judul engagement wajib diisi."); return; }
    setSaving(true); setErr(null);
    try {
      const snapshot: KpiSnapshot | null = form.jobFunction && selectedKpis.length
        ? { jobFunction: form.jobFunction, divisions: selectedDivs, meta: computeMeta(selectedKpis), kpis: selectedKpis }
        : null;
      const created = await createEngagement({
        title: form.title.trim(),
        client_unit: form.client_unit.trim() || null,
        org_unit_id: form.orgUnitId || null,
        company_id: activeCompany?.id ?? null,
        company_name: activeCompany?.nama ?? null,
        business_goal: form.business_goal.trim() || null,
        target_performance: form.target_performance.trim() || null,
        current_performance: form.current_performance.trim() || null,
        performance_gap: form.performance_gap.trim() || null,
        job_functions: form.jobFunction ? [form.jobFunction] : [],
        consultant: user?.nama ?? user?.username ?? null,
        status: "draft",
        kpi_snapshot: snapshot,
      });
      router.push(`/rca/${created.id}`);
    } catch (e) { setErr(String((e as Error)?.message ?? e)); setSaving(false); }
  }

  async function remove(id: string, title: string) {
    if (!confirm(`Hapus engagement "${title}"? Semua assessment terkait ikut terhapus.`)) return;
    await deleteEngagement(id); load();
  }

  const selMeta = computeMeta(selectedKpis);

  return (
    <div className="p-6 max-w-[1100px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--foreground)]">Root Cause Analysis (BEM)</h2>
            <p className="text-sm text-[var(--muted)] mt-1">Pilih engagement untuk dianalisa, atau buat engagement baru.</p>
          </div>
          {canCreate ? (
            <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98]">
              <Plus className="w-4 h-4" /> Engagement Baru
            </button>
          ) : (
            <span className="text-[11px] text-[var(--muted)] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2" title="Hanya peran consultant/owner/admin yang dapat membuat engagement.">
              Peran viewer — hanya dapat melihat
            </span>
          )}
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Daftar seluruh engagement perbaikan performa — satu engagement mewakili satu kasus gap performa yang dianalisa."
          tujuan="Membuat engagement berbasis konsultan + job function (lintas divisi), lalu memilih KPI mana yang masuk lingkup analisa — data tertarik dari IHCMIS."
        />

        {err && <div className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">{err}</div>}

        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden mb-5">
            <Card className="p-5">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Business Analysis — Project Charter</p>

              <div className="mb-3">
                <Select
                  label={`Tahun Data Analisa ${selectedYear ? "" : "(memuat…)"}`}
                  value={selectedYear ? String(selectedYear) : ""}
                  onChange={(v) => v && onYear(Number(v))}
                  disabled={!companyId || years.length === 0}
                  className="md:max-w-[240px]"
                  help={<span>Data KPI melekat ke <span className="font-semibold text-[var(--foreground)]">tahun tertentu</span>. Pilih tahun yang dianalisa — capaian, KPI gap, dan isian karyawan mengikuti tahun ini. Default: tahun terbaru yang punya data.</span>}
                >
                  {years.length === 0 && <option value="">{companyId ? "memuat…" : "pilih perusahaan dulu"}</option>}
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </Select>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <label>
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">
                    Consultant (PIC) *
                    <HelpTip content={<span>PIC engagement adalah konsultan yang sedang login. Ditetapkan otomatis dan tidak dapat diubah.</span>} />
                  </span>
                  <div className="w-full flex items-center gap-2 bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--foreground)]">
                    <span className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 text-white text-[10px] font-semibold uppercase">
                      {(user?.nama || user?.username || "?").charAt(0)}
                    </span>
                    <span className="font-medium truncate">{user?.nama || user?.username || "—"}</span>
                    <span className="ml-auto text-[9px] uppercase tracking-wider text-[var(--muted)] shrink-0">Konsultan</span>
                  </div>
                </label>
                <Select
                  label={`Job Function ${jfLoading ? "(memuat…)" : ""}`}
                  value={form.jobFunction}
                  onChange={onJobFunction}
                  disabled={!companyId || jfLoading}
                  help={
                    <span>
                      Fungsi dari sebuah jabatan (mis. HR, Finance, IT) — dari data IHCMIS. Satu fungsi mencakup banyak karyawan <span className="font-semibold text-[var(--foreground)]">lintas divisi</span>; KPI tertarik otomatis lewat karyawan pengemban.
                    </span>
                  }
                >
                  <option value="">{companyId ? "— pilih job function —" : "perusahaan aktif belum dipilih"}</option>
                  {jobFns.map((j) => <option key={j.job_function} value={j.job_function}>{j.job_function} ({j.kpi_count} KPI · {j.employees} pegawai)</option>)}
                </Select>
              </div>

              {/* Divisi multi-select (lintas divisi dalam 1 fungsi) */}
              {form.jobFunction && (
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">
                      Divisi dalam lingkup {divLoading && "(memuat…)"}
                      <HelpTip
                        content={
                          <span>
                            Satu job function biasanya tersebar di beberapa divisi. Centang divisi yang masuk lingkup engagement; daftar KPI menyesuaikan. Hanya divisi yang <span className="font-semibold text-[var(--foreground)]">memiliki KPI</span> yang ditampilkan.
                          </span>
                        }
                      />
                    </span>
                    {divisions.length > 0 && (
                      <div className="flex gap-2 text-[10px]">
                        <button onClick={() => { const all = divisions.map((d) => d.divisi); setSelectedDivs(all); fetchKpis(form.jobFunction, all); }} className="text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">Semua</button>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {divisions.map((d) => {
                      const on = selectedDivs.includes(d.divisi);
                      return (
                        <button key={d.divisi} onClick={() => toggleDiv(d.divisi)}
                          className={`text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition-colors duration-200 ${on ? "bg-blue-500/15 border-blue-500/40 text-blue-400" : "bg-[var(--bg-card2)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"}`}>
                          {on && <Check className="w-3 h-3 inline mr-1 -mt-0.5" />}{d.divisi} <span className="opacity-60">· {d.kpi_count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* KPI selectable list */}
              {kpiLoading && <div className="flex items-center gap-2 text-xs text-[var(--muted)] mt-3"><Loader2 className="w-4 h-4 animate-spin" /> Menarik KPI terkait…</div>}
              {!kpiLoading && allKpis.length > 0 && (
                <Card className="mt-3 p-3 bg-emerald-500/[0.03] border-emerald-500/20">
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="text-[11px] font-semibold text-[var(--foreground)]">
                        Pilih KPI lingkup engagement — <span className="text-emerald-400">{selectedKpis.length}</span>/{allKpis.length} dipilih · capaian {selMeta.avgAchievement}% · {selMeta.underTarget} di bawah target{selMeta.year ? <> · periode <span className="text-blue-400">{MONTHS[selMeta.month ?? 0] ?? ""} {selMeta.year}</span></> : ""}
                      </span>
                      <HelpTip
                        content={
                          <span>
                            Capaian dihitung <span className="font-semibold text-[var(--foreground)]">polarity-aware</span> (MAX: realisasi/sasaran; MIN: sasaran/realisasi). Default yang dicentang hanya KPI <span className="text-amber-400">ber-gap</span> (capaian &lt; 100%); KPI tanpa gap boleh ditambah bila relevan. Hanya KPI tercentang yang masuk lingkup &amp; menjadi bukti untuk AI.
                          </span>
                        }
                      />
                    </div>
                    <div className="flex gap-2 text-[10px]">
                      <button onClick={() => selectKpis("gap")} className="text-amber-400 hover:text-amber-300 cursor-pointer transition-colors duration-200">Hanya gap</button>
                      <button onClick={() => selectKpis("all")} className="text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">Semua</button>
                      <button onClick={() => selectKpis("none")} className="text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors duration-200">Kosongkan</button>
                    </div>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-[11px]">
                      <thead>
                        <tr className="text-[var(--muted)] text-left sticky top-0 bg-[var(--bg-card)]">
                          <th className="py-1 pr-2 font-semibold w-8"></th>
                          <th className="py-1 pr-2 font-semibold">KPI</th>
                          <th className="py-1 px-2 font-semibold text-right">Sasaran</th>
                          <th className="py-1 px-2 font-semibold text-right">Realisasi</th>
                          <th className="py-1 pl-2 font-semibold text-right">Capaian</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allKpis.map((k) => {
                          const a = Number(k.achievement) || 0;
                          const on = selectedCodes.has(k.kode_kpi);
                          return (
                            <tr key={k.kode_kpi} className={`border-t border-[var(--border)]/50 cursor-pointer ${on ? "" : "opacity-55"}`} onClick={() => toggleKpi(k.kode_kpi)}>
                              <td className="py-1 pr-2">
                                <span className={`w-4 h-4 rounded border flex items-center justify-center ${on ? "bg-emerald-500 border-emerald-500" : "border-[var(--border-md)]"}`}>
                                  {on && <Check className="w-3 h-3 text-white" />}
                                </span>
                              </td>
                              <td className="py-1 pr-2 text-[var(--foreground)]">{k.kpi} <span className="text-[var(--muted)]">{k.satuan ? `(${k.satuan})` : ""}</span></td>
                              <td className="py-1 px-2 text-right text-[var(--muted)]">{k.avg_sasaran ?? "—"}</td>
                              <td className="py-1 px-2 text-right text-[var(--muted)]">{k.avg_realisasi ?? "—"}</td>
                              <td className={`py-1 pl-2 text-right font-bold ${achColor(a)}`}>{k.achievement != null ? `${k.achievement}%` : "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[10px] text-[var(--muted)] mt-2">Default: hanya KPI ber-gap (capaian &lt; 100%) yang dicentang. KPI tanpa gap bisa ditambahkan bila relevan untuk konteks.</p>
                </Card>
              )}

              <div className="grid md:grid-cols-2 gap-3 mt-3">
                <Field label="Judul Engagement *" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="mis. Perbaikan performa fungsi HR" className="md:col-span-2" />
                <Select
                  label="Unit Organisasi (scope)"
                  value={form.orgUnitId}
                  onChange={(v) => setForm({ ...form, orgUnitId: v })}
                  disabled={!companyId || orgUnits.length === 0}
                  className="md:col-span-2"
                  help={<span>Kaitkan engagement ini ke satu unit organisasi (divisi/dept/tim) di <span className="font-semibold text-[var(--foreground)]">Struktur Organisasi</span>. Kosongkan bila lingkupnya seluruh perusahaan. Berbeda dari &quot;Unit / Divisi&quot; di bawah yang hanya teks bebas.</span>}
                >
                  <option value="">— seluruh perusahaan (company-wide) —</option>
                  {orgUnits.map((u) => <option key={u.id} value={u.id}>{"· ".repeat(u.depth)}{u.name}{u.unit_type ? ` (${u.unit_type})` : ""}</option>)}
                </Select>
                <Field label="Unit / Divisi (lintas divisi)" value={form.client_unit} onChange={(v) => setForm({ ...form, client_unit: v })} placeholder="otomatis dari divisi terpilih" className="md:col-span-2" />
                <Field label="Business Goal" value={form.business_goal} onChange={(v) => setForm({ ...form, business_goal: v })} placeholder="sasaran bisnis unit" className="md:col-span-2" />
                <Field label="Target Performance" value={form.target_performance} onChange={(v) => setForm({ ...form, target_performance: v })} placeholder="otomatis dari KPI terpilih"
                  help={<span>Target, Current &amp; Gap terisi <span className="font-semibold text-[var(--foreground)]">otomatis</span> dari KPI terpilih (capaian rata-rata vs target 100%) dan tetap bisa Anda edit manual.</span>} />
                <Field label="Current Performance" value={form.current_performance} onChange={(v) => setForm({ ...form, current_performance: v })} placeholder="otomatis dari KPI terpilih" />
                <Field label="Performance Gap" value={form.performance_gap} onChange={(v) => setForm({ ...form, performance_gap: v })} placeholder="otomatis dari KPI terpilih" className="md:col-span-2" />
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowForm(false)} className="px-3 py-2 rounded-lg text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors duration-200">Batal</button>
                <button onClick={submit} disabled={saving} className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />} Buat &amp; Mulai Analisa
                </button>
              </div>
            </Card>
          </motion.div>
        )}

        {items === null ? (
          <SkeletonList rows={4} />
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <Crosshair className="w-10 h-10 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada engagement</p>
            <p className="text-xs text-[var(--muted)] mt-1">Buat engagement pertama untuk memulai Influence/Cause Analysis.</p>
          </Card>
        ) : (() => {
          const ql = query.trim().toLowerCase();
          const filtered = ql
            ? items.filter((e) => `${e.code ?? ""} ${e.title} ${e.client_unit ?? ""} ${e.consultant ?? ""}`.toLowerCase().includes(ql))
            : items;
          return (
          <>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder="Cari engagement (kode ENG-…, judul, unit, konsultan)…"
              className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg pl-9 pr-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
            />
          </div>
          {filtered.length === 0 ? (
            <Card className="p-6 text-center"><p className="text-xs text-[var(--muted)]">Tidak ada engagement cocok dengan “{query}”.</p></Card>
          ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {filtered.map((e) => {
              const st = STATUS_META[e.status] ?? STATUS_META.draft;
              return (
                <Card key={e.id} className="p-4 hover:border-blue-500/30 transition-colors group">
                  <div className="flex items-start justify-between gap-2">
                    <button onClick={() => router.push(`/rca/${e.id}`)} className="flex-1 text-left min-w-0 cursor-pointer">
                      <div className="flex items-center gap-2 mb-0.5">
                        <CodeBadge code={e.code} />
                        <h3 className="text-sm font-bold text-[var(--foreground)] group-hover:text-blue-400 transition-colors truncate">{e.title}</h3>
                      </div>
                      <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{e.client_unit || "—"}{e.consultant ? ` · ${e.consultant}` : ""}</p>
                    </button>
                    <button onClick={() => router.push(`/engagement-report/${e.id}`)} title="Laporan engagement" aria-label="Laporan engagement" className="p-1.5 rounded-lg text-[var(--muted)] hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer transition-colors duration-200 shrink-0">
                      <FileText className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => remove(e.id, e.title)} title="Hapus" aria-label="Hapus engagement" className="p-1.5 rounded-lg text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors duration-200 shrink-0">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button onClick={() => router.push(`/rca/${e.id}`)} className="w-full text-left cursor-pointer">
                    {e.business_goal && <p className="text-[11px] text-[var(--foreground)] mt-2 line-clamp-2">{e.business_goal}</p>}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Pill className={st.cls}>{st.label}</Pill>
                        {e.org_unit_name && <Pill className="bg-violet-500/10 border-violet-500/20 text-violet-400">{e.org_unit_name}</Pill>}
                        {e.job_functions?.[0] && <Pill className="bg-blue-500/10 border-blue-500/20 text-blue-400">{e.job_functions[0]}</Pill>}
                      </div>
                      {e.performance_gap && <span className="text-[11px] text-amber-400 font-semibold truncate max-w-[45%]" title={e.performance_gap}>{e.performance_gap}</span>}
                    </div>
                  </button>
                </Card>
              );
            })}
          </div>
          )}
          </>
          );
        })()}
      </motion.div>
    </div>
  );
}
