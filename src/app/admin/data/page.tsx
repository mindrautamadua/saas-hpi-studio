"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Database, Loader2, UserPlus, Trash2, ShieldAlert, ChevronDown, ClipboardEdit, Upload, Building2, Download, FileJson, ArrowDown, ArrowUp,
  LineChart, X, Search, FileSpreadsheet, FileDown, CheckCircle2,
} from "lucide-react";
import { Card, PagePurpose, SectionLabel, Skeleton, SkeletonList, SkeletonTable } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthContext";
import {
  listEmployees, createEmployee, deleteEmployee, listKpiEntries, addKpiEntry, deleteKpiEntry, importEmployees,
  downloadExport, downloadImportTemplate, parseSpreadsheet, IMPORT_COLUMNS, listKpiPeriods, fetchKpiCapaian,
  type BpcEmployee, type BpcKpiEntry, type KpiPeriod, type KpiAgregasi,
} from "@/lib/data";

// Label & metode agregasi capaian s.d. (sampai dengan / YTD)
const AGG_LABEL: Record<KpiAgregasi, string> = {
  posisi_akhir: "Posisi akhir",
  kumulatif: "Kumulatif",
  rata_rata: "Rata-rata",
};
const AGG_BADGE: Record<KpiAgregasi, string> = {
  posisi_akhir: "text-slate-500 border-slate-500/30 bg-slate-500/10",
  kumulatif: "text-indigo-400 border-indigo-400/30 bg-indigo-400/10",
  rata_rata: "text-violet-400 border-violet-400/30 bg-violet-400/10",
};
/** Flag tipe agregasi capaian s.d. */
function AggBadge({ agregasi }: { agregasi: KpiAgregasi }) {
  return (
    <span
      className={cn("inline-block text-[9px] font-semibold rounded px-1.5 py-0.5 border align-middle", AGG_BADGE[agregasi])}
      title={`Capaian s.d. dihitung: ${AGG_LABEL[agregasi]}`}
    >
      {AGG_LABEL[agregasi]}
    </span>
  );
}

/** Parse teks CSV/TSV (baris pertama = header) → array objek. */
function parseTable(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const delim = lines[0].includes("\t") ? "\t" : ",";
  const headers = lines[0].split(delim).map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = line.split(delim);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (cells[i] ?? "").trim(); });
    return row;
  });
}

