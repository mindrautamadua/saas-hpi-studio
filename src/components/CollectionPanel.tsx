"use client";
/* eslint-disable react-hooks/set-state-in-effect -- efek mount & sinkronisasi prop (fetch partisipan, seed input deadline) memang men-set state */

import { useCallback, useEffect, useState } from "react";
import { Users, Loader2, RefreshCw, Copy, Check, Link2, Clock, UserPlus, Download, AlertCircle } from "lucide-react";
import { BEM_FACTORS } from "@/data/bemKnowledge";
import { fetchParticipants, generateParticipants, type ParticipantView, type FactorResponse } from "@/lib/data";
import { Card, Pill, SkeletonList } from "@/components/ui";

function aggregate(parts: ParticipantView[]): { responses: Record<string, FactorResponse>; contextNotes: string; practiceNotes: string; n: number } {
  const submitted = parts.filter((p) => p.status === "submitted" && p.submission);
  const responses: Record<string, FactorResponse> = {};
  for (const f of BEM_FACTORS) {
    const subs = submitted.map((p) => p.submission!.responses?.[f.key]).filter(Boolean) as FactorResponse[];
    const probes = f.probes.map((_, i) => {
      const vals = subs.map((s) => s.probes?.[i] ?? 0).filter((v) => v > 0);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    });
    const rated = probes.filter((x) => x > 0);
    const score = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0;
    const causeSet = new Set<string>();
    subs.forEach((s) => (s.causes ?? []).forEach((c) => causeSet.add(c)));
    responses[f.key] = { probes, score, note: "", causes: [...causeSet] };
  }

  // Dua bucket terpisah: gejala/kendala (masalah) vs praktik kerja positif (KPI tercapai).
  const symptomBlocks: string[] = [];
  const practiceBlocks: string[] = [];
  submitted.forEach((p) => {
    const header = `[${p.nama ?? "—"}${p.jabatan ? ` — ${p.jabatan}` : ""}]`;
    const symptomLines: string[] = [];
    const practiceLines: string[] = [];
    if (p.submission!.context_notes?.trim()) symptomLines.push(p.submission!.context_notes!.trim());

    const kc = p.submission!.kpi_comments ?? {};
    Object.entries(kc).forEach(([code, v]) => {
      const e = v && typeof v === "object" ? v : { cara_kerja: "", kendala: String(v ?? "") };
      const kpi = p.kpis.find((k) => k.kode_kpi === code);
      const ach = kpi?.achievement ?? null;
      const achTag = ach != null ? ` [capaian ${ach}%]` : "";
      const label = `${kpi?.kpi ?? code}${achTag}`;
      const cara = e.cara_kerja?.trim();
      const kendala = e.kendala?.trim();
      // KPI tercapai (≥100%) + ada cara kerja → praktik positif. Sisanya → gejala.
      if (cara && ach != null && ach >= 100) {
        practiceLines.push(`  • ${label}: ${cara}`);
      } else if (cara) {
        symptomLines.push(`  • ${label}: cara kerja: ${cara}`);
      }
      if (kendala) symptomLines.push(`  • ${label}: kendala: ${kendala}`);
    });

    if (symptomLines.length) symptomBlocks.push(`${header}\n${symptomLines.join("\n")}`);
    if (practiceLines.length) practiceBlocks.push(`${header}\n${practiceLines.join("\n")}`);
  });

  return {
    responses,
    contextNotes: symptomBlocks.join("\n\n").trim(),
    practiceNotes: practiceBlocks.join("\n\n").trim(),
    n: submitted.length,
  };
}

function CopyBtn({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => { try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} }}
      title={`Salin ${label}`}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors duration-200"
    >
      {done ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />} {label}
    </button>
  );
}

