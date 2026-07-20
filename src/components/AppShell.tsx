"use client";

import { usePathname } from "next/navigation";
import { SidebarProvider, useSidebar } from "./SidebarContext";
import { ThemeProvider, useTheme } from "./ThemeContext";
import { AuthProvider } from "./AuthContext";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { JourneyGuide } from "./JourneyGuide";
import { cn } from "@/lib/utils";

/** Aurora gradient mesh statis di belakang konten — senada halaman login. */
function AuroraBackground() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className={cn("absolute -top-40 -left-24 h-[440px] w-[440px] rounded-full blur-[130px]", isLight ? "bg-blue-400/20" : "bg-blue-600/15")} />
      <div className={cn("absolute top-1/4 -right-32 h-[500px] w-[500px] rounded-full blur-[140px]", isLight ? "bg-indigo-400/18" : "bg-indigo-600/15")} />
      <div className={cn("absolute -bottom-44 left-1/3 h-[460px] w-[460px] rounded-full blur-[150px]", isLight ? "bg-violet-400/16" : "bg-violet-600/12")} />
      <div className={cn("absolute top-1/2 left-1/4 h-[360px] w-[360px] rounded-full blur-[130px]", isLight ? "bg-cyan-300/14" : "bg-cyan-500/10")} />
    </div>
  );
}

function ShellInner({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <div className="h-full flex overflow-hidden bg-[var(--background)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60]
                   focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2
                   focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten utama
      </a>
      <Sidebar />
      <div
        className={cn(
          "relative flex-1 flex flex-col min-w-0 transition-[margin] duration-300 ease-in-out",
          collapsed ? "ml-[60px]" : "ml-[260px]"
        )}
      >
        <AuroraBackground />
        <div className="relative z-10 flex flex-col min-h-0 flex-1">
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">{children}</main>
        </div>
        <JourneyGuide />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Halaman isian publik (/isian/*) & login tampil tanpa sidebar/header & tanpa gate auth.
  if (pathname?.startsWith("/isian") || pathname === "/login") {
    return <ThemeProvider>{children}</ThemeProvider>;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <SidebarProvider>
          <ShellInner>{children}</ShellInner>
        </SidebarProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
