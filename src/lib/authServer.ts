/**
 * Helper autentikasi sisi-server (Route Handlers) untuk HPI Studio.
 *
 * Memakai akun yang SAMA dengan IHCMIS (tabel app_users/app_sessions di
 * project Supabase bersama). Akses lewat RPC SECURITY DEFINER (app_login,
 * app_session_user, app_logout) — anon tidak bisa membaca hash password.
 * Cookie sesi HPI Studio terpisah (bpc_session) agar independen dari IHCMIS.
 */
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getServiceClient } from "./supabase";

export const SESSION_COOKIE = "bpc_session";
export const ACTIVE_COMPANY_COOKIE = "bpc_active_company";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: false } },
);

export type Role = "admin" | "viewer";
export interface AuthUser { id: string; username: string; nama: string | null; role: Role }

export async function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  const { data, error } = await sb.rpc(fn, args);
  if (error) return null;
  return (data ?? null) as T | null;
}

export async function getToken(): Promise<string | null> {
  const c = await cookies();
  return c.get(SESSION_COOKIE)?.value ?? null;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const token = await getToken();
  if (!token) return null;
  return await rpc<AuthUser>("app_session_user", { p_token: token });
}

export async function setSessionCookie(token: string) {
  const c = await cookies();
  c.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const c = await cookies();
  c.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  c.set(ACTIVE_COMPANY_COOKIE, "", { httpOnly: false, sameSite: "lax", path: "/", maxAge: 0 });
}

// ─────────────────────────────────────────────── Multi-tenancy (P0)

export type CompanyRole = "owner" | "admin" | "consultant" | "viewer";
export interface CompanyMembership { id: string; nama: string; role: CompanyRole }
export interface SessionContext {
  user: AuthUser;
  /** app_users.role === 'admin' → super-admin platform (akses semua company). */
  isSuperAdmin: boolean;
  companies: CompanyMembership[];
  activeCompanyId: string | null;
}

/**
 * Perusahaan yang boleh diakses user. Super-admin → SEMUA companies (role admin).
 * User biasa → hanya keanggotaan di bpc_user_companies. Dibaca via service client
 * (server-only, bypass RLS) — companyId TIDAK PERNAH dipercaya dari klien.
 */
export async function getUserCompanies(user: AuthUser): Promise<CompanyMembership[]> {
  const svc = getServiceClient();
  // Sumber tenant = bpc_companies (registry milik HPI Studio, standalone dari IHCMIS).
  if (user.role === "admin") {
    const { data } = await svc.from("bpc_companies").select("id, nama").eq("status_aktif", true).order("nama");
    return (data ?? []).map((c) => ({ id: c.id as string, nama: c.nama as string, role: "admin" as CompanyRole }));
  }
  const { data: memberships } = await svc
    .from("bpc_user_companies")
    .select("company_id, role")
    .eq("user_id", user.id);
  const rows = memberships ?? [];
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.company_id as string);
  const { data: comps } = await svc.from("bpc_companies").select("id, nama, status_aktif").in("id", ids);
  const active = new Map((comps ?? []).map((c) => [c.id as string, c] as const));
  return rows
    .filter((r) => active.get(r.company_id as string)?.status_aktif) // sembunyikan company nonaktif
    .map((r) => ({ id: r.company_id as string, nama: (active.get(r.company_id as string)?.nama as string) ?? "—", role: r.role as CompanyRole }))
    .sort((a, b) => a.nama.localeCompare(b.nama));
}

export async function getActiveCompanyId(): Promise<string | null> {
  const c = await cookies();
  return c.get(ACTIVE_COMPANY_COOKIE)?.value ?? null;
}

export async function setActiveCompanyCookie(companyId: string) {
  const c = await cookies();
  // httpOnly=false: dibaca UI (company switcher). Bukan rahasia — server tetap
  // memvalidasi keanggotaan setiap request.
  c.set(ACTIVE_COMPANY_COOKIE, companyId, {
    httpOnly: false, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_MAX_AGE,
  });
}

/** Konteks sesi lengkap: user + daftar company yang boleh diakses + company aktif. */
export async function getSessionContext(): Promise<SessionContext | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const companies = await getUserCompanies(user);
  const cookieActive = await getActiveCompanyId();
  const active = companies.find((c) => c.id === cookieActive)?.id ?? companies[0]?.id ?? null;
  return { user, isSuperAdmin: user.role === "admin", companies, activeCompanyId: active };
}

export interface TenantAuth { user: AuthUser; companyId: string; role: CompanyRole }
export type RequireResult = { ok: true; auth: TenantAuth } | { ok: false; response: Response };

