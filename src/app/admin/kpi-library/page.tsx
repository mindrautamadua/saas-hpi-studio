"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Library, Loader2, ShieldAlert, Search, CheckSquare, Square, Download, Sparkles } from "lucide-react";
import { Card, PagePurpose, SectionLabel, CodeBadge, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthContext";
import {
  listKpiLibrary, adoptKpiLibrary, listEmployees,
  type KpiLibraryRow, type BpcEmployee,
} from "@/lib/data";

const PERSPEKTIF_ORDER = ["Financial", "Customer", "Internal Process", "Learning & Growth"];
const now = new Date();

export default function KpiLibraryPage() {
  const { activeCompany, isSuperAdmin } = useAuth();
  const canManage = isSuperAdmin || activeCompany?.role === "owner" || activeCompany?.role === "admin";
  const companyId = activeCompany?.id ?? "";

  const [industries, setIndustries] = useState<string[]>([]);
  const [industry, setIndustry] = useState("banking");
  const [kpis, setKpis] = useState<KpiLibraryRow[] | null>(null);
  const [q, setQ] = useState("");
  const [persp, setPersp] = useState<string>("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  // target adopsi
  const [employees, setEmployees] = useState<BpcEmployee[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [tahun, setTahun] = useState(now.getFullYear());
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!companyId || !canManage) return;
    setError(null);
    listKpiLibrary(companyId, { industry, q: q.trim() || undefined, perspektif: persp || undefined })
      .then((r) => { setKpis(r.kpis); setIndustries(r.industries); })
      .catch((e) => { setError(e.message); setKpis([]); });
  }, [companyId, canManage, industry, q, persp]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!companyId || !canManage) return;
    listEmployees(companyId).then(setEmployees).catch(() => setEmployees([]));
  }, [companyId, canManage]);

  const grouped = useMemo(() => {
    const map = new Map<string, KpiLibraryRow[]>();
    for (const k of kpis ?? []) {
      const key = k.perspektif ?? "Lainnya";
      (map.get(key) ?? map.set(key, []).get(key)!).push(k);
    }
    const rank = (p: string) => { const i = PERSPEKTIF_ORDER.indexOf(p); return i === -1 ? 99 : i; };
    return [...map.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [kpis]);

  function toggle(kode: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(kode) ? n.delete(kode) : n.add(kode);
      return n;
    });
  }
  function toggleAll() {
    const all = (kpis ?? []).map((k) => k.kode_kpi);
    setSelected((prev) => (prev.size === all.length ? new Set() : new Set(all)));
  }

  async function handleAdopt() {
    setError(null); setOk(null);
    if (!employeeId) { setError("Pilih pegawai tujuan."); return; }
    if (selected.size === 0) { setError("Pilih minimal satu KPI."); return; }
    setBusy(true);
    try {
      const res = await adoptKpiLibrary({
        companyId, employeeId, industry, kodeKpi: [...selected], tahun, bulan,
      });
      const skipped = res.requested - res.added;
      setOk(`${res.added} KPI diadopsi${skipped > 0 ? ` (${skipped} sudah ada, dilewati)` : ""} untuk periode ${bulan}/${tahun}.`);
      setSelected(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengadopsi KPI.");
    } finally { setBusy(false); }
  }

  if (!canManage) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Akses ditolak</p>
          <p className="text-xs text-[var(--muted)] mt-1">Library KPI hanya untuk owner/admin perusahaan atau super-admin.</p>
        </Card>
      </div>
    );
  }

  const inputCls = "bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]";
  const allSelected = (kpis?.length ?? 0) > 0 && selected.size === kpis!.length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)]/20 flex items-center justify-center">
          <Library className="w-4.5 h-4.5 text-[var(--primary)]" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-[var(--foreground)]">Master Library KPI</h1>
          <p className="text-xs text-[var(--muted)]">Katalog KPI standar per-industri — pilih & adopsi ke pegawai.</p>
        </div>
      </div>

      <PagePurpose
        maksud="Menyediakan katalog KPI baku per industri (banking, dst) lengkap dengan definisi & formula."
        tujuan="Konsultan tinggal memilih KPI relevan dan mengadopsinya ke pegawai tanpa mengetik ulang — konsisten & cepat."
      />

      {/* Filter bar */}
      <Card className="p-3 flex flex-wrap items-center gap-2.5">
        <div>
          <SectionLabel>Industri</SectionLabel>
          <select className={cn(inputCls, "mt-1")} value={industry} onChange={(e) => { setIndustry(e.target.value); setSelected(new Set()); }}>
            {(industries.length ? industries : ["banking"]).map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>
        <div className="relative flex-1 min-w-[180px]">
          <SectionLabel>Cari</SectionLabel>
          <Search className="absolute left-2.5 top-[30px] w-3.5 h-3.5 text-[var(--muted)]" />
          <input className={cn(inputCls, "mt-1 w-full pl-8")} placeholder="kode / nama / definisi…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="w-full flex flex-wrap gap-1.5 pt-1">
          {["", ...PERSPEKTIF_ORDER].map((p) => (
            <button
              key={p || "all"}
              onClick={() => setPersp(p)}
              className={cn(
                "text-[11px] px-2.5 py-1 rounded-full border transition-colors",
                persp === p
                  ? "bg-[var(--primary)]/15 border-[var(--primary)]/40 text-[var(--primary)]"
                  : "border-[var(--border-md)] text-[var(--muted)] hover:text-[var(--foreground)]",
              )}
            >{p || "Semua"}</button>
          ))}
        </div>
      </Card>

      {error && <Card className="p-3 text-xs text-rose-400 border-rose-500/30 bg-rose-500/5">{error}</Card>}
      {ok && <Card className="p-3 text-xs text-emerald-400 border-emerald-500/30 bg-emerald-500/5">{ok}</Card>}

      {/* Adopt bar (sticky) */}
      <Card className="p-3 flex flex-wrap items-end gap-2.5 sticky top-2 z-10 border-[var(--primary)]/25 bg-[var(--bg-card)]/95 backdrop-blur">
        <div>
          <SectionLabel>Pegawai tujuan</SectionLabel>
          <select className={cn(inputCls, "mt-1 max-w-[220px]")} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">— pilih pegawai —</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.nama}{e.divisi ? ` · ${e.divisi}` : ""}</option>)}
          </select>
        </div>
        <div>
          <SectionLabel>Tahun</SectionLabel>
          <input type="number" className={cn(inputCls, "mt-1 w-24")} value={tahun} onChange={(e) => setTahun(Number(e.target.value))} />
        </div>
        <div>
          <SectionLabel>Bulan</SectionLabel>
          <input type="number" min={1} max={12} className={cn(inputCls, "mt-1 w-20")} value={bulan} onChange={(e) => setBulan(Number(e.target.value))} />
        </div>
        <button
          onClick={handleAdopt}
          disabled={busy || selected.size === 0 || !employeeId}
          className="ml-auto inline-flex items-center gap-1.5 bg-[var(--primary)] text-white text-sm font-semibold px-4 py-2 rounded-lg disabled:opacity-40 hover:brightness-110 transition"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Adopsi {selected.size > 0 ? `(${selected.size})` : ""}
        </button>
      </Card>

      {/* List */}
      {kpis === null ? (
        <div className="space-y-5" role="status" aria-label="Memuat…" aria-busy="true">
          {Array.from({ length: 2 }).map((_, g) => (
            <div key={g}>
              <div className="flex items-center gap-2 mb-2">
                <Skeleton className="w-3.5 h-3.5 rounded" />
                <Skeleton className="h-3 w-32" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] space-y-2">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-2.5 w-1/3" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : kpis.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--muted)]">Tidak ada KPI cocok filter.</Card>
      ) : (
        <div className="space-y-5">
          <button onClick={toggleAll} className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--foreground)]">
            {allSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            {allSelected ? "Batalkan semua" : "Pilih semua"} ({kpis.length})
          </button>
          {grouped.map(([p, rows]) => (
            <div key={p}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[var(--primary)]" />
                <SectionLabel>{p}</SectionLabel>
                <span className="text-[10px] text-[var(--muted)]">{rows.length} KPI</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {rows.map((k) => {
                  const on = selected.has(k.kode_kpi);
                  return (
                    <motion.button
                      key={k.id}
                      onClick={() => toggle(k.kode_kpi)}
                      whileTap={{ scale: 0.99 }}
                      className={cn(
                        "text-left p-3 rounded-lg border transition-colors",
                        on ? "border-[var(--primary)]/50 bg-[var(--primary)]/[0.06]" : "border-[var(--border-md)] hover:border-[var(--border-lg)]",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        {on ? <CheckSquare className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" /> : <Square className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <CodeBadge code={k.kode_kpi} />
                            <span className="text-sm font-semibold text-[var(--foreground)]">{k.nama}</span>
                            <span className={cn("text-[9px] px-1.5 py-0.5 rounded font-bold", k.polaritas === "MIN" ? "bg-amber-500/15 text-amber-400" : "bg-emerald-500/15 text-emerald-400")}>{k.polaritas}</span>
                          </div>
                          {k.definisi && <p className="text-[11px] text-[var(--muted)] mt-1 leading-snug">{k.definisi}</p>}
                          {k.formula && <p className="text-[10px] text-[var(--muted)]/80 mt-1 font-mono">{k.formula}{k.satuan ? ` · ${k.satuan}` : ""}</p>}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
