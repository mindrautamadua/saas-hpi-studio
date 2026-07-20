"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, ChevronRight, ChevronLeft, ChevronDown,
  Crosshair, BookOpen, Workflow, Lightbulb, Rocket, Users, UsersRound, Building2, Network, Database, ScrollText, Library, BrainCircuit, Coins, Trophy,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "./SidebarContext";
import { useAuth } from "./AuthContext";
import { useTheme } from "./ThemeContext";

type NavItem = { href: string; icon: LucideIcon; label: string; flag?: string };
type NavGroup = { label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/", icon: LayoutDashboard, label: "Beranda" }],
  },
  {
    label: "Kinerja Korporat",
    items: [
      { href: "/corporate", icon: Building2, label: "Ringkasan Korporat" },
      { href: "/corporate/insight", icon: BrainCircuit, label: "Executive AI Insight" },
      { href: "/outcome", icon: Trophy, label: "Portofolio Hasil" },
    ],
  },
  {
    label: "Diagnostic Engine",
    items: [
      { href: "/rca", icon: Crosshair, label: "Root Cause Analysis (BEM)" },
      { href: "/solution-selection", icon: Lightbulb, label: "Solution Selection" },
      { href: "/implementation", icon: Rocket, label: "Implementation & Evaluation" },
      { href: "/cost-impact", icon: Coins, label: "Cost-Impact Analysis" },
    ],
  },
  {
    label: "Monitoring",
    items: [
      { href: "/kpi-review", icon: Users, label: "Review KPI per Orang" },
    ],
  },
  {
    label: "Library",
    items: [
      { href: "/knowledge-base", icon: BookOpen, label: "BEM Knowledge Base" },
      { href: "/framework", icon: Workflow, label: "Methodology Framework" },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebar();
  const { isSuperAdmin, activeCompany } = useAuth();
  const { theme } = useTheme();
  const isLight = theme === "light";

  // Grup admin hanya untuk owner/admin perusahaan atau super-admin.
  const canManage = isSuperAdmin || activeCompany?.role === "owner" || activeCompany?.role === "admin";
  // Data Pegawai & KPI juga terbuka untuk consultant anggota entitas (kelola penuh).
  const canData = canManage || activeCompany?.role === "consultant";
  const adminItems: NavItem[] = [];
  if (canManage) adminItems.push({ href: "/admin/team", icon: UsersRound, label: "Manajemen Tim" });
  if (canManage) adminItems.push({ href: "/admin/org-units", icon: Network, label: "Struktur Organisasi" });
  if (canData) adminItems.push({ href: "/admin/data", icon: Database, label: "Data Pegawai & KPI" });
  if (canManage) adminItems.push({ href: "/admin/kpi-library", icon: Library, label: "Master Library KPI" });
  if (canManage) adminItems.push({ href: "/admin/audit", icon: ScrollText, label: "Audit Log" });
  if (isSuperAdmin) adminItems.push({ href: "/admin/companies", icon: Building2, label: "Manajemen Perusahaan" });
  const navGroups: NavGroup[] = adminItems.length
    ? [...NAV_GROUPS, { label: "Administrasi", items: adminItems }]
    : NAV_GROUPS;

  const activeHref = (() => {
    let best = "";
    for (const g of navGroups) {
      for (const it of g.items) {
        const matches =
          it.href === "/" ? pathname === "/" : pathname === it.href || pathname.startsWith(it.href + "/");
        if (matches && it.href.length > best.length) best = it.href;
      }
    }
    return best;
  })();

  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV_GROUPS.map((g) => [g.label, true]))
  );

  function toggleGroup(label: string) {
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  return (
    <>
      {/* Floating edge toggle */}
      <motion.button
        initial={false}
        animate={{ left: collapsed ? 60 : 260 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        onClick={toggle}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="fixed top-6 z-40 -translate-x-1/2 flex items-center justify-center
                   w-6 h-6 rounded-full bg-[var(--bg-card)] border border-[var(--border-md)]
                   text-[var(--muted)] shadow-md shadow-black/20
                   hover:text-[var(--primary)] hover:border-[var(--primary)]/50 hover:bg-[var(--bg-card2)]
                   cursor-pointer transition-colors duration-200"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </motion.button>

      <motion.aside
        initial={{ x: -260 }}
        animate={{ x: 0, width: collapsed ? 60 : 260 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="fixed left-0 top-0 h-full flex flex-col z-30 overflow-hidden
                   bg-[var(--bg-card)] border-r border-[var(--border)]"
      >
        {/* Aurora gradient mesh — senada background aplikasi & login */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className={cn("absolute -top-16 -left-10 h-52 w-52 rounded-full blur-[70px]", isLight ? "bg-blue-400/25" : "bg-blue-600/20")} />
          <div className={cn("absolute top-1/3 -right-14 h-56 w-56 rounded-full blur-[80px]", isLight ? "bg-indigo-400/22" : "bg-indigo-600/18")} />
          <div className={cn("absolute bottom-16 left-1/4 h-52 w-52 rounded-full blur-[80px]", isLight ? "bg-violet-400/20" : "bg-violet-600/15")} />
        </div>

        {/* Brand */}
        <div
          className={cn(
            "relative z-10 flex items-center border-b border-[var(--border)] shrink-0 transition-all duration-300",
            collapsed ? "justify-center px-0 py-[18px]" : "gap-3 px-5 py-[18px]"
          )}
        >
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-black/20 shrink-0 text-white font-bold text-sm">
            HPI
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[var(--foreground)] text-[15px] leading-tight tracking-tight whitespace-nowrap">
                HPI<span className="text-blue-400"> Studio</span>
              </div>
              <div className="text-[10px] text-[var(--muted)] font-medium uppercase tracking-wider mt-0.5 whitespace-nowrap">
                Performance Consultant
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav
          data-tour="nav"
          className={cn(
            "relative z-10 flex-1 py-4 overflow-y-auto overflow-x-hidden space-y-4",
            collapsed ? "px-0" : "px-3"
          )}
        >
          {navGroups.map((group) => (
            <div key={group.label} data-tour={`group-${group.label}`}>
              {!collapsed && (
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="group/hdr flex w-full items-center justify-between px-3 mb-2 cursor-pointer"
                >
                  <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider whitespace-nowrap group-hover/hdr:text-[var(--foreground)] transition-colors">
                    {group.label}
                  </p>
                  <ChevronDown
                    className={cn(
                      "w-3 h-3 text-[var(--muted)] group-hover/hdr:text-[var(--foreground)] transition-transform duration-200",
                      !(expanded[group.label] ?? true) && "-rotate-90"
                    )}
                  />
                </button>
              )}

              {collapsed && <div className="mx-auto w-6 border-t border-[var(--border)] mb-3" />}

              <AnimatePresence initial={false}>
                {(collapsed || (expanded[group.label] ?? true)) && (
                  <motion.div
                    initial={collapsed ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={collapsed ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className={cn("space-y-0.5", collapsed && "flex flex-col items-center")}>
                      {group.items.map(({ href, icon: Icon, label }) => {
                        const active = href === activeHref;
                        return (
                          <Link
                            key={href}
                            href={href}
                            title={collapsed ? label : undefined}
                            className={cn(
                              "group flex items-center gap-3 rounded-lg text-sm font-medium cursor-pointer transition-colors duration-200",
                              collapsed ? "w-10 h-10 justify-center px-0" : "px-3 py-2.5",
                              active
                                ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] border border-transparent"
                            )}
                          >
                            <span className="relative shrink-0">
                              <Icon
                                className={cn(
                                  "w-4 h-4 transition-colors",
                                  active ? "text-blue-400" : "text-[var(--muted)] group-hover:text-[var(--foreground)]"
                                )}
                              />
                            </span>
                            {!collapsed && (
                              <>
                                <span className="flex-1 truncate">{label}</span>
                                {active && <ChevronRight className="w-3 h-3 text-blue-400 shrink-0" />}
                              </>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </nav>
      </motion.aside>
    </>
  );
}
