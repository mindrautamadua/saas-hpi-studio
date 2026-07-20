"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, Save, Plus, Trash2, Check, Lightbulb, Target, Sparkles } from "lucide-react";
import { factorByKey, SOLUTION_SELECTION_CRITERIA } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import { Card, Pill, PagePurpose, HelpTip, CodeBadge, Skeleton, SkeletonList } from "@/components/ui";
import { SolutionQuadrant } from "@/components/SolutionQuadrant";
import {
  getEngagement, seedSolutionsFromAssessment, createSolution, updateSolution, deleteSolution,
  updateEngagement, solutionTotal, type Engagement, type Solution,
} from "@/lib/data";

const SCORE_COLS: {
  key: "score_impact" | "score_ease" | "score_cost" | "score_time";
  label: string;
  hint: string;
  def: string;
}[] = [
  {
    key: "score_impact", label: "Impact", hint: "5 = dampak tinggi",
    def: "Seberapa besar dampak solusi terhadap akar masalah & target KPI. Makin besar perbaikan yang dihasilkan, makin tinggi skornya. 1 = dampak kecil · 5 = dampak sangat tinggi.",
  },
  {
    key: "score_ease", label: "Mudah", hint: "5 = mudah dilaksanakan",
    def: "Kemudahan implementasi — kesiapan sumber daya, kompleksitas, dan hambatan. Makin sedikit rintangan, makin tinggi skornya. 1 = sangat sulit · 5 = sangat mudah dilaksanakan.",
  },
  {
    key: "score_cost", label: "Murah", hint: "5 = biaya murah",
    def: "Efisiensi biaya untuk menjalankan solusi. Makin rendah biaya yang dibutuhkan, makin tinggi skornya. 1 = sangat mahal · 5 = sangat murah / minim biaya.",
  },
  {
    key: "score_time", label: "Cepat", hint: "5 = waktu singkat",
    def: "Kecepatan realisasi — waktu sampai solusi berjalan dan hasilnya terasa. Makin cepat, makin tinggi skornya. 1 = sangat lama · 5 = sangat cepat / hasil instan.",
  },
];

function ScoreCell({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-0.5 justify-center">
      {[1, 2, 3, 4, 5].map((v) => {
        const active = value === v;
        return (
          <button
            key={v}
            onClick={() => onChange(active ? 0 : v)}
            className={`w-5 h-5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
              active ? "bg-blue-500 text-white border-blue-500" : "bg-[var(--bg-card2)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--border-md)]"
            }`}
          >
            {v}
          </button>
        );
      })}
    </div>
  );
}

/** Textarea yang tinggi-nya menyesuaikan isi — agar isian 5W1H tampil utuh. */
function AutoTextarea({ value, onChange, placeholder, className }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={1}
      className={className}
    />
  );
}

const W1H_FIELDS: { key: keyof Solution; label: string; placeholder: string }[] = [
  { key: "what", label: "What — solusi", placeholder: "apa solusinya?" },
  { key: "success_indicator", label: "Success Indicator", placeholder: "dikatakan sukses apabila…" },
  { key: "why", label: "Why", placeholder: "kenapa perlu solusi itu?" },
  { key: "who", label: "Who", placeholder: "siapa pelaksananya?" },
  { key: "when_plan", label: "When", placeholder: "kapan dilaksanakan?" },
  { key: "where_loc", label: "Where", placeholder: "dimana dilaksanakan?" },
  { key: "how", label: "How", placeholder: "bagaimana melaksanakannya?" },
  { key: "how_much", label: "How much", placeholder: "berapa biayanya?" },
];

