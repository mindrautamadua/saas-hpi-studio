"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { Loader2, Lock, CheckCircle2, Clock, AlertTriangle, Send, ArrowLeft } from "lucide-react";
import { BEM_FACTORS } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import { Skeleton } from "@/components/ui";

function Icon({ name, className }: { name: string; className?: string }) {
  const C = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] ?? Icons.Square;
  return <C className={className} />;
}

interface PKpi { kode_kpi: string; kpi: string; satuan: string | null; sasaran: number | null; realisasi: number | null; achievement: number | null }
interface FactorResp { probes: number[]; score: number; note: string; causes: string[] }
/** Isian per-KPI: cara kerja (utama, best practice HPI) + kendala (kontekstual saat ada gap). */
interface KpiEntry { cara_kerja: string; kendala: string }

const emptyResp = (): FactorResp => ({ probes: [0, 0, 0, 0, 0, 0], score: 0, note: "", causes: [] }); // 6 probe/faktor (hal. 59)
const emptyKpi = (): KpiEntry => ({ cara_kerja: "", kendala: "" });
// Kompat data lama: kpi_comments dulu = string (kendala) → normalkan ke {cara_kerja, kendala}.
function normalizeKpiComments(raw: Record<string, unknown> | null | undefined): Record<string, KpiEntry> {
  const out: Record<string, KpiEntry> = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (v && typeof v === "object") {
      const o = v as { cara_kerja?: unknown; kendala?: unknown };
      out[k] = { cara_kerja: String(o.cara_kerja ?? ""), kendala: String(o.kendala ?? "") };
    } else {
      out[k] = { cara_kerja: "", kendala: String(v ?? "") };
    }
  }
  return out;
}
const avg = (p: number[]) => { const r = p.filter((x) => x > 0); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0; };
const achColor = (a: number) => (a >= 100 ? "text-emerald-600" : a >= 80 ? "text-amber-600" : "text-red-600");

function probeCls(v: number, active: boolean) {
  if (!active) return "bg-[var(--bg-card2)] text-[var(--muted)] border-[var(--border)]";
  if (v <= 2) return "bg-red-500 text-white border-red-500";
  if (v === 3) return "bg-amber-500 text-white border-amber-500";
  return "bg-emerald-500 text-white border-emerald-500";
}