function deny(status: number, error: string): { ok: false; response: Response } {
  return { ok: false, response: Response.json({ error }, { status }) };
}

/**
 * Guard tenant untuk Route Handler. Validasi sesi, lalu resolve company:
 * - `requestedCompanyId` (mis. dari query) HARUS termasuk keanggotaan user, atau
 * - jatuh ke company aktif bila tidak disebut.
 * Mengembalikan { user, companyId, role } — companyId sudah terverifikasi.
 */
export async function requireCompany(requestedCompanyId?: string | null): Promise<RequireResult> {
  const ctx = await getSessionContext();
  if (!ctx) return deny(401, "Belum login.");
  if (ctx.companies.length === 0) return deny(403, "Akun tidak terhubung ke perusahaan mana pun.");

  const targetId = requestedCompanyId || ctx.activeCompanyId;
  if (!targetId) return deny(400, "companyId wajib.");

  const membership = ctx.companies.find((c) => c.id === targetId);
  if (!membership) return deny(403, "Anda tidak memiliki akses ke perusahaan ini.");

  return { ok: true, auth: { user: ctx.user, companyId: membership.id, role: membership.role } };
}

/** Guard sesi tanpa scope company (untuk endpoint non-tenant). */
export async function requireSession(): Promise<{ ok: true; user: AuthUser } | { ok: false; response: Response }> {
  const user = await getSessionUser();
  if (!user) return deny(401, "Belum login.");
  return { ok: true, user };
}

/** Guard super-admin platform (app_users.role === 'admin'). Untuk manajemen company. */
export async function requireSuperAdmin(): Promise<{ ok: true; user: AuthUser } | { ok: false; response: Response }> {
  const user = await getSessionUser();
  if (!user) return deny(401, "Belum login.");
  if (user.role !== "admin") return deny(403, "Butuh super-admin platform.");
  return { ok: true, user };
}

/**
 * Guard untuk resource yang company-nya ditentukan oleh engagement (solusi, RCA,
 * assessment). Memuat engagement, lalu memverifikasi company-nya termasuk
 * keanggotaan user. Mengembalikan auth + baris engagement.
 */
export async function requireEngagement(
  engagementId: string,
): Promise<{ ok: true; auth: TenantAuth; engagement: Record<string, unknown> } | { ok: false; response: Response }> {
  const ctx = await getSessionContext();
  if (!ctx) return deny(401, "Belum login.");

  const svc = getServiceClient();
  const { data: eng } = await svc.from("bpc_engagements").select("*").eq("id", engagementId).maybeSingle();
  if (!eng) return deny(404, "Engagement tidak ditemukan.");

  const companyId = eng.company_id as string | null;
  const membership = companyId ? ctx.companies.find((c) => c.id === companyId) : null;
  // super-admin boleh akses engagement tanpa company (legacy) juga.
  if (!membership && !(ctx.isSuperAdmin && !companyId)) {
    return deny(403, "Anda tidak memiliki akses ke engagement ini.");
  }
  const role: CompanyRole = membership?.role ?? "admin";
  return { ok: true, auth: { user: ctx.user, companyId: companyId ?? "", role }, engagement: eng };
}

/** True bila role boleh menulis (bukan viewer). */
export function canWrite(role: CompanyRole): boolean {
  return role !== "viewer";
}

/**
 * Guard admin-perusahaan: sesi valid + (super-admin ATAU role owner/admin di
 * company target). Untuk manajemen anggota/user. Mengembalikan auth terverifikasi.
 */
export async function requireCompanyAdmin(requestedCompanyId?: string | null): Promise<RequireResult> {
  const gate = await requireCompany(requestedCompanyId);
  if (!gate.ok) return gate;
  const { role } = gate.auth;
  const ctx = await getSessionContext();
  const isSuper = ctx?.isSuperAdmin ?? false;
  if (!isSuper && role !== "owner" && role !== "admin") {
    return deny(403, "Butuh peran owner/admin perusahaan.");
  }
  return gate;
}

/**
 * Guard kontributor-perusahaan: sesi valid + (super-admin ATAU role non-viewer —
 * owner/admin/consultant — di company target). Dipakai untuk data pegawai & KPI
 * entitas: consultant yang menjadi anggota entitas boleh mengelolanya, viewer tidak.
 */
export async function requireCompanyContributor(requestedCompanyId?: string | null): Promise<RequireResult> {
  const gate = await requireCompany(requestedCompanyId);
  if (!gate.ok) return gate;
  const ctx = await getSessionContext();
  const isSuper = ctx?.isSuperAdmin ?? false;
  if (!isSuper && !canWrite(gate.auth.role)) {
    return deny(403, "Butuh peran owner/admin/consultant perusahaan.");
  }
  return gate;
}