export function CollectionPanel({
  engagementId, hasSnapshot, deadline, onSaveDeadline, onAggregate,
}: {
  engagementId: string;
  hasSnapshot: boolean;
  deadline: string | null;
  onSaveDeadline: (iso: string | null) => Promise<void>;
  onAggregate: (responses: Record<string, FactorResponse>, contextNotes: string, practiceNotes: string, n: number) => void;
}) {
  const [parts, setParts] = useState<ParticipantView[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [gen, setGen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [now, setNow] = useState(0);
  const [dl, setDl] = useState("");
  const [savingDl, setSavingDl] = useState(false);
  const [dlMsg, setDlMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => { setOrigin(window.location.origin); setNow(Date.now()); }, []);
  useEffect(() => {
    // ISO → input datetime-local (local time). Seed state lokal dari prop.
    let v = "";
    if (deadline) {
      const d = new Date(deadline);
      const pad = (n: number) => String(n).padStart(2, "0");
      v = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    setDl(v);
  }, [deadline]);

  const load = useCallback(() => {
    setLoading(true);
    fetchParticipants(engagementId).then(setParts).catch((e) => setErr(String(e?.message ?? e))).finally(() => setLoading(false));
  }, [engagementId]);
  useEffect(() => { load(); }, [load]);

  async function generate() {
    setGen(true); setErr(null);
    try { await generateParticipants(engagementId); load(); }
    catch (e) { setErr(String((e as Error)?.message ?? e)); }
    finally { setGen(false); }
  }

  async function saveDeadline() {
    setSavingDl(true);
    setDlMsg(null);
    try {
      await onSaveDeadline(dl ? new Date(dl).toISOString() : null);
      setDlMsg({ kind: "ok", text: dl ? "Batas waktu tersimpan." : "Batas waktu dikosongkan." });
      setTimeout(() => setDlMsg(null), 2500);
    } catch (e) {
      // Jangan telan error diam-diam — inilah yang dulu membuat deadline "hilang".
      setDlMsg({ kind: "err", text: `Gagal menyimpan: ${(e as Error)?.message ?? e}` });
    } finally {
      setSavingDl(false);
    }
  }

  const submittedCount = parts?.filter((p) => p.status === "submitted").length ?? 0;
  const total = parts?.length ?? 0;
  const expired = deadline && now ? new Date(deadline).getTime() < now : false;

  if (!hasSnapshot) {
    return (
      <Card className="p-4 mb-4">
        <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          Engagement ini tidak terhubung ke job function/KPI, jadi pengumpulan terdistribusi tidak tersedia. Anda bisa mengisi 6 faktor secara manual di bawah.
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 mb-4">
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-400" />
          <p className="text-[11px] font-semibold text-[var(--foreground)]">Pengumpulan Data — Partisipan</p>
          {total > 0 && <Pill className="bg-blue-500/10 border-blue-500/20 text-blue-400">{submittedCount}/{total} mengisi</Pill>}
        </div>
        <button onClick={load} title="Muat ulang" aria-label="Muat ulang data" className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors duration-200"><RefreshCw aria-hidden className="w-3.5 h-3.5" /></button>
      </div>

      {err && <div className="mb-3 text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2">{err}</div>}

      {/* deadline */}
      <div className="flex items-end gap-2 mb-3 flex-wrap">
        <label className="flex-1 min-w-[200px]">
          <span className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1 flex items-center gap-1"><Clock className="w-3 h-3" /> Batas waktu pengisian</span>
          <input type="datetime-local" value={dl} onChange={(e) => setDl(e.target.value)}
            className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--foreground)] focus:outline-none focus:border-blue-500/50" />
        </label>
        <button onClick={saveDeadline} disabled={savingDl} className="px-3 py-2 rounded-lg bg-[var(--bg-card2)] hover:bg-[var(--bg-card)] border border-[var(--border-md)] text-[var(--foreground)] text-xs font-semibold cursor-pointer transition-colors duration-200 disabled:opacity-60">
          {savingDl ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan"}
        </button>
        {dlMsg && <span className={`text-[10px] flex items-center gap-1 pb-2 ${dlMsg.kind === "ok" ? "text-emerald-400" : "text-red-400"}`}>{dlMsg.text}</span>}
        {expired && <span className="text-[10px] text-amber-400 flex items-center gap-1 pb-2"><Clock className="w-3 h-3" /> sudah lewat — link nonaktif</span>}
      </div>

      {loading ? (
        <SkeletonList rows={3} />
      ) : total === 0 ? (
        <div className="text-center py-4">
          <p className="text-[11px] text-[var(--muted)] mb-3">Belum ada partisipan. Buat dari karyawan pemilik KPI terpilih.</p>
          <button onClick={generate} disabled={gen} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] disabled:active:scale-100">
            {gen ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Buat partisipan &amp; link
          </button>
        </div>
      ) : (
        <>
          <div className="mb-2 h-1.5 rounded-full bg-[var(--bg-card2)] overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${total ? (submittedCount / total) * 100 : 0}%` }} />
          </div>
          <div className="max-h-72 overflow-y-auto -mx-1 px-1">
            <div className="space-y-1.5">
              {parts!.map((p) => {
                const link = `${origin}/isian/${p.token}`;
                const sub = p.status === "submitted";
                return (
                  <div key={p.id} className="rounded-lg border border-[var(--border)] p-2.5 bg-[var(--bg-card2)]/40">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[var(--foreground)] truncate">{p.nama}</p>
                        <p className="text-[10px] text-[var(--muted)] truncate">{p.jabatan || "—"}{p.divisi ? ` · ${p.divisi}` : ""} · {p.kpis.length} KPI</p>
                      </div>
                      <Pill className={sub ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-slate-500/10 border-slate-500/20 text-slate-400"}>
                        {sub ? "terisi" : "menunggu"}
                      </Pill>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] text-[var(--muted)]"><Link2 className="w-3 h-3" /></span>
                      <CopyBtn value={link} label="link" />
                      <span className="text-[10px] text-[var(--muted)]">code:</span>
                      <code className="text-[11px] font-mono font-bold text-blue-400 tracking-wider">{p.secret_code}</code>
                      <CopyBtn value={p.secret_code} label="code" />
                      {sub && p.submitted_at && <span className="text-[10px] text-[var(--muted)] ml-auto">{new Date(p.submitted_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-[var(--border)] flex-wrap">
            <button onClick={generate} disabled={gen} className="inline-flex items-center gap-1.5 text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200 disabled:opacity-60">
              {gen ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />} Tambah partisipan baru (bila ada)
            </button>
            <button
              onClick={() => { const a = aggregate(parts!); onAggregate(a.responses, a.contextNotes, a.practiceNotes, a.n); }}
              disabled={submittedCount === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-violet-500 hover:bg-violet-600 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors duration-200"
            >
              <Download className="w-4 h-4" /> Tarik &amp; agregasi jawaban ({submittedCount})
            </button>
          </div>
        </>
      )}
    </Card>
  );
}
