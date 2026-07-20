"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Network, Loader2, Plus, Trash2, ShieldAlert, Building2, Pencil, Check, X,
  CornerDownRight, Eye, EyeOff,
} from "lucide-react";
import { Card, PagePurpose, SectionLabel, SkeletonList } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthContext";
import {
  listOrgUnits, createOrgUnit, updateOrgUnit, deleteOrgUnit, listOrgUnitRollups,
  type OrgUnit, type OrgUnitRollup,
} from "@/lib/data";

interface TreeNode extends OrgUnit { children: TreeNode[] }

/** Rangkai list flat (urut path) menjadi pohon. */
function buildTree(units: OrgUnit[]): TreeNode[] {
  const byId = new Map<string, TreeNode>();
  for (const u of units) byId.set(u.id, { ...u, children: [] });
  const roots: TreeNode[] = [];
  for (const n of byId.values()) {
    const parent = n.parent_id ? byId.get(n.parent_id) : null;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  const sortRec = (arr: TreeNode[]) => {
    arr.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    arr.forEach((c) => sortRec(c.children));
  };
  sortRec(roots);
  // Ratakan kembali ke urutan pre-order (parent sebelum anak) untuk render flat.
  const flat: TreeNode[] = [];
  const walk = (arr: TreeNode[]) => arr.forEach((n) => { flat.push(n); walk(n.children); });
  walk(roots);
  return flat;
}

/** id + seluruh id keturunannya (untuk exclude di dropdown "pindah induk"). */
function descendantIds(units: OrgUnit[], id: string): Set<string> {
  const self = units.find((u) => u.id === id);
  const out = new Set<string>([id]);
  if (self) for (const u of units) if (u.path.startsWith(self.path + ".")) out.add(u.id);
  return out;
}

export default function OrgUnitsPage() {
  const { activeCompany, isSuperAdmin } = useAuth();
  const canManage = isSuperAdmin || activeCompany?.role === "owner" || activeCompany?.role === "admin";
  const companyId = activeCompany?.id ?? "";

  const [units, setUnits] = useState<OrgUnit[] | null>(null);
  const [rollups, setRollups] = useState<Map<string, OrgUnitRollup>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // form tambah
  const [fName, setFName] = useState("");
  const [fType, setFType] = useState("");
  const [fParent, setFParent] = useState<string>(""); // "" = root

  // rename inline
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const load = useCallback(() => {
    if (!companyId || !canManage) return;
    setUnits(null); setError(null);
    listOrgUnits(companyId).then(setUnits).catch((e) => { setError(e.message); setUnits([]); });
    // Roll-up performa (opsional — diam-diam bila gagal, tak memblok tampilan struktur).
    listOrgUnitRollups(companyId)
      .then((rs) => setRollups(new Map(rs.map((r) => [r.unit_id, r]))))
      .catch(() => setRollups(new Map()));
  }, [companyId, canManage]);

  useEffect(() => { load(); }, [load]);

  const tree = useMemo(() => (units ? buildTree(units) : []), [units]);

  async function handleCreate() {
    if (!companyId || !fName.trim()) return;
    setBusy(true); setError(null);
    try {
      await createOrgUnit({ companyId, name: fName.trim(), parentId: fParent || null, unitType: fType.trim() || undefined });
      setFName(""); setFType(""); setFParent("");
      load();
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
    finally { setBusy(false); }
  }

  async function handleRename(u: OrgUnit) {
    const name = editName.trim();
    if (!name || name === u.name) { setEditId(null); return; }
    setError(null);
    try { await updateOrgUnit(u.id, { companyId, name }); setEditId(null); load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
  }

  async function handleMove(u: OrgUnit, parentId: string) {
    setError(null);
    try { await updateOrgUnit(u.id, { companyId, parentId: parentId || null }); load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memindahkan."); }
  }

  async function handleToggleActive(u: OrgUnit) {
    setError(null);
    setUnits((prev) => prev?.map((x) => x.id === u.id ? { ...x, is_active: !x.is_active } : x) ?? prev);
    try { await updateOrgUnit(u.id, { companyId, isActive: !u.is_active }); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); load(); }
  }

  async function handleDelete(u: OrgUnit) {
    if (!confirm(`Hapus unit "${u.name}"?`)) return;
    setError(null);
    try { await deleteOrgUnit(u.id, companyId); load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal."); }
  }

  if (!canManage) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[var(--foreground)]">Akses ditolak</p>
          <p className="text-xs text-[var(--muted)] mt-1">Struktur organisasi hanya untuk owner/admin perusahaan atau super-admin.</p>
        </Card>
      </div>
    );
  }

  const inputCls = "bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] transition-colors duration-200 placeholder:text-[var(--muted)]";

  // opsi induk untuk form tambah (semua unit, urut path).
  const parentOptions = units ?? [];

  function renderNode(n: TreeNode) {
    const moveTargets = units ? units.filter((u) => !descendantIds(units, n.id).has(u.id)) : [];
    return (
      <div key={n.id} style={{ marginLeft: n.depth * 22 }}>
        <Card className={cn("p-2.5 flex items-center gap-2", !n.is_active && "opacity-55")}>
          {n.depth > 0 && <CornerDownRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />}

          <div className="min-w-0 flex-1">
            {editId === n.id ? (
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus value={editName} onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleRename(n); if (e.key === "Escape") setEditId(null); }}
                  className={cn(inputCls, "py-1 flex-1")}
                />
                <button onClick={() => handleRename(n)} className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"><Check className="w-4 h-4" /></button>
                <button onClick={() => setEditId(null)} className="p-1.5 rounded-lg text-[var(--muted)] hover:bg-[var(--bg-card2)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-[var(--foreground)] truncate">{n.name}</span>
                {n.unit_type && <span className="text-[9px] uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded px-1.5 py-0.5">{n.unit_type}</span>}
                {n.code && <span className="text-[10px] text-[var(--muted)] font-mono">{n.code}</span>}
                {!n.is_active && <span className="text-[9px] uppercase tracking-wider text-red-400">nonaktif</span>}
              </div>
            )}
          </div>

          {editId !== n.id && (() => {
            const r = rollups.get(n.id);
            const ach = r?.subtree_avg_achievement ?? null;
            const achCls = ach === null ? "" : ach >= 100 ? "text-emerald-400" : ach >= 80 ? "text-amber-400" : "text-red-400";
            return (
            <>
              {/* Roll-up: engagement subtree + rata-rata capaian */}
              {r && r.subtree_count > 0 && (
                <span className="hidden sm:flex items-center gap-2 text-[11px] text-[var(--muted)] shrink-0 mr-1"
                  title={`${r.subtree_count} engagement di unit ini + sub-unit${r.self_count ? ` (${r.self_count} langsung)` : ""}${ach !== null ? ` · rata-rata capaian ${ach}%` : ""}`}>
                  <span className="tabular-nums">{r.subtree_count} eng</span>
                  {ach !== null && <span className={cn("font-semibold tabular-nums", achCls)}>{ach}%</span>}
                </span>
              )}

              {/* Pindah induk */}
              <select
                value={n.parent_id ?? ""}
                onChange={(e) => handleMove(n, e.target.value)}
                title="Pindahkan ke induk lain"
                className="bg-[var(--bg-card2)] border border-[var(--border-md)] rounded-lg px-2 py-1.5 text-[11px] text-[var(--muted)] cursor-pointer outline-none focus:border-[var(--primary)] max-w-[150px]"
              >
                <option value="">— akar —</option>
                {moveTargets.map((u) => <option key={u.id} value={u.id}>{"·".repeat(u.depth)} {u.name}</option>)}
              </select>

              <button onClick={() => { setFParent(n.id); document.getElementById("add-unit-name")?.focus(); }}
                title="Tambah sub-unit" className="p-1.5 rounded-lg text-[var(--muted)] hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer transition-colors"><Plus className="w-4 h-4" /></button>
              <button onClick={() => { setEditId(n.id); setEditName(n.name); }}
                title="Ubah nama" className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => handleToggleActive(n)}
                title={n.is_active ? "Nonaktifkan" : "Aktifkan"} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-amber-400 hover:bg-amber-500/10 cursor-pointer transition-colors">
                {n.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => handleDelete(n)}
                title="Hapus" className="p-1.5 rounded-lg text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"><Trash2 className="w-4 h-4" /></button>
            </>
            );
          })()}
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1000px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Network className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[var(--foreground)]">Struktur Organisasi</h2>
            <p className="text-sm text-[var(--muted)] flex items-center gap-1.5 truncate">
              <Building2 className="w-3.5 h-3.5 shrink-0" /> {activeCompany?.nama ?? "—"}
            </p>
          </div>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Menyusun unit organisasi (divisi, departemen, tim) di dalam perusahaan ini sebagai hierarki."
          tujuan="Menambah unit & sub-unit, mengubah nama/jenis, memindahkan cabang, menonaktifkan, atau menghapus."
        />

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>
        )}

        {/* Tambah unit */}
        <Card className="p-4 mb-5">
          <SectionLabel>Tambah Unit</SectionLabel>
          <div className="grid sm:grid-cols-4 gap-3 mt-1">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] text-[var(--muted)]">Nama unit</span>
              <input id="add-unit-name" value={fName} onChange={(e) => setFName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
                placeholder="mis. Divisi Operasi" className={inputCls} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Jenis (opsional)</span>
              <input value={fType} onChange={(e) => setFType(e.target.value)} placeholder="divisi / dept / tim" className={inputCls} list="unit-types" />
              <datalist id="unit-types">
                <option value="divisi" /><option value="departemen" /><option value="tim" /><option value="seksi" />
              </datalist>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Induk</span>
              <select value={fParent} onChange={(e) => setFParent(e.target.value)} className={cn(inputCls, "cursor-pointer")}>
                <option value="">— akar (tanpa induk) —</option>
                {parentOptions.map((u) => <option key={u.id} value={u.id}>{"· ".repeat(u.depth)}{u.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-end mt-3">
            <button onClick={handleCreate} disabled={busy || !fName.trim()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Tambah
            </button>
          </div>
        </Card>

        {/* Pohon */}
        <SectionLabel>Hierarki Unit</SectionLabel>
        {units === null ? (
          <SkeletonList rows={5} />
        ) : units.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">Belum ada unit. Tambahkan unit pertama di atas.</Card>
        ) : (
          <div className="space-y-1.5">{tree.map(renderNode)}</div>
        )}
      </motion.div>
    </div>
  );
}
