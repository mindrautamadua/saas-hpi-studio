"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export type Role = "admin" | "viewer";
export interface AuthUser { id: string; username: string; nama: string | null; role: Role }
export type CompanyRole = "owner" | "admin" | "consultant" | "viewer";
export interface CompanyMembership { id: string; nama: string; role: CompanyRole }

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  companies: CompanyMembership[];
  activeCompany: CompanyMembership | null;
  setActiveCompany: (companyId: string) => Promise<void>;
  logout: () => Promise<void>;
  /** User sudah menyatakan paham panduan (user journey). */
  onboarded: boolean;
  markOnboarded: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null, isAdmin: false, isSuperAdmin: false, companies: [], activeCompany: null,
  setActiveCompany: async () => {}, logout: async () => {},
  onboarded: true, markOnboarded: async () => {},
});

/**
 * Gate aplikasi: validasi sesi via /api/auth/me. Selama loading tampil spinner;
 * bila tidak valid, redirect ke /login. Konten dirender hanya saat sesi terkonfirmasi.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [companies, setCompanies] = useState<CompanyMembership[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [onboarded, setOnboarded] = useState(true);
  const [status, setStatus] = useState<"loading" | "authed" | "unauthed">("loading");
  const router = useRouter();

  useEffect(() => {
    let canceled = false;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (canceled) return;
        if (d?.user) {
          setUser(d.user as AuthUser);
          setCompanies((d.companies ?? []) as CompanyMembership[]);
          setActiveId((d.activeCompanyId ?? null) as string | null);
          setIsSuperAdmin(Boolean(d.isSuperAdmin));
          setOnboarded(Boolean(d.onboarded));
          setStatus("authed");
        } else { setStatus("unauthed"); router.replace("/login"); }
      })
      .catch(() => { if (!canceled) { setStatus("unauthed"); router.replace("/login"); } });
    return () => { canceled = true; };
  }, [router]);

  const setActiveCompany = useCallback(async (companyId: string) => {
    const r = await fetch("/api/auth/active-company", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId }),
    });
    if (r.ok) { setActiveId(companyId); router.refresh(); }
  }, [router]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    router.replace("/login");
  }, [router]);

  const markOnboarded = useCallback(async () => {
    setOnboarded(true); // optimistis
    await fetch("/api/auth/onboarded", { method: "POST" }).catch(() => {});
  }, []);

  if (status !== "authed") {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[var(--background)]">
        <Loader2 className="w-6 h-6 text-slate-500 animate-spin" />
      </div>
    );
  }

  const activeCompany = companies.find((c) => c.id === activeId) ?? companies[0] ?? null;

  return (
    <AuthContext.Provider value={{
      user, isAdmin: user?.role === "admin", isSuperAdmin, companies, activeCompany, setActiveCompany, logout,
      onboarded, markOnboarded,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
