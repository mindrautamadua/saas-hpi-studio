"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Users, Loader2, UserPlus, Trash2, ShieldAlert, Building2 } from "lucide-react";
import { Card, PagePurpose, SectionLabel, SkeletonList } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthContext";
import {
  listMembers, addMember, createMemberUser, updateMemberRole, removeMember,
  type CompanyMember, type CompanyMemberRole,
} from "@/lib/data";

const ROLES: { value: CompanyMemberRole; label: string; desc: string; detail: string }[] = [
  {
    value: "owner", label: "Owner", desc: "Kontrol penuh perusahaan",
    detail: "Pemilik akun. Semua akses Admin, plus kelola anggota & peran (termasuk mengangkat Admin).",
  },
  {
    value: "admin", label: "Admin", desc: "Kelola tim, data & konfigurasi",
    detail: "Kelola anggota, data pegawai & KPI, struktur organisasi, master library, dan audit log.",
  },
  {
    value: "consultant", label: "Consultant", desc: "Jalankan diagnosa & solusi",
    detail: "Buat engagement, kerjakan RCA/diagnosa, dan simpan review. Tanpa akses menu Admin.",
  },
  {
    value: "viewer", label: "Viewer", desc: "Akses baca-saja",
    detail: "Hanya melihat dashboard & data. Tidak bisa membuat engagement atau menyimpan review.",
  },
];

const ROLE_CLS: Record<CompanyMemberRole, string> = {
  owner: "text-violet-400",
  admin: "text-blue-400",
  consultant: "text-emerald-400",
  viewer: "text-[var(--muted)]",
};

