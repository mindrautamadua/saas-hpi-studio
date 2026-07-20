"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Lock, User as UserIcon, Eye, EyeOff, AlertCircle, ArrowRight, Sun, Moon, Crosshair, Workflow, Sparkles } from "lucide-react";
import { useTheme } from "@/components/ThemeContext";
import { LoginBackground } from "@/components/LoginBackground";

const FEATURES = [
  { icon: Crosshair, title: "Root Cause Analysis (BEM)", desc: "Diagnosa akar masalah performa via 6 faktor Behavior Engineering Model." },
  { icon: Sparkles, title: "AI Synthesis & rekomendasi", desc: "Pemetaan gejala → faktor → solusi, di-ground ke knowledge base & KPI." },
  { icon: Workflow, title: "Pengumpulan terdistribusi", desc: "Tiap karyawan mengisi penilaiannya sendiri lewat link + secret code." },
];

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Login gagal."); setLoading(false); return; }
      router.replace("/");
    } catch {
      setError("Tidak dapat menghubungi server.");
      setLoading(false);
    }
  }

  return (
    <div className={`relative min-h-screen w-full overflow-hidden ${isLight ? "bg-[#f4f7fb] text-slate-900" : "bg-[#070b15] text-white"}`}>
      {/* theme toggle */}
      <button
        onClick={toggleTheme}
        aria-label={isLight ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
        title={isLight ? "Mode gelap" : "Mode terang"}
        className={`absolute top-5 right-5 z-20 p-2 rounded-lg transition-colors duration-200 backdrop-blur-md cursor-pointer ${isLight ? "bg-white/70 border border-slate-200 text-slate-600 hover:bg-white" : "bg-white/[0.04] border border-white/10 text-slate-300 hover:bg-white/[0.08]"}`}
      >
        {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>

      {/* === BACKGROUND BERLAPIS === */}
      {/* aurora gradient mesh */}
      <motion.div aria-hidden animate={{ x: [0, 50, 0], y: [0, -40, 0], scale: [1, 1.15, 1] }} transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -top-44 -left-28 h-[460px] w-[460px] rounded-full blur-[130px] ${isLight ? "bg-blue-400/30" : "bg-blue-600/25"}`} />
      <motion.div aria-hidden animate={{ x: [0, -40, 0], y: [0, 50, 0], scale: [1, 1.2, 1] }} transition={{ duration: 23, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute top-1/3 -right-32 h-[520px] w-[520px] rounded-full blur-[140px] ${isLight ? "bg-indigo-400/30" : "bg-indigo-600/25"}`} />
      <motion.div aria-hidden animate={{ x: [0, 30, 0], y: [0, 30, 0], scale: [1, 1.1, 1] }} transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -bottom-40 left-1/3 h-[440px] w-[440px] rounded-full blur-[140px] ${isLight ? "bg-violet-400/25" : "bg-violet-600/20"}`} />

      {/* grid perspektif yang bergeser pelan */}
      <motion.div
        aria-hidden
        animate={{ backgroundPositionY: ["0px", "44px"] }}
        transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0"
        style={{
          backgroundImage: isLight
            ? "linear-gradient(to right, rgba(71,85,105,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(71,85,105,0.06) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(148,163,184,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.05) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, black 30%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 40%, black 30%, transparent 80%)",
        }}
      />

      {/* jaringan partikel (constellation) */}
      <LoginBackground isLight={isLight} />

      {/* grain halus + vignette */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.5] mix-blend-soft-light"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        {/* brand panel */}
        <div className={`relative hidden lg:flex flex-col justify-between p-12 xl:p-16 border-r ${isLight ? "border-slate-200/70" : "border-white/5"}`}>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-lg shadow-black/20">HPI</div>
            <div>
              <p className="text-base font-bold tracking-tight">HPI Studio</p>
              <p className={`text-[11px] -mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>Business Performance Consultant</p>
            </div>
          </motion.div>

          <div>
            <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
              className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
              Diagnosa &amp; perbaiki<br />performa unit kerja.
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
              className={`mt-3 text-sm max-w-md ${isLight ? "text-slate-600" : "text-slate-300"}`}>
              Workbench Business Improvement Consultant berbasis metodologi Business Performance Improvement &amp; Evaluation.
            </motion.p>

            <div className="mt-8 space-y-3 max-w-md">
              {FEATURES.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.div key={f.title} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.15 + i * 0.07 }}
                    className={`flex items-start gap-3 rounded-xl p-3 border ${isLight ? "bg-white/60 border-slate-200" : "bg-white/[0.03] border-white/10"}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isLight ? "bg-blue-500/10 text-blue-600" : "bg-blue-500/15 text-blue-400"}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold">{f.title}</p>
                      <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>{f.desc}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <p className={`text-[11px] ${isLight ? "text-slate-400" : "text-slate-500"}`}>Akun terhubung dengan IHCMIS.</p>
        </div>

        {/* form panel */}
        <div className="flex items-center justify-center p-6 sm:p-10">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="w-full max-w-sm">
            <div className="lg:hidden flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">HPI</div>
              <div>
                <p className="text-sm font-bold">HPI Studio</p>
                <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>Business Performance Consultant</p>
              </div>
            </div>

            <h2 className="text-xl font-bold tracking-tight">Masuk</h2>
            <p className={`text-xs mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>Gunakan akun IHCMIS Anda.</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-3">
              <div>
                <label htmlFor="login-username" className={`block text-[11px] font-semibold mb-1.5 ${isLight ? "text-slate-600" : "text-slate-300"}`}>Username</label>
                <div className="relative">
                  <UserIcon aria-hidden className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isLight ? "text-slate-400" : "text-slate-500"}`} />
                  <input
                    id="login-username"
                    value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username"
                    className={`w-full rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none transition-colors ${isLight ? "bg-white border border-slate-200 focus:border-blue-500 text-slate-900" : "bg-white/[0.04] border border-white/10 focus:border-blue-500/60 text-white"}`}
                    placeholder="username"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className={`block text-[11px] font-semibold mb-1.5 ${isLight ? "text-slate-600" : "text-slate-300"}`}>Password</label>
                <div className="relative">
                  <Lock aria-hidden className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isLight ? "text-slate-400" : "text-slate-500"}`} />
                  <input
                    id="login-password"
                    type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                    className={`w-full rounded-xl pl-9 pr-10 py-2.5 text-sm outline-none transition-colors ${isLight ? "bg-white border border-slate-200 focus:border-blue-500 text-slate-900" : "bg-white/[0.04] border border-white/10 focus:border-blue-500/60 text-white"}`}
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPw} className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors duration-200 cursor-pointer ${isLight ? "text-slate-400 hover:text-slate-600" : "text-slate-500 hover:text-slate-300"}`}>
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-400">{error}</p>
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 disabled:active:scale-100 text-white text-sm font-semibold py-2.5 transition-colors duration-200 active:scale-[0.98] mt-1 cursor-pointer">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />} Masuk
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