export default function SolutionSelectionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [eng, setEng] = useState<Engagement | null>(null);
  const [sols, setSols] = useState<Solution[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [draftingAll, setDraftingAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const e = await getEngagement(id);
        if (cancelled) return;
        if (!e) { setNotFound(true); setLoading(false); return; }
        setEng(e);
        const seeded = await seedSolutionsFromAssessment(id);
        if (!cancelled) setSols(seeded);
      } catch (e2) {
        setErr(String((e2 as Error)?.message ?? e2));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  function patchLocal(sid: string, patch: Partial<Solution>) {
    setSols((prev) => prev.map((s) => (s.id === sid ? { ...s, ...patch } : s)));
  }

  /** Minta AI men-draft 5W1H satu solusi. Mengembalikan true bila berhasil. */
  const draftOne = useCallback(async (s: Solution): Promise<boolean> => {
    if (!eng) return false;
    const res = await fetch("/api/solutions/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        engagement: {
          title: eng.title, client_unit: eng.client_unit, business_goal: eng.business_goal,
          performance_gap: eng.performance_gap, current_performance: eng.current_performance,
          target_performance: eng.target_performance, job_functions: eng.job_functions,
        },
        solution: { name: s.name, detail: s.detail, factor_key: s.factor_key },
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error ?? "Gagal mendraft.");
    const d = j.draft as Partial<Solution> | undefined;
    if (!d) throw new Error("Draft kosong.");
    patchLocal(s.id, {
      what: d.what, success_indicator: d.success_indicator, why: d.why, who: d.who,
      when_plan: d.when_plan, where_loc: d.where_loc, how: d.how, how_much: d.how_much,
    });
    return true;
  }, [eng]);

  async function draftSolution(s: Solution) {
    setDraftingId(s.id); setErr(null);
    try { await draftOne(s); }
    catch (e) { setErr(String((e as Error)?.message ?? e)); }
    finally { setDraftingId(null); }
  }

  async function draftAll() {
    setDraftingAll(true); setErr(null);
    try {
      // Berurutan agar ramah rate-limit & error satu solusi tidak membatalkan lainnya.
      for (const s of selected) {
        setDraftingId(s.id);
        try { await draftOne(s); } catch (e) { setErr(String((e as Error)?.message ?? e)); }
      }
    } finally { setDraftingId(null); setDraftingAll(false); }
  }

  async function addCustom() {
    if (!newName.trim() || !eng) return;
    try {
      const created = await createSolution({ engagement_id: eng.id, name: newName.trim(), source: "manual", sort: sols.length });
      setSols((prev) => [...prev, created]);
      setNewName("");
    } catch (e) { setErr(String((e as Error)?.message ?? e)); }
  }

  async function remove(sid: string) {
    await deleteSolution(sid);
    setSols((prev) => prev.filter((s) => s.id !== sid));
  }

  // Urutan baris STABIL (ikut sort → created_at), tidak berubah saat skor diedit.
  const ranked = useMemo(
    () => [...sols].sort((a, b) => (a.sort - b.sort) || a.created_at.localeCompare(b.created_at)),
    [sols]
  );
  // Total tertinggi tetap dihitung untuk menyorot solusi terbaik (tanpa mengubah urutan).
  const topTotal = useMemo(() => sols.reduce((m, s) => Math.max(m, solutionTotal(s)), 0), [sols]);
  const selected = sols.filter((s) => s.is_selected);

  const save = useCallback(async () => {
    if (!eng) return;
    setSaving(true); setErr(null); setMsg(null);
    try {
      await Promise.all(
        sols.map((s) =>
          updateSolution(s.id, {
            factor_key: s.factor_key, name: s.name, detail: s.detail,
            score_impact: s.score_impact, score_ease: s.score_ease, score_cost: s.score_cost, score_time: s.score_time,
            is_selected: s.is_selected,
            what: s.what, success_indicator: s.success_indicator, why: s.why, who: s.who,
            when_plan: s.when_plan, where_loc: s.where_loc, how: s.how, how_much: s.how_much,
            cost_idr: s.cost_idr, benefit_idr: s.benefit_idr,
          })
        )
      );
      if (selected.length > 0 && eng.status !== "done") {
        await updateEngagement(eng.id, { status: "solution" });
        setEng({ ...eng, status: "solution" });
      }
      setMsg("Tersimpan.");
      setTimeout(() => setMsg(null), 2500);
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setSaving(false);
    }
  }, [eng, sols, selected.length]);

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
        <button onClick={() => router.push("/solution-selection")} className="mt-3 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">← Kembali</button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1200px] mx-auto pb-24">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button onClick={() => router.push("/solution-selection")} className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors">
              <ArrowLeft className="w-4 h-4" /> Daftar
            </button>
            <span className="text-[var(--border-md)]">·</span>
            <button onClick={() => router.push(`/rca/${eng.id}`)} className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors">
              ← Root Cause Analysis
            </button>
          </div>
          <div className="flex items-center gap-2">
            {msg && <span className="text-[11px] text-emerald-400">{msg}</span>}
            <button onClick={save} disabled={saving} className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 disabled:opacity-60">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
            </button>
            {selected.length > 0 && (
              <button onClick={() => router.push(`/implementation/${eng.id}`)} title="Lanjut ke Implementation & Evaluation" aria-label="Lanjut ke Implementation & Evaluation" className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98]">
                Implementation <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Engagement header */}
        <Card className="p-5 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0">
              <Lightbulb className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <CodeBadge code={eng.code} />
                <h2 className="text-base font-bold text-[var(--foreground)]">{eng.title}</h2>
              </div>
              <p className="text-xs text-[var(--muted)] mt-0.5">{eng.client_unit || "—"} · Solution Selection</p>
              {eng.business_goal && <p className="text-xs text-[var(--foreground)] mt-2">{eng.business_goal}</p>}
            </div>
          </div>
        </Card>

        <PagePurpose
          className="mb-4"
          maksud="Mengubah solusi kandidat hasil Root Cause Analysis menjadi keputusan — memilih intervensi paling optimal untuk gap performa."
          tujuan="Menilai tiap solusi (Impact, Kemudahan, Biaya, Waktu), memetakannya pada kuadran, lalu mengkustomisasi solusi terpilih dengan kerangka 5W1H."
        />

        {err && <div className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">{err}</div>}

        {sols.length === 0 ? (
          <Card className="p-8 text-center">
            <Lightbulb className="w-9 h-9 text-[var(--muted)] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada solusi kandidat</p>
            <p className="text-xs text-[var(--muted)] mt-1">Pilih solusi di Root Cause Analysis (panel AI) atau tambahkan manual di bawah.</p>
          </Card>
        ) : (
          <>
            {/* Selection matrix */}
            <Card className="p-4 mb-4 overflow-x-auto">
              <div className="flex items-center gap-1.5 mb-3">
                <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Selection Matrix — skor 1 (rendah) – 5 (tinggi)</p>
                <HelpTip
                  content={
                    <span>
                      Tiap solusi dinilai pada 4 kriteria: <span className="font-semibold text-[var(--foreground)]">Impact</span>, <span className="font-semibold text-[var(--foreground)]">Mudah</span> dilaksanakan, <span className="font-semibold text-[var(--foreground)]">Murah</span>, <span className="font-semibold text-[var(--foreground)]">Cepat</span> — skala 1–5. Total = jumlah keempat (maks 20). Solusi total tertinggi diutamakan (disorot hijau); urutan baris tetap dan nomornya sama dengan titik di Solutions Quadrant. (PDF hal. 83)
                    </span>
                  }
                />
              </div>
              <table className="w-full text-[11px] min-w-[680px]">
                <thead>
                  <tr className="text-[var(--muted)] border-b border-[var(--border)]">
                    <th className="text-left py-2 pr-3 font-semibold">Solusi</th>
                    {SCORE_COLS.map((c) => (
                      <th key={c.key} className="px-2 font-semibold text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          {c.label}
                          <HelpTip content={c.def} />
                        </span>
                      </th>
                    ))}
                    <th className="px-2 font-semibold text-center">Total</th>
                    <th className="px-2 font-semibold text-center">Pilih</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((s, idx) => {
                    const f = factorByKey(s.factor_key ?? "");
                    const h = hue(f?.hue ?? "blue");
                    const total = solutionTotal(s);
                    const isTop = total > 0 && total === topTotal;
                    return (
                      <tr key={s.id} className="border-b border-[var(--border)]/50">
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-500/80 text-white text-[9px] font-bold flex items-center justify-center shrink-0">{idx + 1}</span>
                            {f && <span className={`w-1.5 h-1.5 rounded-full ${h.dot} shrink-0`} title={f.name} />}
                            <span className="font-semibold text-[var(--foreground)]">{s.name}</span>
                            {s.source === "manual" && <span className="text-[8px] font-bold uppercase tracking-wider px-1 py-0.5 rounded bg-blue-500/15 text-blue-300 shrink-0" title="Ditambahkan konsultan">manual</span>}
                          </div>
                        </td>
                        {SCORE_COLS.map((c) => (
                          <td key={c.key} className="px-2 py-2">
                            <ScoreCell value={s[c.key] as number} onChange={(v) => patchLocal(s.id, { [c.key]: v } as Partial<Solution>)} />
                          </td>
                        ))}
                        <td className="px-2 text-center">
                          <span className={`font-bold ${isTop ? "text-emerald-400" : "text-[var(--foreground)]"}`}>{total || "—"}</span>
                        </td>
                        <td className="px-2 text-center">
                          <button
                            onClick={() => patchLocal(s.id, { is_selected: !s.is_selected })}
                            className={`w-5 h-5 rounded border flex items-center justify-center mx-auto cursor-pointer transition-colors ${s.is_selected ? "bg-emerald-500 border-emerald-500" : "border-[var(--border-md)] hover:border-emerald-500/50"}`}
                          >
                            {s.is_selected && <Check className="w-3 h-3 text-white" />}
                          </button>
                        </td>
                        <td className="text-center">
                          <button onClick={() => remove(s.id)} title="Hapus" aria-label="Hapus solusi" className="p-1 rounded text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* add custom */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border)]">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCustom()}
                  placeholder="Tambah solusi manual…"
                  className="flex-1 bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                />
                <button onClick={addCustom} disabled={!newName.trim()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100">
                  <Plus className="w-3.5 h-3.5" /> Tambah
                </button>
              </div>
              <p className="text-[10px] text-[var(--muted)] mt-2">Solusi diutamakan yang skor totalnya paling tinggi (maks 20) — total tertinggi disorot hijau. Urutan baris tetap (tidak berubah saat skor diedit).</p>
            </Card>

            {/* Quadrant + criteria */}
            <div className="grid lg:grid-cols-3 gap-4 mb-4">
              <Card className="p-4 lg:col-span-2">
                <div className="flex items-center gap-1.5 mb-3">
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Solutions Quadrant — Impact vs Biaya</p>
                  <HelpTip
                    content={
                      <span>
                        Sumbu <span className="font-semibold text-[var(--foreground)]">Y = Impact</span> (atas = tinggi), sumbu <span className="font-semibold text-[var(--foreground)]">X = Biaya</span> (kiri = murah). Kiri-atas = <span className="text-emerald-400">Quick Win</span> (prioritas). Hanya solusi yang Impact &amp; Biaya-nya sudah dinilai yang terplot. (PDF hal. 81)
                      </span>
                    }
                  />
                </div>
                <SolutionQuadrant solutions={ranked} />
              </Card>
              <Card className="p-4">
                <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Kriteria Seleksi (referensi)</p>
                <ul className="space-y-1.5">
                  {SOLUTION_SELECTION_CRITERIA.map((c) => (
                    <li key={c} className="text-[11px] text-[var(--foreground)] flex gap-1.5">
                      <span className="mt-1 w-1 h-1 rounded-full bg-amber-400 shrink-0" />
                      {c}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* 5W1H for selected */}
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-emerald-400" />
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Kustomisasi 5W1H — Solusi Terpilih ({selected.length})</p>
              <HelpTip
                content={
                  <span>
                    Untuk tiap solusi terpilih, jabarkan rencana konkret (PDF hal. 84): <span className="font-semibold text-[var(--foreground)]">What</span> + Success Indicator, <span className="font-semibold text-[var(--foreground)]">Why, Who, When, Where, How, How much</span> — agar solusi siap dieksekusi &amp; bisa diukur keberhasilannya.
                  </span>
                }
              />
              {selected.length > 0 && (
                <button
                  onClick={draftAll}
                  disabled={draftingAll || draftingId !== null}
                  title="Draft 5W1H semua solusi terpilih dengan AI"
                  className="ml-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-blue-500 hover:opacity-90 disabled:opacity-60 text-white text-[11px] font-semibold cursor-pointer transition-opacity duration-200"
                >
                  {draftingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />} Draft semua (AI)
                </button>
              )}
            </div>
            {selected.length === 0 ? (
              <Card className="p-6 text-center">
                <p className="text-xs text-[var(--muted)]">Centang kolom “Pilih” pada solusi optimal untuk mengisi rencana 5W1H.</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {selected.map((s) => {
                  const f = factorByKey(s.factor_key ?? "");
                  const h = hue(f?.hue ?? "blue");
                  return (
                    <Card key={s.id} className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`w-2 h-2 rounded-full ${h.dot}`} />
                        <h3 className="text-sm font-bold text-[var(--foreground)]">{s.name}</h3>
                        {f && <Pill className={`${h.bg} ${h.border} ${h.text}`}>{f.name}</Pill>}
                        <button
                          onClick={() => draftSolution(s)}
                          disabled={draftingId === s.id || draftingAll}
                          title="Draft 5W1H solusi ini dengan AI"
                          className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 disabled:opacity-60 text-[10px] font-semibold cursor-pointer transition-colors"
                        >
                          {draftingId === s.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />} Draft AI
                        </button>
                        <span className="text-[11px] font-bold text-emerald-400">total {solutionTotal(s)}</span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-2.5">
                        {W1H_FIELDS.map((fld) => (
                          <label key={String(fld.key)}>
                            <span className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">{fld.label}</span>
                            <AutoTextarea
                              value={(s[fld.key] as string) ?? ""}
                              onChange={(v) => patchLocal(s.id, { [fld.key]: v } as Partial<Solution>)}
                              placeholder={fld.placeholder}
                              className="w-full resize-none overflow-hidden bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] leading-relaxed text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                            />
                          </label>
                        ))}
                      </div>

                      {/* Estimasi biaya & manfaat (Rp) — untuk ROI di HPI Cost-Impact Analysis */}
                      <div className="grid md:grid-cols-2 gap-2.5 mt-2.5 pt-2.5 border-t border-[var(--border)]">
                        <label>
                          <span className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">Estimasi Biaya (Rp)</span>
                          <input
                            type="number" min={0} inputMode="numeric"
                            value={s.cost_idr ?? ""}
                            onChange={(e) => patchLocal(s.id, { cost_idr: e.target.value === "" ? null : Number(e.target.value) })}
                            placeholder="mis. 500000000"
                            className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                          />
                        </label>
                        <label>
                          <span className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">Estimasi Manfaat / tahun (Rp)</span>
                          <input
                            type="number" min={0} inputMode="numeric"
                            value={s.benefit_idr ?? ""}
                            onChange={(e) => patchLocal(s.id, { benefit_idr: e.target.value === "" ? null : Number(e.target.value) })}
                            placeholder="mis. 1500000000"
                            className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50"
                          />
                        </label>
                      </div>
                      {s.cost_idr && s.benefit_idr ? (
                        <p className="text-[10px] text-emerald-400/90 mt-1.5">
                          Proyeksi ROI ≈ {(s.benefit_idr / s.cost_idr).toFixed(1)}× · payback ≈ {Math.round((s.cost_idr * 12) / s.benefit_idr)} bln · tampil di HPI Cost-Impact Analysis
                        </p>
                      ) : (
                        <p className="text-[10px] text-[var(--muted)] mt-1.5">Isi biaya &amp; manfaat agar solusi ini muncul ber-ROI di HPI Cost-Impact Analysis.</p>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