export default function DataPage() {
  const { activeCompany, isSuperAdmin } = useAuth();
  // Owner/admin, super-admin, DAN consultant anggota entitas boleh kelola penuh
  // data pegawai & KPI entitasnya (viewer tetap ditolak).
  const canManage = isSuperAdmin || activeCompany?.role === "owner" || activeCompany?.role === "admin" || activeCompany?.role === "consultant";
  const companyId = activeCompany?.id ?? "";

  const [employees, setEmployees] = useState<BpcEmployee[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // add employee
  const [nik, setNik] = useState(""); const [nama, setNama] = useState("");
  const [jabatan, setJabatan] = useState(""); const [divisi, setDivisi] = useState(""); const [jf, setJf] = useState("");
  const [jk, setJk] = useState<"" | "L" | "P">(""); const [foto, setFoto] = useState("");

  // panel admin (toolbar → modal): tambah pegawai / impor massal / ekspor
  const [modal, setModal] = useState<"add" | "import" | "export" | null>(null);
  const [csv, setCsv] = useState("");
  // impor via file (Excel/CSV) — rows hasil parse siap impor
  const [fileRows, setFileRows] = useState<Record<string, string>[] | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [downloadingTpl, setDownloadingTpl] = useState(false);
  const [exporting, setExporting] = useState<"csv" | "json" | null>(null);

  // expanded employee → kpi entries
  const [openId, setOpenId] = useState<string | null>(null);
  const [entries, setEntries] = useState<Record<string, BpcKpiEntry[]>>({});

  // modal tren capaian (per KPI)
  const [trendEmp, setTrendEmp] = useState<BpcEmployee | null>(null);
  const [trendKode, setTrendKode] = useState<string | null>(null);

  // filter periode GLOBAL — satu untuk semua pegawai; data tiap kartu mengikuti pilihan ini.
  const [periods, setPeriods] = useState<KpiPeriod[]>([]);
  const [periodKey, setPeriodKey] = useState<string | null>(null); // null = ikuti terbaru
  const activePeriodKey = periodKey ?? (periods[0] ? `${periods[0].tahun}-${periods[0].bulan}` : "all");

  // capaian s.d. per pegawai untuk periode aktif — ditampilkan di tiap kartu.
  const [capaianByEmp, setCapaianByEmp] = useState<Record<string, number | null>>({});
  useEffect(() => {
    if (!companyId || !canManage) return;
    const m = activePeriodKey.match(/^(\d{4})-(\d{1,2})$/);
    if (!m) return; // "all" → render kartu menyembunyikan capaian; tak perlu reset sinkron
    let alive = true;
    fetchKpiCapaian(companyId, Number(m[1]), Number(m[2]))
      .then((c) => { if (alive) setCapaianByEmp(c); })
      .catch(() => { if (alive) setCapaianByEmp({}); });
    return () => { alive = false; };
  }, [companyId, canManage, activePeriodKey, employees]);

  // pencarian pegawai (client-side atas daftar yang sudah dimuat)
  const [query, setQuery] = useState("");
  const filteredEmployees = useMemo(() => {
    if (!employees) return null;
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) =>
      `${e.nik} ${e.nama} ${e.jabatan ?? ""} ${e.divisi ?? ""} ${e.job_function ?? ""}`.toLowerCase().includes(q)
    );
  }, [employees, query]);

  const load = useCallback(() => {
    if (!companyId || !canManage) return;
    setEmployees(null); setError(null);
    listEmployees(companyId).then(setEmployees).catch((e) => { setError(e.message); setEmployees([]); });
    listKpiPeriods(companyId).then(setPeriods).catch(() => setPeriods([]));
  }, [companyId, canManage]);

  useEffect(() => { load(); }, [load]);

  async function handleAddEmployee() {
    setBusy(true); setError(null); setOk(null);
    try {
      await createEmployee({ companyId, nik: nik.trim(), nama: nama.trim(), jabatan: jabatan.trim() || undefined, divisi: divisi.trim() || undefined, job_function: jf.trim() || undefined, jenis_kelamin: jk || undefined, foto_url: foto.trim() || undefined });
      setNik(""); setNama(""); setJabatan(""); setDivisi(""); setJf(""); setJk(""); setFoto(""); setModal(null); load();
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
    finally { setBusy(false); }
  }

  async function handleDownloadTemplate() {
    setDownloadingTpl(true); setError(null);
    try { await downloadImportTemplate(); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal mengunduh template."); }
    finally { setDownloadingTpl(false); }
  }

  async function handleFilePick(file: File) {
    setError(null); setOk(null);
    try {
      const rows = await parseSpreadsheet(file);
      if (rows.length === 0) { setError("File kosong atau format tidak dikenali."); return; }
      setFileRows(rows); setFileName(file.name); setCsv("");
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal membaca file."); }
  }

  function clearImportFile() { setFileRows(null); setFileName(null); }

  async function handleImport() {
    const rows = fileRows ?? parseTable(csv);
    if (rows.length === 0) { setError("Belum ada data. Unggah file atau tempel teks (baris pertama = header)."); return; }
    setBusy(true); setError(null); setOk(null);
    try {
      const res = await importEmployees(companyId, rows);
      setOk(`Impor selesai: ${res.employees} pegawai, ${res.kpis} KPI${res.skipped ? `, ${res.skipped} baris dilewati` : ""}.`);
      setCsv(""); clearImportFile(); setModal(null); load();
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal impor."); }
    finally { setBusy(false); }
  }

  async function handleExport(format: "csv" | "json") {
    setExporting(format); setError(null);
    try { await downloadExport(companyId, format); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal ekspor."); }
    finally { setExporting(null); }
  }

  async function toggleEmployee(emp: BpcEmployee) {
    if (openId === emp.id) { setOpenId(null); return; }
    setOpenId(emp.id);
    if (!entries[emp.id]) {
      try { const es = await listKpiEntries(emp.id); setEntries((p) => ({ ...p, [emp.id]: es })); }
      catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
    }
  }

  async function openTrend(emp: BpcEmployee, kode?: string) {
    setTrendEmp(emp); setTrendKode(kode ?? null);
    if (!entries[emp.id]) {
      try { const es = await listKpiEntries(emp.id); setEntries((p) => ({ ...p, [emp.id]: es })); }
      catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat KPI."); }
    }
  }

  async function handleDeleteEmployee(emp: BpcEmployee) {
    if (!confirm(`Hapus pegawai ${emp.nama} beserta seluruh KPI-nya?`)) return;
    try { await deleteEmployee(emp.id); setEmployees((p) => p?.filter((x) => x.id !== emp.id) ?? p); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
  }

  if (!canManage) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Akses ditolak</p>
          <p className="text-xs text-[var(--muted)] mt-1">Kelola data pegawai untuk owner/admin/consultant perusahaan atau super-admin. Peran viewer tidak memiliki akses.</p>
        </Card>
      </div>
    );
  }

  const inputCls = "bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]";

  return (
    <div className="p-6 max-w-[1100px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[var(--foreground)]">Data Pegawai & KPI</h2>
            <p className="text-sm text-[var(--muted)] flex items-center gap-1.5 truncate"><Building2 className="w-3.5 h-3.5 shrink-0" /> {activeCompany?.nama ?? "—"}</p>
          </div>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Mengelola data pegawai dan capaian KPI milik perusahaan ini (sumber data HPI Studio sendiri)."
          tujuan="Menjadi dasar fitur Review KPI per Orang & RCA; dapat diisi manual atau diimpor massal (CSV)."
        />

        {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
        {ok && <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">{ok}</div>}

        {/* Toolbar aksi — alat kelola data dipisah dari daftar (dibuka sebagai modal) */}
        <div className="flex items-center gap-2 flex-wrap mb-5">
          <button onClick={() => setModal("add")} className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2">
            <UserPlus className="w-4 h-4" /> Tambah Pegawai
          </button>
          <button onClick={() => setModal("import")} className="px-3.5 py-2 rounded-lg border border-[var(--border-md)] text-[var(--foreground)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-card2)] transition-colors duration-200 flex items-center gap-2">
            <Upload className="w-4 h-4 text-blue-400" /> Impor Massal
          </button>
          <button onClick={() => setModal("export")} className="px-3.5 py-2 rounded-lg border border-[var(--border-md)] text-[var(--foreground)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-card2)] transition-colors duration-200 flex items-center gap-2">
            <Download className="w-4 h-4 text-blue-400" /> Ekspor
          </button>
        </div>

        {/* Employee list */}
        <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
          <SectionLabel>
            Pegawai ({query.trim() ? `${filteredEmployees?.length ?? 0}/${employees?.length ?? 0}` : (employees?.length ?? 0)})
          </SectionLabel>
          {periods.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="text-[10px] uppercase tracking-wider text-[var(--muted)]">Periode</label>
              <select
                value={activePeriodKey}
                onChange={(e) => setPeriodKey(e.target.value)}
                title="Periode berlaku untuk semua pegawai"
                className="bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--primary)] cursor-pointer transition-colors duration-200"
              >
                {periods.map((p) => (
                  <option key={`${p.tahun}-${p.bulan}`} value={`${p.tahun}-${p.bulan}`}>{MONTHS_ID[p.bulan] ?? p.bulan} {p.tahun}</option>
                ))}
                <option value="all">Semua bulan</option>
              </select>
            </div>
          )}
        </div>

        {/* search pegawai */}
        {(employees?.length ?? 0) > 0 && (
          <div className="relative mb-2">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pegawai (nama, NIK, jabatan, divisi, job function)…"
              className="w-full bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg pl-9 pr-9 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]"
            />
            {query && (
              <button onClick={() => setQuery("")} title="Bersihkan" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {employees === null ? (
          <SkeletonList rows={5} />
        ) : employees.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">Belum ada pegawai. Tambah manual atau impor CSV.</Card>
        ) : filteredEmployees && filteredEmployees.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">Tidak ada pegawai cocok dengan “{query.trim()}”.</Card>
        ) : (
          <div className="space-y-2">
            {(filteredEmployees ?? []).map((emp) => (
              <Card key={emp.id} className={cn("overflow-hidden", openId === emp.id && "border-blue-500/30")}>
                <div className="p-3 flex items-center gap-3">
                  <button onClick={() => toggleEmployee(emp)} className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer">
                    <ChevronDown className={cn("w-4 h-4 text-[var(--muted)] shrink-0 transition-transform duration-200", openId === emp.id && "rotate-180")} />
                    {emp.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={emp.foto_url} alt={emp.nama} loading="lazy" className="w-8 h-8 rounded-full object-cover shrink-0 border border-[var(--border-md)]" />
                    ) : (
                      <div className="w-8 h-8 rounded-full shrink-0 bg-[var(--bg-card2)] border border-[var(--border-md)] flex items-center justify-center text-[11px] font-semibold text-[var(--muted)]">
                        {emp.nama.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--foreground)] truncate">{emp.nama}</span>
                        <span className="text-[10px] font-mono text-[var(--muted)]">{emp.nik}</span>
                      </div>
                      <p className="text-[11px] text-[var(--muted)] truncate">{[emp.jabatan, emp.divisi, emp.job_function].filter(Boolean).join(" · ") || "—"}</p>
                    </div>
                  </button>
                  {activePeriodKey !== "all" && emp.id in capaianByEmp && (
                    <div className="text-right shrink-0">
                      <div className={cn("nums text-sm font-bold", capColor(capaianByEmp[emp.id]))}>
                        {capaianByEmp[emp.id] == null ? "—" : `${fmtNum(capaianByEmp[emp.id]!)}%`}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-[var(--muted)]">Capaian s.d.</div>
                    </div>
                  )}
                  <span className="text-[11px] text-[var(--muted)] shrink-0">{emp.kpi_count} KPI</span>
                  <button onClick={() => handleDeleteEmployee(emp)} className="p-2 rounded-lg text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors duration-200"><Trash2 className="w-4 h-4" /></button>
                </div>
                {openId === emp.id && (
                  <KpiEditor
                    employeeId={emp.id}
                    entries={entries[emp.id] ?? null}
                    periodKey={activePeriodKey}
                    onChange={(es) => setEntries((p) => ({ ...p, [emp.id]: es }))}
                    onCountChange={() => load()}
                    onTrend={(kode) => openTrend(emp, kode)}
                  />
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Modal: Tambah Pegawai */}
        {modal === "add" && (
          <AdminModal title="Tambah Pegawai" icon={<UserPlus className="w-4 h-4 text-amber-400" />} onClose={() => setModal(null)}>
            <div className="grid sm:grid-cols-2 gap-2">
              <input value={nik} onChange={(e) => setNik(e.target.value)} placeholder="NIK*" className={inputCls} />
              <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama*" className={inputCls} />
              <select value={jk} onChange={(e) => setJk(e.target.value as "" | "L" | "P")} className={inputCls}>
                <option value="">Kelamin</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
              <input value={jabatan} onChange={(e) => setJabatan(e.target.value)} placeholder="Jabatan" className={inputCls} />
              <input value={divisi} onChange={(e) => setDivisi(e.target.value)} placeholder="Divisi" className={inputCls} />
              <input value={jf} onChange={(e) => setJf(e.target.value)} placeholder="Job Function" className={inputCls} />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input value={foto} onChange={(e) => setFoto(e.target.value)} placeholder="URL Foto (opsional)" className={cn(inputCls, "flex-1")} />
              {foto.trim() && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={foto.trim()} alt="pratinjau" className="w-9 h-9 rounded-full object-cover border border-[var(--border-md)]" />
              )}
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setModal(null)} className="px-3 py-2 rounded-lg text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">Batal</button>
              <button onClick={handleAddEmployee} disabled={busy || !nik.trim() || !nama.trim()} className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Tambah
              </button>
            </div>
          </AdminModal>
        )}

        {/* Modal: Impor Massal */}
        {modal === "import" && (
          <AdminModal title="Impor Massal" icon={<Upload className="w-4 h-4 text-blue-400" />} onClose={() => { setModal(null); clearImportFile(); }} maxW="max-w-2xl">
            {/* Langkah 1 — template */}
            <div className="rounded-xl border border-[var(--border-md)] bg-[var(--bg-card2)]/40 p-3 mb-3">
              <p className="text-xs font-semibold text-[var(--foreground)] flex items-center gap-1.5"><span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-500/15 text-blue-400 text-[10px] font-bold">1</span> Unduh template & isi di Excel</p>
              <p className="text-[11px] text-[var(--muted)] mt-1 mb-2 leading-relaxed">File berisi sheet <span className="font-mono">Data</span> (header + 1 baris contoh) dan sheet <span className="font-mono">Petunjuk</span>. Hapus baris contoh, isi data Anda, simpan.</p>
              <button onClick={handleDownloadTemplate} disabled={downloadingTpl} className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-60">
                {downloadingTpl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />} Unduh Template Excel (.xlsx)
              </button>
            </div>

            {/* Langkah 2 — unggah file */}
            <div className="rounded-xl border border-[var(--border-md)] bg-[var(--bg-card2)]/40 p-3 mb-3">
              <p className="text-xs font-semibold text-[var(--foreground)] flex items-center gap-1.5"><span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-500/15 text-blue-400 text-[10px] font-bold">2</span> Unggah file yang sudah diisi</p>
              <p className="text-[11px] text-[var(--muted)] mt-1 mb-2">Mendukung <span className="font-mono">.xlsx</span>, <span className="font-mono">.xls</span>, dan <span className="font-mono">.csv</span>.</p>
              {fileName ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--foreground)] truncate">{fileName}</p>
                    <p className="text-[10px] text-[var(--muted)]">{fileRows?.length ?? 0} baris siap diimpor</p>
                  </div>
                  <button onClick={clearImportFile} title="Hapus file" className="p-1 rounded text-[var(--muted)] hover:text-red-400 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-md)] text-[var(--foreground)] text-xs font-semibold cursor-pointer hover:bg-[var(--bg-card2)] transition-colors duration-200">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Pilih File…
                  <input
                    type="file" accept=".xlsx,.xls,.csv" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFilePick(f); e.target.value = ""; }}
                  />
                </label>
              )}
            </div>

            {/* Alternatif — tempel teks (disembunyikan bila file dipilih) */}
            {!fileName && (
              <details className="mb-1 group">
                <summary className="text-[11px] text-[var(--muted)] cursor-pointer hover:text-[var(--foreground)] select-none list-none flex items-center gap-1">
                  <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" /> Atau tempel teks CSV/TSV manual
                </summary>
                <div className="mt-2">
                  <p className="text-[11px] text-[var(--muted)] leading-relaxed mb-1.5">
                    Baris pertama = header. Kolom didukung: <span className="font-mono text-[var(--foreground)]">{IMPORT_COLUMNS.join(", ")}</span>.
                  </p>
                  <textarea
                    value={csv} onChange={(e) => setCsv(e.target.value)} rows={6}
                    placeholder={"nik,nama,jabatan,divisi,job_function,kode_kpi,kpi,satuan,perspektif,polaritas,agregasi,tahun,bulan,bobot,sasaran,realisasi\n1001,Budi,Staff,Divisi A,Sales,K01,Penjualan,Rp,Financial,MAX,kumulatif,2026,6,40,100,85"}
                    className={cn(inputCls, "w-full font-mono text-xs")}
                  />
                </div>
              </details>
            )}

            <div className="flex justify-end gap-2 mt-3">
              <button onClick={() => { setModal(null); clearImportFile(); }} className="px-3 py-2 rounded-lg text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">Batal</button>
              <button onClick={handleImport} disabled={busy || (!fileRows && !csv.trim())} className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Impor{fileRows ? ` ${fileRows.length} baris` : ""}
              </button>
            </div>
          </AdminModal>
        )}

        {/* Modal: Ekspor */}
        {modal === "export" && (
          <AdminModal title="Ekspor Data" icon={<Download className="w-4 h-4 text-blue-400" />} onClose={() => setModal(null)}>
            <p className="text-[11px] text-[var(--muted)] leading-relaxed mb-3">CSV berformat sama dengan impor (bisa diedit lalu diimpor ulang). JSON = backup lengkap (pegawai, KPI, review).</p>
            <div className="flex items-center gap-2">
              <button onClick={() => handleExport("csv")} disabled={exporting !== null} className="flex-1 px-3 py-2.5 rounded-lg border border-[var(--border-md)] text-[var(--foreground)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-card2)] transition-colors duration-200 flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed">
                {exporting === "csv" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} CSV
              </button>
              <button onClick={() => handleExport("json")} disabled={exporting !== null} className="flex-1 px-3 py-2.5 rounded-lg border border-[var(--border-md)] text-[var(--foreground)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-card2)] transition-colors duration-200 flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed">
                {exporting === "json" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileJson className="w-4 h-4" />} JSON
              </button>
            </div>
          </AdminModal>
        )}

        {trendEmp && (
          <TrendModal emp={trendEmp} entries={entries[trendEmp.id] ?? null} initialKode={trendKode} onClose={() => setTrendEmp(null)} />
        )}
      </motion.div>
    </div>
  );
}

/** Modal generik untuk aksi admin (tambah pegawai / impor / ekspor). */
function AdminModal({ title, icon, onClose, children, maxW = "max-w-lg" }: {
  title: string; icon: React.ReactNode; onClose: () => void; children: React.ReactNode; maxW?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={onClose}>
      <div className={cn("w-full max-h-[85vh] flex flex-col rounded-2xl border border-[var(--border-md)] bg-[var(--bg-card)] shadow-2xl", maxW)} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">{icon}<h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3></div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] transition-colors"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

function KpiEditor({ employeeId, entries, periodKey, onChange, onCountChange, onTrend }: {
  employeeId: string; entries: BpcKpiEntry[] | null; periodKey: string;
  onChange: (es: BpcKpiEntry[]) => void; onCountChange: () => void; onTrend: (kode: string) => void;
}) {
  const [err, setErr] = useState<string | null>(null);
  // modal isi/update realisasi per periode
  const [fillOpen, setFillOpen] = useState(false);

  // filter periode GLOBAL (dari parent) — data pegawai ini mengikuti pilihan periode global.
  const activeKey = periodKey;
  const shown = activeKey === "all" ? (entries ?? []) : (entries ?? []).filter((e) => `${e.tahun}-${e.bulan}` === activeKey);
  // total bobot per periode — diharapkan 100% (hanya bermakna saat 1 periode dipilih)
  const totalBobot = shown.reduce((s, e) => s + (e.bobot ?? 0), 0);
  const bobotOk = Math.abs(totalBobot - 100) < 0.01;

  // capaian s.d. per baris — dihitung dari seluruh timeline KPI itu s.d. periode baris.
  const sdByEntry = useMemo(() => {
    const byKode = new Map<string, BpcKpiEntry[]>();
    for (const e of entries ?? []) {
      const arr = byKode.get(e.kode_kpi) ?? []; arr.push(e); byKode.set(e.kode_kpi, arr);
    }
    const out = new Map<string, number | null>();
    for (const [, arr] of byKode) {
      arr.sort((a, b) => a.tahun - b.tahun || a.bulan - b.bulan);
      const sd = computeSD(arr.map((x) => ({ sasaran: x.sasaran, realisasi: x.realisasi })), arr[0].agregasi, arr[0].polaritas);
      arr.forEach((x, i) => out.set(x.id, sd[i].capaian));
    }
    return out;
  }, [entries]);

  // capaian TOTAL periode terpilih (tertimbang bobot) untuk pegawai ini.
  // Σ(bobot × capaian s.d.) / Σ(bobot) atas KPI yang punya bobot & capaian.
  const capaianTotal = useMemo(() => {
    if (activeKey === "all") return null; // lintas-bulan tak bermakna sebagai satu skor
    let wsum = 0, w = 0;
    for (const e of shown) {
      const cap = sdByEntry.get(e.id);
      if (cap == null || e.bobot == null) continue;
      wsum += e.bobot * cap; w += e.bobot;
    }
    return w > 0 ? wsum / w : null;
  }, [shown, sdByEntry, activeKey]);
  const capTotalColor = capaianTotal == null ? "text-[var(--muted)]" : capaianTotal >= 100 ? "text-emerald-500" : capaianTotal >= 90 ? "text-amber-500" : "text-red-500";

  // definisi KPI unik pegawai (metadata dari entry terbaru per kode) — untuk modal realisasi.
  const kpiDefs = useMemo(() => {
    const byKode = new Map<string, BpcKpiEntry>();
    const sorted = [...(entries ?? [])].sort((a, b) => b.tahun - a.tahun || b.bulan - a.bulan);
    for (const e of sorted) if (!byKode.has(e.kode_kpi)) byKode.set(e.kode_kpi, e);
    return [...byKode.values()].sort((a, b) => a.kode_kpi.localeCompare(b.kode_kpi));
  }, [entries]);

  async function del(id: string) {
    try { await deleteKpiEntry(id); onChange((entries ?? []).filter((x) => x.id !== id)); onCountChange(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Gagal."); }
  }

  return (
    <div className="border-t border-[var(--border)] p-3 bg-[var(--bg-card2)]/30 space-y-3">
      {err && <div className="text-[11px] text-red-400">{err}</div>}
      {/* aksi: satu tombol untuk mengisi/memperbarui realisasi seluruh KPI pada bulan tertentu */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[var(--muted)]">KPI diadopsi dari Master Library. Perbarui realisasi tiap bulan di sini.</p>
        <button
          onClick={() => setFillOpen(true)}
          disabled={kpiDefs.length === 0}
          className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ClipboardEdit className="w-3.5 h-3.5" /> Isi Realisasi
        </button>
      </div>

      {fillOpen && (
        <RealisasiModal
          employeeId={employeeId}
          kpiDefs={kpiDefs}
          entries={entries ?? []}
          initialPeriodKey={periodKey}
          onClose={() => setFillOpen(false)}
          onSaved={(merged) => { onChange(merged); onCountChange(); setFillOpen(false); }}
        />
      )}

      {/* list */}
      {entries === null ? (
        <SkeletonTable rows={4} cols={5} />
      ) : entries.length === 0 ? (
        <p className="text-xs text-[var(--muted)] py-1">Belum ada KPI.</p>
      ) : (
        <>
          {/* ringkasan periode (selektor periode ada di header, berlaku global) */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-[var(--muted)]">{shown.length} KPI{activeKey === "all" ? " (semua bulan)" : ""}</span>
            {activeKey !== "all" && (
              <span
                className={cn(
                  "text-[10px] font-semibold rounded-md px-2 py-0.5 border",
                  bobotOk
                    ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/10"
                    : "text-amber-500 border-amber-500/30 bg-amber-500/10"
                )}
                title="Total bobot seluruh KPI pada periode ini harus 100%"
              >
                Total bobot: {fmtNum(totalBobot)}% / 100%
              </span>
            )}
            {activeKey !== "all" && capaianTotal != null && (
              <span
                className={cn("text-[10px] font-semibold rounded-md px-2 py-0.5 border border-[var(--border-md)] bg-[var(--bg-card2)]", capTotalColor)}
                title="Capaian total periode ini = rata-rata capaian s.d. tertimbang bobot"
              >
                Capaian total: {fmtNum(capaianTotal)}%
              </span>
            )}
          </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
              <th className="pb-1 pr-2">KPI</th><th className="pb-1 px-2 text-right">Bobot</th><th className="pb-1 px-2">Periode</th><th className="pb-1 px-2 text-right">Sasaran</th><th className="pb-1 px-2 text-right">Realisasi</th><th className="pb-1 px-2 text-right" title="Capaian sampai dengan periode ini">Capaian s.d.</th><th className="pb-1 pl-2"></th>
            </tr></thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id} className="border-t border-[var(--border)]">
                  <td className="py-1.5 pr-2"><span className="font-mono text-[10px] text-[var(--muted)] mr-1">{e.kode_kpi}</span> <span className="text-[var(--foreground)]">{e.kpi}</span> {e.polaritas === "MIN" && <ArrowDown className="inline-block w-3 h-3 text-green-500 align-text-bottom" aria-label="Polaritas MIN" />} <AggBadge agregasi={e.agregasi} /></td>
                  <td className="py-1.5 px-2 text-right nums text-[var(--foreground)]">{e.bobot != null ? `${fmtNum(e.bobot)}%` : "—"}</td>
                  <td className="py-1.5 px-2 text-[var(--muted)] nums">{e.bulan}/{e.tahun}</td>
                  <td className="py-1.5 px-2 text-right nums text-[var(--muted)]">{e.sasaran ?? "—"}{e.satuan ? ` ${e.satuan}` : ""}</td>
                  <td className="py-1.5 px-2 text-right nums text-[var(--foreground)]">{e.realisasi ?? "—"}</td>
                  {(() => {
                    const cap = sdByEntry.get(e.id) ?? null;
                    const capColor = cap == null ? "text-[var(--muted)]" : cap >= 100 ? "text-emerald-500" : cap >= 90 ? "text-amber-500" : "text-red-500";
                    return <td className={cn("py-1.5 px-2 text-right nums font-semibold", capColor)} title={`Capaian s.d. (${AGG_LABEL[e.agregasi]})`}>{cap != null ? `${fmtNum(cap)}%` : "—"}</td>;
                  })()}
                  <td className="py-1.5 pl-2 text-right">
                    <div className="flex items-center justify-end gap-0.5">
                      <button onClick={() => onTrend(e.kode_kpi)} title="Lihat tren KPI ini" className="p-1 rounded text-[var(--muted)] hover:text-blue-400 cursor-pointer transition-colors duration-200"><LineChart className="w-3.5 h-3.5" /></button>
                      <button onClick={() => del(e.id)} className="p-1 rounded text-[var(--muted)] hover:text-red-400 cursor-pointer transition-colors duration-200"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {activeKey !== "all" && capaianTotal != null && (
              <tfoot>
                <tr className="border-t-2 border-[var(--border-md)]">
                  <td className="py-1.5 pr-2 font-semibold text-[var(--foreground)]">Capaian total</td>
                  <td className="py-1.5 px-2 text-right nums font-semibold text-[var(--foreground)]">{fmtNum(totalBobot)}%</td>
                  <td className="py-1.5 px-2" colSpan={3}></td>
                  <td className={cn("py-1.5 px-2 text-right nums font-bold", capTotalColor)} title="Rata-rata capaian s.d. tertimbang bobot">{fmtNum(capaianTotal)}%</td>
                  <td className="py-1.5 pl-2"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        </>
      )}
    </div>
  );
}

const MONTHS_ID = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const fmtNum = (n: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);

/** Warna capaian: ≥100 hijau, ≥90 amber, <90 merah, null abu. */
const capColor = (n: number | null) =>
  n == null ? "text-[var(--muted)]" : n >= 100 ? "text-emerald-500" : n >= 90 ? "text-amber-500" : "text-red-500";

/** Modal tren capaian per KPI (bulan per bulan): garis sasaran vs realisasi. */
/** Modal isi/perbarui REALISASI seluruh KPI pegawai untuk satu periode (bulan/tahun). */
function RealisasiModal({ employeeId, kpiDefs, entries, initialPeriodKey, onClose, onSaved }: {
  employeeId: string; kpiDefs: BpcKpiEntry[]; entries: BpcKpiEntry[]; initialPeriodKey: string | null;
  onClose: () => void; onSaved: (merged: BpcKpiEntry[]) => void;
}) {
  const nowD = new Date();
  const parsed = (() => {
    const m = (initialPeriodKey ?? "").match(/^(\d{4})-(\d{1,2})$/);
    if (m) return { ty: Number(m[1]), tb: Number(m[2]) };
    const latest = [...kpiDefs].sort((a, b) => b.tahun - a.tahun || b.bulan - a.bulan)[0];
    return latest ? { ty: latest.tahun, tb: latest.bulan } : { ty: nowD.getFullYear(), tb: nowD.getMonth() + 1 };
  })();

  const findEntry = (kode: string, ty: number, tb: number) =>
    entries.find((e) => e.kode_kpi === kode && e.tahun === ty && e.bulan === tb);
  const prefill = (ty: number, tb: number): Record<string, string> => {
    const o: Record<string, string> = {};
    for (const d of kpiDefs) {
      const ex = findEntry(d.kode_kpi, ty, tb);
      o[d.kode_kpi] = ex?.realisasi != null ? String(ex.realisasi) : "";
    }
    return o;
  };

  const [tahun, setTahun] = useState(parsed.ty);
  const [bulan, setBulan] = useState(parsed.tb);
  const [vals, setVals] = useState<Record<string, string>>(() => prefill(parsed.ty, parsed.tb));
  const [saving, setSaving] = useState(false); const [err, setErr] = useState<string | null>(null);

  function changePeriod(ty: number, tb: number) { setTahun(ty); setBulan(tb); setVals(prefill(ty, tb)); }

  async function save() {
    setSaving(true); setErr(null);
    try {
      const saved: BpcKpiEntry[] = [];
      for (const d of kpiDefs) {
        const raw = (vals[d.kode_kpi] ?? "").trim();
        const realisasi = raw === "" ? null : Number(raw.replace(",", "."));
        if (raw !== "" && Number.isNaN(realisasi)) throw new Error(`Realisasi ${d.kode_kpi} bukan angka.`);
        const ex = findEntry(d.kode_kpi, tahun, bulan);
        const e = await addKpiEntry(employeeId, {
          kode_kpi: d.kode_kpi, kpi: d.kpi, satuan: d.satuan ?? undefined, perspektif: d.perspektif ?? undefined,
          polaritas: d.polaritas ?? undefined, agregasi: d.agregasi,
          tahun, bulan,
          bobot: ex?.bobot ?? d.bobot ?? null,
          sasaran: ex?.sasaran ?? d.sasaran ?? null,
          realisasi,
        });
        saved.push(e);
      }
      const byId = new Map(entries.map((e) => [e.id, e]));
      for (const e of saved) byId.set(e.id, e);
      onSaved([...byId.values()]);
    } catch (e) { setErr(e instanceof Error ? e.message : "Gagal menyimpan."); }
    finally { setSaving(false); }
  }

  const inputCls = "bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]";
  const years = Array.from(new Set([tahun, nowD.getFullYear(), ...kpiDefs.map((d) => d.tahun)])).sort((a, b) => b - a);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[var(--border-md)] bg-[var(--bg-card)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <ClipboardEdit className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-[var(--foreground)]">Isi Realisasi KPI</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <select value={bulan} onChange={(e) => changePeriod(tahun, Number(e.target.value))} className={cn(inputCls, "cursor-pointer")}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{MONTHS_ID[m] ?? m}</option>)}
            </select>
            <select value={tahun} onChange={(e) => changePeriod(Number(e.target.value), bulan)} className={cn(inputCls, "cursor-pointer")}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] transition-colors"><X className="w-4 h-4" /></button>
          </div>
        </div>

        {err && <div className="px-4 pt-3 text-[11px] text-red-400">{err}</div>}

        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-[var(--muted)] text-left">
                <th className="pb-2 pr-2">KPI</th><th className="pb-2 px-2 text-right">Sasaran</th><th className="pb-2 pl-2 w-36 text-right">Realisasi</th>
              </tr>
            </thead>
            <tbody>
              {kpiDefs.map((d) => {
                const ex = findEntry(d.kode_kpi, tahun, bulan);
                const sasaran = ex?.sasaran ?? d.sasaran;
                return (
                  <tr key={d.kode_kpi} className="border-t border-[var(--border)]">
                    <td className="py-2 pr-2">
                      <span className="font-mono text-[10px] text-[var(--muted)] mr-1.5">{d.kode_kpi}</span>
                      <span className="text-[var(--foreground)]">{d.kpi}</span>
                    </td>
                    <td className="py-2 px-2 text-right text-[var(--muted)]">{sasaran ?? "—"}{d.satuan ? ` ${d.satuan}` : ""}</td>
                    <td className="py-2 pl-2">
                      <input
                        value={vals[d.kode_kpi] ?? ""}
                        onChange={(e) => setVals((p) => ({ ...p, [d.kode_kpi]: e.target.value }))}
                        inputMode="decimal" placeholder="—"
                        className={cn(inputCls, "w-full text-right")}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 p-4 border-t border-[var(--border)]">
          <span className="text-[11px] text-[var(--muted)]">{kpiDefs.length} KPI · periode {MONTHS_ID[bulan] ?? bulan} {tahun}</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-3 py-2 rounded-lg text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">Batal</button>
            <button onClick={save} disabled={saving} className="px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-60">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ClipboardEdit className="w-3.5 h-3.5" />} Simpan Realisasi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrendModal({ emp, entries, initialKode, onClose }: {
  emp: BpcEmployee; entries: BpcKpiEntry[] | null; initialKode: string | null; onClose: () => void;
}) {
  // daftar KPI unik milik pegawai (urut kode)
  const kpis = useMemo(() => {
    const map = new Map<string, { kode: string; kpi: string; satuan: string | null; polaritas: string | null; bobot: number | null; agregasi: KpiAgregasi }>();
    for (const e of entries ?? []) {
      if (!map.has(e.kode_kpi)) map.set(e.kode_kpi, { kode: e.kode_kpi, kpi: e.kpi, satuan: e.satuan, polaritas: e.polaritas, bobot: e.bobot, agregasi: e.agregasi });
    }
    return [...map.values()].sort((a, b) => a.kode.localeCompare(b.kode));
  }, [entries]);

  const [sel, setSel] = useState<string | null>(initialKode);
  const activeKode = sel ?? kpis[0]?.kode ?? null;
  const activeKpi = kpis.find((k) => k.kode === activeKode) ?? null;

  // titik data KPI terpilih, urut kronologis (tahun, bulan)
  const points = useMemo(() => {
    return (entries ?? [])
      .filter((e) => e.kode_kpi === activeKode)
      .sort((a, b) => a.tahun - b.tahun || a.bulan - b.bulan)
      .map((e) => ({
        label: `${MONTHS_ID[e.bulan] ?? e.bulan} ${String(e.tahun).slice(-2)}`,
        sasaran: e.sasaran,
        realisasi: e.realisasi,
      }));
  }, [entries, activeKode]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 shadow-elevated bg-[var(--bg-card)] border border-[var(--border)] rounded-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
              <LineChart className="w-4 h-4 text-blue-400 shrink-0" /> Tren Capaian — {emp.nama}
            </h3>
            <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">
              {[emp.jabatan, emp.divisi].filter(Boolean).join(" · ") || emp.nik} · sasaran vs realisasi, bulan per bulan
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors duration-200 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {entries === null ? (
          <div role="status" aria-label="Memuat…" aria-busy="true" className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-[260px] w-full rounded-lg" />
            <SkeletonTable rows={5} cols={5} />
          </div>
        ) : kpis.length === 0 ? (
          <p className="text-sm text-[var(--muted)] py-12 text-center">Belum ada KPI untuk ditampilkan.</p>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-3">
              <label className="text-[11px] uppercase tracking-wider text-[var(--muted)] shrink-0">KPI</label>
              <select
                value={activeKode ?? ""}
                onChange={(e) => setSel(e.target.value)}
                className="flex-1 min-w-0 bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] cursor-pointer transition-colors duration-200"
              >
                {kpis.map((k) => (
                  <option key={k.kode} value={k.kode}>{k.kode} — {k.kpi}</option>
                ))}
              </select>
              {activeKpi?.polaritas && (
                <span
                  className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-green-500 border border-green-500/30 bg-green-500/10 rounded-lg px-2 py-1"
                  title={activeKpi.polaritas === "MIN" ? "Polaritas MIN — makin kecil makin baik" : "Polaritas MAX — makin besar makin baik"}
                >
                  {activeKpi.polaritas === "MIN"
                    ? <ArrowDown className="w-3.5 h-3.5" />
                    : <ArrowUp className="w-3.5 h-3.5" />}
                  {activeKpi.polaritas}
                </span>
              )}
              {activeKpi?.bobot != null && (
                <span className="shrink-0 text-[11px] font-semibold text-[var(--muted)] border border-[var(--border-md)] bg-[var(--bg-card2)] rounded-lg px-2 py-1" title="Bobot KPI">
                  Bobot {fmtNum(activeKpi.bobot)}%
                </span>
              )}
              {activeKpi?.agregasi && (
                <span className="shrink-0 text-[11px] font-semibold text-indigo-400 border border-indigo-400/30 bg-indigo-400/10 rounded-lg px-2 py-1" title="Metode agregasi capaian s.d.">
                  s.d. {AGG_LABEL[activeKpi.agregasi]}
                </span>
              )}
            </div>

            <TrendChart points={points} satuan={activeKpi?.satuan ?? null} />

            <div className="flex items-center justify-center gap-5 mt-3 text-[11px] text-[var(--muted)]">
              <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-0.5 rounded" style={{ background: "#94a3b8" }} /> Sasaran</span>
              <span className="flex items-center gap-1.5"><span className="inline-block w-3.5 h-0.5 rounded" style={{ background: "#3b82f6" }} /> Realisasi</span>
            </div>

            <TrendTable points={points} satuan={activeKpi?.satuan ?? null} polaritas={activeKpi?.polaritas ?? null} agregasi={activeKpi?.agregasi ?? "posisi_akhir"} />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Hitung nilai "sampai dengan" (s.d./YTD) tiap bulan sesuai metode agregasi:
 *  - posisi_akhir : nilai bulan itu sendiri
 *  - kumulatif    : akumulasi (jumlah) sejak awal
 *  - rata_rata    : rerata sejak awal
 * Capaian% = MAX: realisasi_sd/sasaran_sd·100 ; MIN: sasaran_sd/realisasi_sd·100.
 */
function computeSD(
  points: { sasaran: number | null; realisasi: number | null }[],
  agregasi: KpiAgregasi, polaritas: string | null,
): { sasaranSd: number | null; realisasiSd: number | null; capaian: number | null }[] {
  let sumS = 0, sumR = 0, nS = 0, nR = 0;
  return points.map((p) => {
    if (p.sasaran != null) { sumS += p.sasaran; nS++; }
    if (p.realisasi != null) { sumR += p.realisasi; nR++; }
    let sasaranSd: number | null, realisasiSd: number | null;
    if (agregasi === "posisi_akhir") { sasaranSd = p.sasaran; realisasiSd = p.realisasi; }
    else if (agregasi === "kumulatif") { sasaranSd = nS ? sumS : null; realisasiSd = nR ? sumR : null; }
    else { sasaranSd = nS ? sumS / nS : null; realisasiSd = nR ? sumR / nR : null; }
    let capaian: number | null = null;
    if (sasaranSd != null && realisasiSd != null) {
      capaian = polaritas === "MIN"
        ? (realisasiSd !== 0 ? (sasaranSd / realisasiSd) * 100 : null)
        : (sasaranSd !== 0 ? (realisasiSd / sasaranSd) * 100 : null);
    }
    return { sasaranSd, realisasiSd, capaian };
  });
}

/** Tabel target vs realisasi per bulan + gap + capaian s.d. sesuai agregasi. */
function TrendTable({ points, satuan, polaritas, agregasi }: {
  points: { label: string; sasaran: number | null; realisasi: number | null }[];
  satuan: string | null; polaritas: string | null; agregasi: KpiAgregasi;
}) {
  const unit = satuan ? ` ${satuan}` : "";
  const isMin = polaritas === "MIN";
  const sd = computeSD(points, agregasi, polaritas);
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)]">
            <th className="pb-1.5 pr-2">Bulan</th>
            <th className="pb-1.5 px-2 text-right">Sasaran</th>
            <th className="pb-1.5 px-2 text-right">Realisasi</th>
            <th className="pb-1.5 px-2 text-right">Gap</th>
            <th className="pb-1.5 pl-2 text-right" title={`Capaian sampai dengan (${AGG_LABEL[agregasi]})`}>Capaian s.d.</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => {
            const gap = p.sasaran != null && p.realisasi != null ? p.realisasi - p.sasaran : null;
            // gap "baik": MAX → realisasi ≥ sasaran; MIN → realisasi ≤ sasaran
            const good = gap == null ? null : isMin ? gap <= 0 : gap >= 0;
            const gapColor = good == null ? "text-[var(--muted)]" : good ? "text-emerald-500" : "text-red-500";
            const cap = sd[i].capaian;
            const capColor = cap == null ? "text-[var(--muted)]" : cap >= 100 ? "text-emerald-500" : cap >= 90 ? "text-amber-500" : "text-red-500";
            const capTitle = sd[i].sasaranSd != null && sd[i].realisasiSd != null
              ? `Sasaran s.d.: ${fmtNum(sd[i].sasaranSd!)}${unit} · Realisasi s.d.: ${fmtNum(sd[i].realisasiSd!)}${unit}`
              : undefined;
            return (
              <tr key={i} className="border-b border-[var(--border)] last:border-0">
                <td className="py-1.5 pr-2 text-[var(--foreground)]">{p.label}</td>
                <td className="py-1.5 px-2 text-right nums text-[var(--muted)]">{p.sasaran != null ? `${fmtNum(p.sasaran)}${unit}` : "—"}</td>
                <td className="py-1.5 px-2 text-right nums text-[var(--foreground)]">{p.realisasi != null ? `${fmtNum(p.realisasi)}${unit}` : "—"}</td>
                <td className={cn("py-1.5 px-2 text-right nums font-medium", gapColor)}>
                  {gap != null ? `${gap > 0 ? "+" : ""}${fmtNum(gap)}${unit}` : "—"}
                </td>
                <td className={cn("py-1.5 pl-2 text-right nums font-semibold", capColor)} title={capTitle}>
                  {cap != null ? `${fmtNum(cap)}%` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Line chart SVG ringan (tanpa dependency). Dua seri: sasaran & realisasi. */
function TrendChart({ points, satuan }: {
  points: { label: string; sasaran: number | null; realisasi: number | null }[];
  satuan: string | null;
}) {
  const W = 640, H = 260, padL = 52, padR = 16, padT = 16, padB = 40;
  const iw = W - padL - padR, ih = H - padT - padB;

  const vals = points.flatMap((p) => [p.sasaran, p.realisasi]).filter((v): v is number => v != null);
  if (points.length === 0 || vals.length === 0) {
    return <div className="text-sm text-[var(--muted)] py-12 text-center border border-dashed border-[var(--border)] rounded-lg">Tidak ada nilai untuk KPI ini.</div>;
  }

  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { const d = Math.abs(min) || 1; min -= d * 0.5; max += d * 0.5; }
  else { const pad = (max - min) * 0.1; min -= pad; max += pad; }

  const n = points.length;
  const x = (i: number) => padL + (n === 1 ? iw / 2 : (iw * i) / (n - 1));
  const y = (v: number) => padT + ih - ((v - min) / (max - min)) * ih;

  // segmen polyline yang memutus di titik null
  const segs = (key: "sasaran" | "realisasi") => {
    const out: string[][] = []; let cur: string[] = [];
    points.forEach((p, i) => {
      const v = p[key];
      if (v == null) { if (cur.length) { out.push(cur); cur = []; } }
      else cur.push(`${x(i)},${y(v)}`);
    });
    if (cur.length) out.push(cur);
    return out;
  };

  const yTicks = 4;
  const gridY = Array.from({ length: yTicks + 1 }, (_, i) => min + ((max - min) * i) / yTicks);
  // hindari label sumbu-X berdesakan bila titik banyak
  const step = Math.ceil(n / 12);

  const series: { key: "sasaran" | "realisasi"; color: string; r: number }[] = [
    { key: "sasaran", color: "#94a3b8", r: 2.5 },
    { key: "realisasi", color: "#3b82f6", r: 3 },
  ];

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[480px]" style={{ height: "auto" }} role="img" aria-label="Grafik tren sasaran dan realisasi">
        {/* gridlines + label sumbu Y */}
        {gridY.map((gv, i) => {
          const gy = y(gv);
          return (
            <g key={i}>
              <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="var(--border)" strokeWidth={1} />
              <text x={padL - 8} y={gy + 3.5} textAnchor="end" fontSize={10} fill="var(--muted)">{fmtNum(gv)}</text>
            </g>
          );
        })}
        {/* label sumbu X */}
        {points.map((p, i) => (i % step === 0 || i === n - 1) ? (
          <text key={i} x={x(i)} y={H - padB + 16} textAnchor="middle" fontSize={10} fill="var(--muted)">{p.label}</text>
        ) : null)}
        {satuan && <text x={padL - 8} y={padT - 4} textAnchor="end" fontSize={9} fill="var(--muted)">{satuan}</text>}

        {/* garis + titik per seri */}
        {series.map((s) => (
          <g key={s.key}>
            {segs(s.key).map((seg, si) => (
              <polyline key={si} points={seg.join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {points.map((p, i) => {
              const v = p[s.key];
              return v == null ? null : (
                <circle key={i} cx={x(i)} cy={y(v)} r={s.r} fill={s.color}>
                  <title>{`${p.label} · ${s.key === "sasaran" ? "Sasaran" : "Realisasi"}: ${fmtNum(v)}${satuan ? ` ${satuan}` : ""}`}</title>
                </circle>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}