export default function IsianPage() {
  const { token } = useParams<{ token: string }>();
  const [stage, setStage] = useState<"loading" | "gate" | "form" | "done" | "invalid" | "expired">("loading");
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  const [participant, setParticipant] = useState<{ nama: string; jabatan: string | null; divisi: string | null; kpis: PKpi[] } | null>(null);
  const [engInfo, setEngInfo] = useState<{ business_goal: string | null; client_unit: string | null } | null>(null);
  const [responses, setResponses] = useState<Record<string, FactorResp>>(() => Object.fromEntries(BEM_FACTORS.map((f) => [f.key, emptyResp()])));
  const [kpiComments, setKpiComments] = useState<Record<string, KpiEntry>>({});
  const [contextNotes, setContextNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/isian/${token}`).then((r) => r.json()).then((j) => {
      if (!j.ok) { setStage("invalid"); return; }
      setTitle(j.title); setDeadline(j.deadline);
      if (j.expired) { setStage("expired"); return; }
      setStage("gate");
    }).catch(() => setStage("invalid"));
  }, [token]);

  const deadlineStr = useMemo(() => deadline ? new Date(deadline).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null, [deadline]);

  async function verify() {
    if (!code.trim()) { setErr("Masukkan secret code."); return; }
    setVerifying(true); setErr(null);
    try {
      const r = await fetch(`/api/isian/${token}/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const j = await r.json();
      if (!r.ok) { if (j.expired) setStage("expired"); else setErr(j.error ?? "Gagal."); return; }
      setParticipant(j.participant);
      setEngInfo(j.engagement);
      if (j.submission) {
        setResponses({ ...Object.fromEntries(BEM_FACTORS.map((f) => [f.key, emptyResp()])), ...(j.submission.responses ?? {}) });
        setKpiComments(normalizeKpiComments(j.submission.kpi_comments));
        setContextNotes(j.submission.context_notes ?? "");
      }
      setStage("form");
    } finally { setVerifying(false); }
  }

  function setProbe(fk: string, idx: number, val: number) {
    setResponses((prev) => {
      const r = prev[fk] ?? emptyResp();
      const probes = [...r.probes];
      probes[idx] = probes[idx] === val ? 0 : val;
      return { ...prev, [fk]: { ...r, probes, score: avg(probes) } };
    });
  }
  function toggleCause(fk: string, c: string) {
    setResponses((prev) => {
      const r = prev[fk] ?? emptyResp();
      const has = r.causes.includes(c);
      return { ...prev, [fk]: { ...r, causes: has ? r.causes.filter((x) => x !== c) : [...r.causes, c] } };
    });
  }

  const submit = useCallback(async () => {
    setSubmitting(true); setErr(null);
    try {
      const r = await fetch(`/api/isian/${token}/submit`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, responses, kpi_comments: kpiComments, context_notes: contextNotes }),
      });
      const j = await r.json();
      if (!r.ok) { if (r.status === 403) setStage("expired"); else setErr(j.error ?? "Gagal menyimpan."); return; }
      setStage("done");
    } finally { setSubmitting(false); }
  }, [token, code, responses, kpiComments, contextNotes]);

  // ── chrome
  const Brand = (
    <div className="flex items-center gap-2.5 mb-6">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">HPI</div>
      <div>
        <p className="text-sm font-bold text-[var(--foreground)] leading-tight">Penilaian Performa Karyawan</p>
        <p className="text-[11px] text-[var(--muted)]">Behavior Engineering Model · Business Performance Consultant</p>
      </div>
    </div>
  );

  if (stage === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--background)]" role="status" aria-label="Memuat…" aria-busy="true">
        <div className="max-w-md w-full">
          {Brand}
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-8 space-y-4">
            <Skeleton className="w-10 h-10 rounded-xl mx-auto" />
            <Skeleton className="h-4 w-2/3 mx-auto" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-4/5 mx-auto" />
            <Skeleton className="h-10 w-full rounded-lg mt-2" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (stage === "invalid" || stage === "expired") {
    const exp = stage === "expired";
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--background)]">
        <div className="max-w-md w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-8 text-center">
          {exp ? <Clock className="w-10 h-10 text-amber-400 mx-auto mb-3" /> : <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />}
          <p className="text-sm font-bold text-[var(--foreground)]">{exp ? "Batas waktu telah lewat" : "Link tidak valid"}</p>
          <p className="text-xs text-[var(--muted)] mt-1.5">{exp ? `Pengisian ditutup${deadlineStr ? ` pada ${deadlineStr}` : ""}. Hubungi konsultan bila masih perlu mengisi.` : "Tautan isian tidak ditemukan atau sudah tidak berlaku."}</p>
        </div>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--background)]">
        <div className="max-w-md w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <p className="text-sm font-bold text-[var(--foreground)]">Terima kasih, isian terkirim!</p>
          <p className="text-xs text-[var(--muted)] mt-1.5">Jawaban Anda telah tersimpan{deadlineStr ? ` dan masih bisa diperbarui sebelum ${deadlineStr}` : ""}. Anda boleh menutup halaman ini.</p>
          <button onClick={() => setStage("form")} className="mt-4 inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors duration-200 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /> Ubah jawaban</button>
        </div>
      </div>
    );
  }

  if (stage === "gate") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--background)]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-md w-full">
          {Brand}
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-1">
              <Lock className="w-4 h-4 text-blue-400" />
              <p className="text-sm font-bold text-[var(--foreground)]">{title}</p>
            </div>
            <p className="text-xs text-[var(--muted)] mb-4">Masukkan <span className="font-semibold text-[var(--foreground)]">secret code</span> yang diberikan konsultan untuk mulai mengisi.{deadlineStr ? ` Batas waktu: ${deadlineStr}.` : ""}</p>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && verify()}
              placeholder="mis. K7M2QP"
              autoFocus
              className="w-full text-center tracking-[0.3em] font-mono text-lg bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-xl px-4 py-3 text-[var(--foreground)] placeholder:text-[var(--muted)] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm focus:outline-none focus:border-blue-500/60 uppercase"
            />
            {err && <p className="text-xs text-red-400 mt-2">{err}</p>}
            <button onClick={verify} disabled={verifying} className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100 cursor-pointer">
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />} Buka Isian
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── form
  const p = participant!;
  return (
    <div className="min-h-screen bg-[var(--background)] py-6 px-4">
      <div className="max-w-2xl mx-auto pb-24">
        {Brand}

        {/* identity + engagement */}
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 mb-4">
          <p className="text-sm font-bold text-[var(--foreground)]">{p.nama}</p>
          <p className="text-[11px] text-[var(--muted)]">{p.jabatan || "—"}{p.divisi ? ` · ${p.divisi}` : ""}</p>
          <div className="mt-2 pt-2 border-t border-[var(--border)]">
            <p className="text-[11px] text-[var(--foreground)] font-medium">{title}</p>
            {engInfo?.business_goal && <p className="text-[11px] text-[var(--muted)] mt-0.5">{engInfo.business_goal}</p>}
            {deadlineStr && <p className="text-[10px] text-amber-400 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> Batas waktu: {deadlineStr}</p>}
          </div>
        </div>

        {/* KPI + comments */}
        {p.kpis?.length > 0 && (
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 mb-4">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">KPI Anda — cara kerja & kendala per KPI</p>
            <p className="text-[11px] text-[var(--muted)] mb-3">Untuk tiap KPI, tuliskan <span className="text-[var(--foreground)] font-medium">cara kerja Anda</span> — langkah/aktivitas yang mendorong capaian. Bila ada gap, jelaskan kendalanya.</p>
            <div className="space-y-3">
              {p.kpis.map((k) => {
                const a = Number(k.achievement) || 0;
                const entry = kpiComments[k.kode_kpi] ?? emptyKpi();
                const setEntry = (patch: Partial<KpiEntry>) =>
                  setKpiComments((m) => ({ ...m, [k.kode_kpi]: { ...(m[k.kode_kpi] ?? emptyKpi()), ...patch } }));
                const gap = a > 0 && a < 100;
                return (
                  <div key={k.kode_kpi} className="border-b border-[var(--border)]/60 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-medium text-[var(--foreground)]">{k.kpi} {k.satuan ? <span className="text-[var(--muted)]">({k.satuan})</span> : null}</p>
                      <span className={`text-[12px] font-bold shrink-0 ${achColor(a)}`}>{k.achievement != null ? `${k.achievement}%` : "—"}</span>
                    </div>
                    <p className="text-[10px] text-[var(--muted)] mt-0.5">Sasaran {k.sasaran ?? "—"} · Realisasi {k.realisasi ?? "—"}</p>
                    <label className="block text-[10px] text-[var(--muted)] mt-2 mb-0.5">Cara kerja</label>
                    <textarea
                      value={entry.cara_kerja}
                      onChange={(e) => setEntry({ cara_kerja: e.target.value })}
                      rows={2}
                      placeholder="Langkah/aktivitas yang Anda lakukan untuk KPI ini…"
                      className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[12px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50 resize-y"
                    />
                    <label className="block text-[10px] text-[var(--muted)] mt-2 mb-0.5">Kendala {gap ? <span className="text-amber-500">(ada gap — mohon diisi)</span> : "(opsional)"}</label>
                    <textarea
                      value={entry.kendala}
                      onChange={(e) => setEntry({ kendala: e.target.value })}
                      rows={2}
                      placeholder={gap ? "Apa kendala yang menyebabkan KPI ini belum tercapai?" : "Kendala/catatan bila ada…"}
                      className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[12px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50 resize-y"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 6 factors */}
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-semibold text-[var(--foreground)]">Penilaian 6 Faktor (kondisi kerja Anda)</p>
          <span className="text-[10px] text-[var(--muted)]">1 = sangat tidak setuju · 5 = sangat setuju</span>
        </div>
        <div className="space-y-3">
          {BEM_FACTORS.map((f) => {
            const h = hue(f.hue);
            const r = responses[f.key] ?? emptyResp();
            return (
              <div key={f.key} className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className={`w-8 h-8 rounded-lg ${h.bg} ${h.border} border flex items-center justify-center shrink-0`}>
                    <Icon name={f.icon} className={`w-4 h-4 ${h.text}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[var(--foreground)]">{f.nameId}</p>
                    <p className="text-[11px] text-[var(--muted)] italic">“{f.selfQuestion}”</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {f.selfProbes.map((pr, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex-1 text-[12px] text-[var(--foreground)]">{pr}</span>
                      <div className="flex gap-1 shrink-0">
                        {[1, 2, 3, 4, 5].map((v) => {
                          const active = r.probes[idx] === v;
                          return (
                            <button key={v} onClick={() => setProbe(f.key, idx, v)} className={`w-8 h-8 rounded-md border text-[12px] font-semibold transition-colors duration-200 cursor-pointer ${probeCls(v, active)}`}>{v}</button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <details className="mt-3">
                  <summary className="text-[11px] font-semibold text-[var(--muted)] cursor-pointer hover:text-[var(--foreground)]">Kendala spesifik (centang yang sesuai)</summary>
                  <div className="grid sm:grid-cols-2 gap-x-3 gap-y-1 mt-2">
                    {f.causes.map((c) => {
                      const on = r.causes.includes(c);
                      return (
                        <label key={c} className="flex items-start gap-2 cursor-pointer">
                          <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${on ? `${h.dot} border-transparent` : "border-[var(--border-md)]"}`}>{on && <Icons.Check className="w-3 h-3 text-white" />}</span>
                          <input type="checkbox" checked={on} onChange={() => toggleCause(f.key, c)} className="hidden" />
                          <span className={`text-[11px] ${on ? "text-[var(--foreground)]" : "text-[var(--muted)]"}`}>{c}</span>
                        </label>
                      );
                    })}
                  </div>
                </details>
              </div>
            );
          })}
        </div>

        {/* narasi */}
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 mt-4">
          <p className="text-[11px] font-semibold text-[var(--foreground)] mb-2">Catatan tambahan (opsional)</p>
          <textarea value={contextNotes} onChange={(e) => setContextNotes(e.target.value)} rows={3} placeholder="Hal lain yang memengaruhi kinerja Anda…"
            className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-[12px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-blue-500/50 resize-y" />
        </div>

        {err && <p className="text-xs text-red-400 mt-3">{err}</p>}

        {/* sticky submit */}
        <div className="fixed bottom-0 left-0 right-0 bg-[var(--background)]/95 backdrop-blur border-t border-[var(--border)] p-3">
          <div className="max-w-2xl mx-auto">
            <button onClick={submit} disabled={submitting} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100 cursor-pointer">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Kirim Isian
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