export default function TeamPage() {
  const { activeCompany, isSuperAdmin, user } = useAuth();
  const canManage = isSuperAdmin || activeCompany?.role === "owner" || activeCompany?.role === "admin";
  const companyId = activeCompany?.id ?? "";

  const [members, setMembers] = useState<CompanyMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // form buat/undang
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [fUsername, setFUsername] = useState("");
  const [fNama, setFNama] = useState("");
  const [fPassword, setFPassword] = useState("");
  const [fRole, setFRole] = useState<CompanyMemberRole>("consultant");

  const load = useCallback(() => {
    if (!companyId || !canManage) return;
    setMembers(null); setError(null);
    listMembers(companyId).then(setMembers).catch((e) => { setError(e.message); setMembers([]); });
  }, [companyId, canManage]);

  useEffect(() => { load(); }, [load]);

  async function handleAdd() {
    if (!companyId) return;
    setBusy(true); setError(null);
    try {
      if (mode === "new") {
        await createMemberUser({ companyId, username: fUsername.trim(), nama: fNama.trim() || undefined, password: fPassword, role: fRole });
      } else {
        await addMember(companyId, fUsername.trim(), fRole);
      }
      setFUsername(""); setFNama(""); setFPassword(""); setFRole("consultant");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRole(m: CompanyMember, role: CompanyMemberRole) {
    setError(null);
    setMembers((prev) => prev?.map((x) => x.user_id === m.user_id ? { ...x, role } : x) ?? prev);
    try { await updateMemberRole(companyId, m.user_id, role); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); load(); }
  }

  async function handleRemove(m: CompanyMember) {
    if (!confirm(`Keluarkan ${m.nama ?? m.username} dari perusahaan ini?`)) return;
    setError(null);
    try { await removeMember(companyId, m.user_id); setMembers((prev) => prev?.filter((x) => x.user_id !== m.user_id) ?? prev); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
  }

  if (!canManage) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Akses ditolak</p>
          <p className="text-xs text-[var(--muted)] mt-1">Manajemen tim hanya untuk owner/admin perusahaan atau super-admin.</p>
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
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[var(--foreground)]">Manajemen Tim</h2>
            <p className="text-sm text-[var(--muted)] flex items-center gap-1.5 truncate">
              <Building2 className="w-3.5 h-3.5 shrink-0" /> {activeCompany?.nama ?? "—"}
            </p>
          </div>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Mengelola siapa saja yang dapat mengakses perusahaan ini dan peran (role) masing-masing."
          tujuan="Menambah/mengundang user, mengatur role akses (owner/admin/consultant/viewer), dan mencabut akses."
        />

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>
        )}

        {/* Tambah anggota */}
        <Card className="p-4 mb-5">
          <SectionLabel>Tambah Anggota</SectionLabel>
          <div className="flex gap-1.5 mb-3">
            {[
              { k: "new" as const, label: "Buat user baru" },
              { k: "existing" as const, label: "Undang user existing" },
            ].map((t) => (
              <button
                key={t.k}
                onClick={() => setMode(t.k)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors duration-200",
                  mode === t.k ? "bg-blue-500/10 border-blue-500/20 text-blue-400" : "bg-[var(--bg-card2)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Username</span>
              <input value={fUsername} onChange={(e) => setFUsername(e.target.value)} placeholder="mis. budi.santoso" className={inputCls} />
            </label>
            {mode === "new" && (
              <>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-[var(--muted)]">Nama</span>
                  <input value={fNama} onChange={(e) => setFNama(e.target.value)} placeholder="Nama lengkap" className={inputCls} />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-[var(--muted)]">Password</span>
                  <input value={fPassword} onChange={(e) => setFPassword(e.target.value)} type="password" placeholder="min. 6 karakter" className={inputCls} />
                </label>
              </>
            )}
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Role</span>
              <select value={fRole} onChange={(e) => setFRole(e.target.value as CompanyMemberRole)} className={cn(inputCls, "cursor-pointer")}>
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label} — {r.desc}</option>)}
              </select>
              <span className="text-[11px] text-[var(--muted)] mt-0.5 leading-snug">
                {ROLES.find((r) => r.value === fRole)?.detail}
              </span>
            </label>
          </div>

          {/* Penjelasan peran */}
          <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg-card2)] p-3 space-y-1.5">
            <p className="text-[11px] font-semibold text-[var(--muted)] uppercase tracking-wider">Perbedaan peran</p>
            {ROLES.map((r) => (
              <div key={r.value} className="flex gap-2 text-[11px] leading-snug">
                <span className={cn("font-semibold shrink-0 w-20", ROLE_CLS[r.value])}>{r.label}</span>
                <span className="text-[var(--muted)]">{r.detail}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-end mt-3">
            <button
              onClick={handleAdd}
              disabled={busy || !fUsername.trim() || (mode === "new" && fPassword.length < 6)}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              {mode === "new" ? "Buat & Tambahkan" : "Undang"}
            </button>
          </div>
        </Card>

        {/* Daftar anggota */}
        <SectionLabel>Anggota Perusahaan</SectionLabel>
        {members === null ? (
          <SkeletonList rows={4} />
        ) : members.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">Belum ada anggota.</Card>
        ) : (
          <div className="space-y-2">
            {members.map((m) => (
              <Card key={m.user_id} className="p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[var(--bg-card2)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[11px] font-bold text-[var(--muted)] uppercase">
                  {(m.nama ?? m.username).charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[var(--foreground)] truncate">{m.nama ?? m.username}</p>
                    {m.user_id === user?.id && <span className="text-[9px] uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded px-1.5 py-0.5">Anda</span>}
                    {!m.is_active && <span className="text-[9px] uppercase tracking-wider text-red-400">nonaktif</span>}
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate">@{m.username}</p>
                </div>
                <select
                  value={m.role}
                  onChange={(e) => handleRole(m, e.target.value as CompanyMemberRole)}
                  className={cn("bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors duration-200 outline-none focus:border-[var(--primary)]", ROLE_CLS[m.role])}
                >
                  {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
                <button
                  onClick={() => handleRemove(m)}
                  disabled={m.user_id === user?.id}
                  title={m.user_id === user?.id ? "Tidak bisa mengeluarkan diri sendiri" : "Keluarkan"}
                  className="p-2 rounded-lg text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </Card>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
