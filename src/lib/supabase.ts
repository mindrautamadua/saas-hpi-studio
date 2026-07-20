/**
 * Supabase client untuk HPI Studio (Business Performance Consultant).
 *
 * Berbagi project Supabase yang SAMA dengan bpi-hpi-app:
 *   Project: HPI-DEV (ojhjtcbrroxhmuykxeyk)  ·  Region: ap-southeast-1
 * Tabel milik app ini diberi prefix `bpc_` agar terisolasi dari skema HPI.
 *
 * Untrusted/untyped: app ini tidak memakai generated Database types.
 */

import { createBrowserClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!SUPABASE_URL) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!SUPABASE_ANON_KEY) throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");

/** Browser-side singleton — pakai di Client Components (`"use client"`). */
let _browserClient: ReturnType<typeof createBrowserClient> | null = null;
export function getBrowserClient() {
  if (!_browserClient) {
    _browserClient = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return _browserClient;
}

/** Plain client (no SSR cookies) — untuk one-off / server route. */
export const supabase = createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});

/** Service-role client untuk route handler (server-only). */
export function getServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  return createSupabaseClient(SUPABASE_URL, key, { auth: { persistSession: false } });
}
