"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Building2, Loader2, Plus, Trash2, ShieldAlert, Users, FolderKanban, Check, X, Pencil, Flame, AlertTriangle } from "lucide-react";
import { Card, PagePurpose, SectionLabel, Pill, SkeletonList } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthContext";
import {
  listCompaniesAdmin, createCompany, updateCompany, deleteCompany, purgeCompany, type BpcCompany,
} from "@/lib/data";

export default function CompaniesPage() {
  const { isSuperAdmin } = useAuth();
  const [companies, setCompanies] = useState<BpcCompany[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [nama, setNama] = useState("");
  const [kode, setKode] = useState("");
  const [singkatan, setSingkatan] = useState("");

  const [editId, setEditId] = useState<string | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editKode, setEditKode] = useState("");
  const [editSingkatan, setEditSingkatan] = useState("");

  const [purgeTarget, setPurgeTarget] = useState<BpcCompany | null>(null);
  const [purgeInput, setPurgeInput] = useState("");
  const [purging, setPurging] = useState(false);

  const load = useCallback(() => {
    if (!isSuperAdmin) return;
    setCompanies(null); setError(null);
    listCompaniesAdmin().then(setCompanies).catch((e) => { setError(e.message); setCompanies([]); });
  }, [isSuperAdmin]);

  useEffect(() => { load(); }, [load]);

  async function handleCreate() {
    setBusy(true); setError(null);
    try {
      await createCompany({ nama: nama.trim(), kode: kode.trim() || undefined, singkatan: singkatan.trim() || undefined });
      setNama(""); setKode(""); setSingkatan(""); load();
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
    finally { setBusy(false); }
  }

  function startEdit(c: BpcCompany) {
    setEditId(c.id); setEditNama(c.nama); setEditKode(c.kode ?? ""); setEditSingkatan(c.singkatan ?? "");
  }

  async function saveEdit(c: BpcCompany) {
    setError(null);
    try {
      await updateCompany(c.id, { nama: editNama.trim(), kode: editKode.trim(), singkatan: editSingkatan.trim() });
      setEditId(null); load();
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
  }

  async function toggleActive(c: BpcCompany) {
    setError(null);
    setCompanies((prev) => prev?.map((x) => x.id === c.id ? { ...x, status_aktif: !x.status_aktif } : x) ?? prev);
    try { await updateCompany(c.id, { status_aktif: !c.status_aktif }); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); load(); }
  }

  async function handleDelete(c: BpcCompany) {
    if (!confirm(`Hapus perusahaan "${c.nama}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    setError(null);
    try { await deleteCompany(c.id); setCompanies((prev) => prev?.filter((x) => x.id !== c.id) ?? prev); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
  }

  async function handlePurge() {
    if (!purgeTarget) return;
    setPurging(true); setError(null);
    try {
      await purgeCompany(purgeTarget.id, purgeInput.trim());
      setCompanies((prev) => prev?.filter((x) => x.id !== purgeTarget.id) ?? prev);
      setPurgeTarget(null); setPurgeInput("");
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
    finally { setPurging(false); }
  }

  if (!isSuperAdmin) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Akses ditolak</p>
          <p className="text-xs text-[var(--muted)] mt-1">Manajemen perusahaan hanya untuk super-admin platform.</p>
        </Card>
      </div>
    );
  }

  const inputCls = "bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]";

  return (
    <div className="p-6 max-w-[1000px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--foreground)]">Manajemen Perusahaan</h2>
            <p className="text-sm text-[var(--muted)]">Registry perusahaan milik HPI Studio — mandiri dari IHCMIS.</p>
          </div>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Mengelola daftar perusahaan (tenant) yang menggunakan platform HPI Studio secara mandiri."
          tujuan="Menambah, mengubah, menonaktifkan, dan menghapus perusahaan; setiap perusahaan menjadi ruang data terisolasi."
        />

        {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

        {/* Buat perusahaan */}
        <Card className="p-4 mb-5">
          <SectionLabel>Tambah Perusahaan</SectionLabel>
          <div className="grid sm:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] text-[var(--muted)]">Nama Perusahaan</span>
              <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. PT Sejahtera Abadi" className={inputCls} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Kode</span>
              <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="opsional" className={inputCls} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Singkatan</span>
              <input value={singkatan} onChange={(e) => setSingkatan(e.target.value)} placeholder="opsional" className={inputCls} />
            </label>
          </div>
          <div className="flex justify-end mt-3">
            <button
              onClick={handleCreate}
              disabled={busy || !nama.trim()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Buat Perusahaan
            </button>
          </div>
        </Card>

        {/* Daftar */}
        <SectionLabel>Daftar Perusahaan</SectionLabel>
        {companies === null ? (
          <SkeletonList rows={4} />
        ) : companies.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">Belum ada perusahaan.</Card>
        ) : (
          <div className="space-y-2">
            {companies.map((c) => (
              <Card key={c.id} className={cn("p-3.5", !c.status_aktif && "opacity-60")}>
                {editId === c.id ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="flex flex-col gap-1 flex-1 min-w-[180px]">
                      <span className="text-[10px] text-[var(--muted)]">Nama</span>
                      <input value={editNama} onChange={(e) => setEditNama(e.target.value)} className={inputCls} />
                    </label>
                    <label className="flex flex-col gap-1 w-24">
                      <span className="text-[10px] text-[var(--muted)]">Kode</span>
                      <input value={editKode} onChange={(e) => setEditKode(e.target.value)} className={inputCls} />
                    </label>
                    <label className="flex flex-col gap-1 w-24">
                      <span className="text-[10px] text-[var(--muted)]">Singkatan</span>
                      <input value={editSingkatan} onChange={(e) => setEditSingkatan(e.target.value)} className={inputCls} />
                    </label>
                    <button onClick={() => saveEdit(c)} disabled={!editNama.trim()} className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-60"><Check className="w-3.5 h-3.5" /> Simpan</button>
                    <button onClick={() => setEditId(null)} className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors duration-200"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[var(--bg-card2)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[11px] font-bold text-[var(--muted)] uppercase">
                      {(c.singkatan || c.nama).charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-[var(--foreground)] truncate">{c.nama}</p>
                        {c.kode && <span className="text-[10px] font-mono text-[var(--muted)] bg-[var(--bg-card2)] border border-[var(--border)] rounded px-1.5 py-0.5">{c.kode}</span>}
                        {!c.status_aktif && <Pill className="bg-red-500/10 border-red-500/20 text-red-400">Nonaktif</Pill>}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[var(--muted)] mt-0.5">
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {c.member_count} anggota</span>
                        <span className="flex items-center gap-1"><FolderKanban className="w-3 h-3" /> {c.engagement_count} engagement</span>
                      </div>
                    </div>
                    <button onClick={() => toggleActive(c)} title={c.status_aktif ? "Nonaktifkan" : "Aktifkan"} className={cn("px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors duration-200", c.status_aktif ? "border-[var(--border-md)] text-[var(--muted)] hover:text-[var(--foreground)]" : "border-emerald-500/30 text-emerald-400 bg-emerald-500/5")}>
                      {c.status_aktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button onClick={() => startEdit(c)} title="Edit" className="p-2 rounded-lg text-[var(--muted)] hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer transition-colors duration-200"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(c)} title="Hapus (bila tanpa engagement)" className="p-2 rounded-lg text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors duration-200"><Trash2 className="w-4 h-4" /></button>
                    <button onClick={() => { setPurgeTarget(c); setPurgeInput(""); }} title="Hapus permanen SEMUA data (purge)" className="p-2 rounded-lg text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors duration-200"><Flame className="w-4 h-4" /></button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Modal purge — konfirmasi ketik nama */}
        {purgeTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
            <Card className="w-full max-w-md p-5 shadow-elevated">
              <div className="flex items-center gap-2 text-red-400 mb-2">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-base font-bold">Hapus Permanen Semua Data</h3>
              </div>
              <p className="text-sm text-[var(--foreground)] leading-relaxed">
                Ini akan <span className="font-semibold text-red-400">menghapus permanen</span> seluruh data perusahaan
                <span className="font-semibold"> &ldquo;{purgeTarget.nama}&rdquo;</span>: engagement, solusi, RCA, pegawai, KPI, review, keanggotaan, dan log audit. Tidak bisa dibatalkan.
              </p>
              <p className="text-[11px] text-[var(--muted)] mt-3 mb-1">Ketik nama perusahaan untuk konfirmasi:</p>
              <input
                value={purgeInput} onChange={(e) => setPurgeInput(e.target.value)} placeholder={purgeTarget.nama}
                className="w-full bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-red-500 transition-colors duration-200"
              />
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => { setPurgeTarget(null); setPurgeInput(""); }} className="px-4 py-2 rounded-lg border border-[var(--border-md)] text-[var(--foreground)] text-sm font-semibold cursor-pointer hover:bg-[var(--bg-card2)] transition-colors duration-200">Batal</button>
                <button
                  onClick={handlePurge}
                  disabled={purging || purgeInput.trim() !== purgeTarget.nama}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {purging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />} Hapus Permanen
                </button>
              </div>
            </Card>
          </div>
        )}
      </motion.div>
    </div>
  );
}
