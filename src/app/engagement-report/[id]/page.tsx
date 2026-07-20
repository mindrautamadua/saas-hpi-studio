"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer, Loader2 } from "lucide-react";
import {
  getEngagement, getLatestAssessment, listSolutions, solutionTotal,
  type Engagement, type RcaAssessment, type Solution,
} from "@/lib/data";
import { BEM_FACTORS, factorByKey } from "@/data/bemKnowledge";

const MONTHS = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const STATUS_LABEL: Record<string, string> = { draft: "Draft", diagnosing: "Diagnosa", solution: "Solusi", done: "Selesai" };
const IMPL_LABEL: Record<string, string> = { not_started: "Belum mulai", in_progress: "Berjalan", done: "Selesai", cancelled: "Dibatalkan" };

const fmtDate = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};
const rp = (n: number | null) => (n == null ? "—" : `Rp ${n.toLocaleString("id-ID")}`);

export default function EngagementReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [eng, setEng] = useState<Engagement | null>(null);
  const [asmt, setAsmt] = useState<RcaAssessment | null>(null);
  const [sols, setSols] = useState<Solution[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const e = await getEngagement(id);
        if (cancelled) return;
        if (!e) { setNotFound(true); setLoading(false); return; }
        setEng(e);
        const [a, s] = await Promise.all([getLatestAssessment(id).catch(() => null), listSolutions(id).catch(() => [])]);
        if (cancelled) return;
        setAsmt(a);
        setSols(s);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <div className="p-10 flex items-center justify-center text-sm text-[var(--muted)]"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Menyiapkan laporan…</div>;
  if (notFound || !eng) return <div className="p-10 text-center text-sm text-[var(--muted)]">Engagement tidak ditemukan.</div>;

  const snap = eng.kpi_snapshot;
  const selected = sols.filter((s) => s.is_selected);
  // Faktor BEM terurut skor terendah (paling jadi root cause) dulu.
  const factors = asmt
    ? BEM_FACTORS.map((f) => ({ f, r: asmt.responses?.[f.key] })).filter((x) => x.r).sort((a, b) => (a.r!.score) - (b.r!.score))
    : [];

  return (
    <div className="p-6 max-w-[900px] mx-auto">
      {/* Toolbar (di luar #print-area → tidak ikut tercetak) */}
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        <button onClick={() => window.print()} className="ml-auto flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors">
          <Printer className="w-4 h-4" /> Cetak / Simpan PDF
        </button>
      </div>

      {/* Dokumen laporan */}
      <div id="print-area" className="bg-white text-slate-800 rounded-xl border border-slate-200 shadow-sm px-10 py-9 leading-relaxed">
        {/* Kop */}
        <div className="flex items-start justify-between border-b-2 border-slate-800 pb-4 mb-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-slate-500 uppercase">HPI Studio · Performance Consultant</p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Laporan Engagement</h1>
            <p className="text-sm text-slate-600 mt-0.5">{eng.title}</p>
          </div>
          <div className="text-right text-[11px] text-slate-500">
            {eng.code && <p className="font-bold text-slate-700">{eng.code}</p>}
            <p>{eng.company_name ?? "—"}</p>
            <p className="mt-1">Status: <span className="font-semibold text-slate-700">{STATUS_LABEL[eng.status] ?? eng.status}</span></p>
          </div>
        </div>

        {/* 1. Profil */}
        <Section n="1" title="Profil Engagement">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-[13px]">
            <Row k="Unit / Klien" v={eng.client_unit || "—"} />
            <Row k="Fungsi Jabatan" v={eng.job_functions?.join(", ") || "—"} />
            <Row k="Sasaran Bisnis" v={eng.business_goal || "—"} span />
            <Row k="Target Kinerja" v={eng.target_performance || "—"} />
            <Row k="Kinerja Saat Ini" v={eng.current_performance || "—"} />
            <Row k="Gap Kinerja" v={eng.performance_gap || "—"} span />
            <Row k="PIC / Konsultan" v={eng.consultant || "—"} />
            <Row k="Dibuat" v={fmtDate(eng.created_at)} />
          </dl>
        </Section>

        {/* 2. Baseline KPI */}
        {snap && snap.kpis?.length > 0 && (
          <Section n="2" title="Baseline KPI (saat engagement dibuat)">
            <p className="text-[12px] text-slate-600 mb-2">
              Fungsi <b>{snap.jobFunction}</b>{snap.divisions?.length ? ` · divisi: ${snap.divisions.join(", ")}` : ""} ·
              rata-rata capaian <b>{snap.meta?.avgAchievement}%</b> · gap <b>{snap.meta?.gap} poin</b> · {snap.meta?.underTarget}/{snap.meta?.totalKpi} KPI di bawah target
              {snap.meta?.year ? ` (per ${MONTHS[snap.meta.month ?? 0] ?? ""} ${snap.meta.year})` : ""}.
            </p>
            <table className="w-full text-[12px] border-collapse">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-300">
                  <th className="py-1.5 pr-2 font-semibold">Kode</th><th className="py-1.5 px-2 font-semibold">KPI</th>
                  <th className="py-1.5 px-2 font-semibold text-right">Sasaran</th><th className="py-1.5 px-2 font-semibold text-right">Realisasi</th>
                  <th className="py-1.5 pl-2 font-semibold text-right">Capaian</th>
                </tr>
              </thead>
              <tbody>
                {snap.kpis.map((k) => (
                  <tr key={k.kode_kpi} className="border-b border-slate-100">
                    <td className="py-1.5 pr-2 font-mono text-[11px] uppercase text-slate-500">{k.kode_kpi}</td>
                    <td className="py-1.5 px-2">{k.kpi}</td>
                    <td className="py-1.5 px-2 text-right">{k.avg_sasaran ?? "—"}</td>
                    <td className="py-1.5 px-2 text-right">{k.avg_realisasi ?? "—"}</td>
                    <td className="py-1.5 pl-2 text-right font-semibold">{k.achievement != null ? `${k.achievement}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        )}

        {/* 3. Diagnosa BEM */}
        <Section n="3" title="Diagnosa Akar Masalah — Behavior Engineering Model">
          {asmt?.ai_result?.summary && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-3 text-[12px] text-slate-700"><b>Ringkasan:</b> {asmt.ai_result.summary}</div>
          )}
          {factors.length === 0 ? (
            <p className="text-[12px] text-slate-500 italic">Belum ada assessment BEM untuk engagement ini.</p>
          ) : (
            <div className="space-y-2.5">
              {factors.map(({ f, r }) => (
                <div key={f.key} className="print-break-avoid border border-slate-200 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-slate-900">{f.nameId ?? f.name}</span>
                    <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${r!.score <= 2.5 ? "bg-red-100 text-red-700" : r!.score <= 3.5 ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                      skor {r!.score?.toFixed(1)}/5
                    </span>
                    {r!.score <= 2.5 && <span className="text-[10px] font-semibold text-red-600">← indikasi root cause</span>}
                  </div>
                  {r!.causes?.length > 0 && (
                    <ul className="list-disc list-inside text-[12px] text-slate-700 mt-1.5">
                      {r!.causes.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  )}
                  {r!.note && <p className="text-[11px] text-slate-500 mt-1 italic">Catatan: {r!.note}</p>}
                </div>
              ))}
            </div>
          )}

          {(asmt?.ai_result?.goodPractices?.length ?? 0) > 0 && (
            <div className="mt-3 print-break-avoid">
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide mb-1.5">Praktik Baik untuk Distandarkan</p>
              <ul className="space-y-1.5">
                {asmt!.ai_result!.goodPractices!.map((gp, i) => {
                  const f = factorByKey(gp.factorKey);
                  return (
                    <li key={i} className="text-[12px] text-slate-700 border-l-2 border-emerald-300 pl-2.5">
                      <b className="text-slate-900">{gp.practice}</b>
                      {f && <span className="text-emerald-700"> · {f.name}</span>}
                      {gp.evidence && <span className="text-slate-500"> — {gp.evidence}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Section>

        {/* 4. Solusi & Rencana */}
        <Section n="4" title="Solusi Terpilih & Rencana Aksi (5W1H)">
          {selected.length === 0 ? (
            <p className="text-[12px] text-slate-500 italic">Belum ada solusi terpilih.</p>
          ) : (
            <div className="space-y-3">
              {selected.map((s) => {
                const f = factorByKey(s.factor_key ?? "");
                const roi = s.cost_idr && s.benefit_idr && s.cost_idr > 0 ? s.benefit_idr / s.cost_idr : null;
                return (
                  <div key={s.id} className="print-break-avoid border border-slate-200 rounded-lg p-3.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-bold text-slate-900">{s.name}</span>
                      {f && <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">{f.name}</span>}
                      <span className={`text-[9px] font-bold uppercase tracking-wider rounded px-1.5 py-0.5 ${s.source === "manual" ? "bg-blue-100 text-blue-700" : "bg-violet-100 text-violet-700"}`} title={s.source === "manual" ? "Ditambahkan konsultan" : "Rekomendasi AI"}>
                        {s.source === "manual" ? "Manual" : "AI"}
                      </span>
                      <span className="ml-auto text-[11px] text-slate-500">Skor prioritas: <b className="text-slate-800">{solutionTotal(s)}</b>/20 · {IMPL_LABEL[s.impl_status] ?? s.impl_status} ({s.progress ?? 0}%)</span>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-[12px] mt-2">
                      <Row k="What" v={s.what || "—"} />
                      <Row k="Success Indicator" v={s.success_indicator || "—"} />
                      <Row k="Who" v={s.who || "—"} />
                      <Row k="When" v={s.when_plan || "—"} />
                      <Row k="Where" v={s.where_loc || "—"} />
                      <Row k="How" v={s.how || "—"} />
                    </dl>
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-slate-600 mt-2 pt-2 border-t border-slate-100">
                      <span>Biaya: <b>{rp(s.cost_idr)}</b></span>
                      <span>Manfaat/th: <b>{rp(s.benefit_idr)}</b></span>
                      {roi != null && <span>ROI: <b className="text-emerald-700">{roi.toFixed(1)}×</b> · payback {Math.round((s.cost_idr! * 12) / s.benefit_idr!)} bln</span>}
                      {s.work_change && <span className="w-full">Perubahan cara kerja: {s.work_change}</span>}
                      {s.actual_result && <span className="w-full">Realisasi: {s.actual_result}</span>}
                      {s.eval_note && <span className="w-full">Evaluasi: {s.eval_note}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        <div className="mt-8 pt-4 border-t border-slate-200 text-[10px] text-slate-400 flex justify-between">
          <span>Laporan dihasilkan oleh HPI Studio — {eng.company_name ?? ""}</span>
          <span>Dicetak: {fmtDate(new Date().toISOString())}</span>
        </div>
      </div>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="text-[13px] font-bold text-slate-900 uppercase tracking-wide mb-2.5 flex items-center gap-2">
        <span className="w-5 h-5 rounded bg-slate-800 text-white text-[11px] flex items-center justify-center">{n}</span>{title}
      </h2>
      {children}
    </section>
  );
}

function Row({ k, v, span }: { k: string; v: string; span?: boolean }) {
  return (
    <div className={span ? "col-span-2" : ""}>
      <dt className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{k}</dt>
      <dd className="text-slate-800">{v}</dd>
    </div>
  );
}
