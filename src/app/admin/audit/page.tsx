"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  ScrollText, ShieldAlert, Building2, Trash2, Pencil, Plus, Upload, UserPlus, Users, RefreshCw,
} from "lucide-react";
import { Card, PagePurpose, SkeletonList } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthContext";
import { listAuditLogs, type AuditLog } from "@/lib/data";

/** Ikon + warna per jenis aksi. */
function actionMeta(action: string): { icon: typeof Plus; cls: string } {
  if (action.endsWith(".delete") || action.endsWith(".remove")) return { icon: Trash2, cls: "text-red-400 bg-red-500/10 border-red-500/20" };
  if (action.endsWith(".create") || action.endsWith(".add")) return { icon: Plus, cls: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" };
  if (action.endsWith(".import")) return { icon: Upload, cls: "text-blue-400 bg-blue-500/10 border-blue-500/20" };
  if (action.includes("user")) return { icon: UserPlus, cls: "text-violet-400 bg-violet-500/10 border-violet-500/20" };
  if (action.endsWith(".role") || action.endsWith(".update")) return { icon: Pencil, cls: "text-amber-400 bg-amber-500/10 border-amber-500/20" };
  return { icon: Users, cls: "text-[var(--muted)] bg-[var(--bg-card2)] border-[var(--border)]" };
}

export default function AuditPage() {
  const { activeCompany, isSuperAdmin } = useAuth();
  const canManage = isSuperAdmin || activeCompany?.role === "owner" || activeCompany?.role === "admin";
  const [logs, setLogs] = useState<AuditLog[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<"active" | "all">("active");

  const load = useCallback(() => {
    if (!canManage) return;
    setLogs(null); setError(null);
    // super-admin bisa lihat semua atau company aktif; lainnya selalu company aktif.
    const companyId = isSuperAdmin && scope === "all" ? undefined : activeCompany?.id;
    listAuditLogs(companyId).then(setLogs).catch((e) => { setError(e.message); setLogs([]); });
  }, [canManage, isSuperAdmin, scope, activeCompany?.id]);

  useEffect(() => { load(); }, [load]);

  if (!canManage) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Akses ditolak</p>
          <p className="text-xs text-[var(--muted)] mt-1">Audit log hanya untuk owner/admin perusahaan atau super-admin.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1000px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <ScrollText className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-[var(--foreground)]">Audit Log</h2>
            <p className="text-sm text-[var(--muted)] flex items-center gap-1.5 truncate">
              <Building2 className="w-3.5 h-3.5 shrink-0" /> {isSuperAdmin && scope === "all" ? "Semua perusahaan" : (activeCompany?.nama ?? "—")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <div className="flex rounded-lg border border-[var(--border-md)] overflow-hidden text-xs">
                {[{ k: "active" as const, l: "Perusahaan aktif" }, { k: "all" as const, l: "Semua" }].map((t) => (
                  <button key={t.k} onClick={() => setScope(t.k)} className={cn("px-3 py-1.5 cursor-pointer transition-colors duration-200 font-semibold", scope === t.k ? "bg-blue-500/10 text-blue-400" : "text-[var(--muted)] hover:text-[var(--foreground)]")}>{t.l}</button>
                ))}
              </div>
            )}
            <button onClick={load} title="Muat ulang" className="p-2 rounded-lg border border-[var(--border-md)] text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors duration-200"><RefreshCw className="w-4 h-4" /></button>
          </div>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Merekam jejak seluruh aksi administratif (buat/ubah/hapus perusahaan, anggota, user, pegawai & KPI)."
          tujuan="Akuntabilitas & telusur: mengetahui siapa melakukan perubahan apa dan kapan."
        />

        {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

        {logs === null ? (
          <SkeletonList rows={5} />
        ) : logs.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">Belum ada aktivitas tercatat.</Card>
        ) : (
          <div className="space-y-1.5">
            {logs.map((log) => {
              const m = actionMeta(log.action);
              const Icon = m.icon;
              return (
                <Card key={log.id} className="p-3 flex items-start gap-3">
                  <div className={cn("w-8 h-8 rounded-lg border flex items-center justify-center shrink-0", m.cls)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[var(--foreground)] leading-snug">{log.summary}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap text-[11px] text-[var(--muted)]">
                      <span className="font-mono">{log.action}</span>
                      <span>·</span>
                      <span>{log.actor_name ?? "—"}</span>
                    </div>
                  </div>
                  <time className="text-[11px] text-[var(--muted)] shrink-0 nums" dateTime={log.created_at}>
                    {new Date(log.created_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                  </time>
                </Card>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
