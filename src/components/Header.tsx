"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sun, Moon, ChevronDown, LogOut, User, Building2, Check, HelpCircle } from "lucide-react";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./AuthContext";
import { OPEN_JOURNEY_EVENT } from "./JourneyGuide";
import { cn } from "@/lib/utils";

const COMPANY_ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Administrator",
  consultant: "Konsultan",
  viewer: "Viewer",
};

const PAGE_TITLES: Record<string, { title: string; desc: string }> = {
  "/": { title: "Dashboard", desc: "Ringkasan engagement & diagnosa performa" },
  "/rca": {
    title: "Root Cause Analysis (BEM)",
    desc: "Influence/Cause Analysis — diagnosa akar masalah via 6 faktor Behavior Engineering Model",
  },
  "/engagements": { title: "Engagements", desc: "Daftar proyek perbaikan performa (engagement consultant)" },
  "/solution-selection": {
    title: "Solution Selection",
    desc: "Seleksi & kustomisasi solusi optimal — scoring matrix, quadrant, dan 5W1H",
  },
  "/knowledge-base": {
    title: "BEM Knowledge Base",
    desc: "Referensi 6 faktor: pertanyaan diagnostik, root cause tipikal & solusi generik/spesifik",
  },
  "/framework": {
    title: "Methodology Framework",
    desc: "Alur Business Performance Improvement & Evaluation — 6 fase",
  },
  "/kpi-review": {
    title: "Review KPI per Orang",
    desc: "Monitoring capaian KPI tiap pegawai & review kinerja berbantuan AI",
  },
  "/admin/team": {
    title: "Manajemen Tim",
    desc: "Kelola anggota perusahaan & peran akses (owner/admin/consultant/viewer)",
  },
  "/admin/companies": {
    title: "Manajemen Perusahaan",
    desc: "Registry perusahaan (tenant) milik HPI Studio — mandiri dari IHCMIS",
  },
  "/admin/data": {
    title: "Data Pegawai & KPI",
    desc: "Kelola pegawai & capaian KPI milik perusahaan (sumber data HPI Studio)",
  },
  "/admin/audit": {
    title: "Audit Log",
    desc: "Jejak aksi administratif — akuntabilitas & telusur perubahan",
  },
};

function matchTitle(pathname: string) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  // longest-prefix match for nested routes (e.g. /rca/123)
  let best = PAGE_TITLES["/"];
  let bestLen = 0;
  for (const [href, cfg] of Object.entries(PAGE_TITLES)) {
    if (href === "/") continue;
    if (pathname.startsWith(href) && href.length > bestLen) {
      best = cfg;
      bestLen = href.length;
    }
  }
  return best;
}

export function Header() {
  const pathname = usePathname();
  const page = matchTitle(pathname);
  const { theme, toggleTheme } = useTheme();
  const { user, logout, companies, activeCompany, setActiveCompany } = useAuth();
  const [open, setOpen] = useState(false);
  const [coOpen, setCoOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const coRef = useRef<HTMLDivElement>(null);

  const displayName = user?.nama || user?.username || "—";
  // Peran yang ditampilkan = peran keanggotaan di perusahaan aktif (multi-tenant),
  // bukan peran platform global. Fallback ke peran global bila belum ada company aktif.
  const roleLabel = activeCompany
    ? COMPANY_ROLE_LABELS[activeCompany.role] ?? "Viewer"
    : user?.role === "admin"
    ? "Administrator"
    : "Viewer";

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
      if (coRef.current && !coRef.current.contains(e.target as Node)) setCoOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header
      className="h-16 flex items-center justify-between px-6 gap-4
                 bg-[var(--background)]/90 backdrop-blur-md
                 border-b border-[var(--border)] sticky top-0 z-20"
    >
      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-semibold text-[var(--foreground)] leading-tight">{page.title}</h1>
        <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{page.desc}</p>
      </div>

      <div className="flex items-center gap-2">
        {/* Company switcher — perusahaan aktif (tenant). Hanya dropdown bila >1. */}
        {activeCompany && (
          <div ref={coRef} className="relative">
            <button
              onClick={() => companies.length > 1 && setCoOpen((v) => !v)}
              aria-haspopup={companies.length > 1 ? "menu" : undefined}
              aria-expanded={companies.length > 1 ? coOpen : undefined}
              title={activeCompany.nama}
              className={cn(
                "flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card2)] transition-colors duration-200",
                companies.length > 1 ? "cursor-pointer hover:border-[var(--border-md)]" : "cursor-default"
              )}
            >
              <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="hidden sm:block text-[11px] font-semibold text-[var(--foreground)] max-w-[160px] truncate">{activeCompany.nama}</span>
              {companies.length > 1 && <ChevronDown className="w-3 h-3 text-[var(--muted)] shrink-0" />}
            </button>
            {coOpen && companies.length > 1 && (
              <div className="absolute right-0 mt-2 w-64 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-elevated z-50 overflow-hidden">
                <div className="px-3 py-2 border-b border-[var(--border)] text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">Pilih Perusahaan</div>
                <div className="p-1.5 max-h-72 overflow-y-auto">
                  {companies.map((c) => {
                    const active = c.id === activeCompany.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => { setCoOpen(false); if (!active) setActiveCompany(c.id); }}
                        className={cn(
                          "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] cursor-pointer transition-colors duration-200 text-left",
                          active ? "bg-blue-500/10 text-blue-400" : "text-[var(--foreground)] hover:bg-[var(--bg-card2)]"
                        )}
                      >
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="flex-1 min-w-0 truncate">{c.nama}</span>
                        <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] shrink-0">{c.role}</span>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
        <button
          data-tour="help-btn"
          onClick={() => window.dispatchEvent(new Event(OPEN_JOURNEY_EVENT))}
          aria-label="Buka panduan aplikasi"
          title="Panduan aplikasi"
          className="p-2 text-[var(--muted)] hover:text-[var(--foreground)]
                     hover:bg-[var(--bg-card2)] rounded-lg cursor-pointer transition-colors duration-200"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
        <button
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="p-2 text-[var(--muted)] hover:text-[var(--foreground)]
                     hover:bg-[var(--bg-card2)] rounded-lg cursor-pointer transition-colors duration-200"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <div ref={ref} className="relative pl-3 ml-1 border-l border-[var(--border)]">
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu akun"
            aria-haspopup="menu"
            aria-expanded={open}
            className="flex items-center gap-2.5 cursor-pointer hover:bg-[var(--bg-card2)] p-2 rounded-lg transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 text-white text-xs font-semibold uppercase">
              {displayName !== "—" ? displayName.charAt(0) : <User className="w-3.5 h-3.5" />}
            </div>
            <div className="hidden md:block text-left max-w-[140px]">
              <p className="text-xs font-semibold text-[var(--foreground)] leading-tight truncate">{displayName}</p>
              <p className="text-[10px] text-[var(--muted)]">{roleLabel}</p>
            </div>
            <ChevronDown className="w-3 h-3 text-[var(--muted)] hidden md:block" />
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-56 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-elevated z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border)]">
                <p className="text-xs font-semibold text-[var(--foreground)] truncate">{displayName}</p>
                <p className="text-[10px] text-[var(--muted)] truncate">@{user?.username ?? "—"} · {roleLabel}</p>
              </div>
              <div className="p-1.5">
                <button
                  onClick={() => { setOpen(false); logout(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors duration-200"
                >
                  <LogOut className="w-3.5 h-3.5" /> Keluar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
