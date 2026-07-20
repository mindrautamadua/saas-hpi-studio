"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion, type Variants } from "framer-motion";
import {
  Compass, Workflow, Crosshair, Building2, Users, CheckCircle2, X, ArrowRight, ArrowLeft, ExternalLink,
} from "lucide-react";
import { useAuth } from "./AuthContext";

/** Event global untuk membuka panduan secara manual (mis. dari Header). */
export const OPEN_JOURNEY_EVENT = "hpi:open-journey";

type Rect = { top: number; left: number; width: number; height: number };
type Step = {
  icon: typeof Compass;
  accent: string;
  glow: string;
  title: string;
  lead: string;
  points?: { b: string; t: string }[];
  chain?: string[];
  cta?: { label: string; href: string };
  /** selector elemen nyata yang disorot (spotlight). */
  target?: string;
};

const STEPS: Step[] = [
  {
    icon: Compass, accent: "text-indigo-400", glow: "rgba(129,140,248,0.35)",
    title: "Selamat datang di HPI Studio",
    lead: "Workbench konsultan performa berbasis Behavior Engineering Model (BEM) & metodologi Business Performance Improvement & Evaluation. Panduan singkat ini mengenalkan fitur dan alur kerjanya.",
    points: [
      { b: "Diagnosa", t: "temukan akar masalah kinerja secara terstruktur." },
      { b: "Perbaiki", t: "rancang & nilai solusi, eksekusi, lalu ukur dampaknya." },
      { b: "Pantau", t: "awasi kesehatan KPI organisasi secara menyeluruh." },
    ],
  },
  {
    icon: Workflow, accent: "text-blue-400", glow: "rgba(96,165,250,0.35)",
    title: "Alur kerja inti — satu lingkaran",
    lead: "Sidebar di samping adalah peta navigasimu. Enam langkah berikut saling terhubung — dari Ringkasan Korporat, klik “Mulai Analisa” pada unit yang tertinggal untuk langsung masuk ke diagnosa.",
    chain: ["Pantau Kinerja", "Temukan Gap", "Diagnosa (BEM)", "Pilih Solusi", "Implementasi", "Ukur Dampak"],
    target: '[data-tour="nav"]',
  },
  {
    icon: Crosshair, accent: "text-amber-400", glow: "rgba(245,158,11,0.35)",
    title: "Diagnostic Engine",
    lead: "Jantung aplikasi — mengubah gap kinerja menjadi solusi yang terukur. (Lihat sorotan menu di sidebar.)",
    points: [
      { b: "Root Cause Analysis (BEM)", t: "diagnosa lewat 6 faktor perilaku; bisa kumpulkan input karyawan via token isian." },
      { b: "Solution Selection", t: "nilai solusi (Impact/Mudah/Murah/Cepat) & susun rencana 5W1H." },
      { b: "Implementation & Evaluation", t: "lacak status, progress, realisasi, dan riwayat update." },
      { b: "Cost-Impact Analysis", t: "hitung ROI & payback tiap solusi." },
    ],
    cta: { label: "Buka Root Cause Analysis", href: "/rca" },
    target: '[data-tour="group-Diagnostic Engine"]',
  },
  {
    icon: Building2, accent: "text-violet-400", glow: "rgba(167,139,250,0.35)",
    title: "Kinerja Korporat",
    lead: "Pandangan menyeluruh atas kesehatan KPI entitas — titik masuk menemukan gap.",
    points: [
      { b: "Ringkasan Korporat", t: "skor kesehatan, radar BSC, heatmap divisi, tren, pemilih periode." },
      { b: "Executive AI Insight", t: "ringkasan & rekomendasi otomatis, Tanya Eksekutif, simulasi skenario." },
      { b: "Portofolio Hasil", t: "bukti dampak — baseline vs capaian terkini lintas engagement." },
    ],
    cta: { label: "Buka Ringkasan Korporat", href: "/corporate" },
    target: '[data-tour="group-Kinerja Korporat"]',
  },
  {
    icon: Users, accent: "text-emerald-400", glow: "rgba(52,211,153,0.35)",
    title: "Monitoring & Data",
    lead: "Menjaga data tetap segar dan menelaah kinerja per individu.",
    points: [
      { b: "Review KPI per Orang", t: "telaah capaian individual & beri catatan." },
      { b: "Data Pegawai & KPI", t: "kelola master data & realisasi KPI (admin)." },
      { b: "Manajemen Tim", t: "atur anggota & peran akses (owner/admin/consultant/viewer)." },
    ],
    cta: { label: "Buka Review KPI per Orang", href: "/kpi-review" },
    target: '[data-tour="group-Monitoring"]',
  },
  {
    icon: CheckCircle2, accent: "text-emerald-400", glow: "rgba(52,211,153,0.4)",
    title: "Anda siap memulai",
    lead: "Itu keliling singkatnya. Panduan ini bisa dibuka lagi kapan saja lewat tombol ini (?) di kanan atas. Tandai selesai bila sudah paham agar tidak muncul otomatis lagi.",
    target: '[data-tour="help-btn"]',
  },
];

const CARD_W = 480;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function JourneyGuide() {
  const { user, onboarded, markOnboarded } = useAuth();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [[step, dir], setStepState] = useState<[number, number]>([0, 0]);
  const [rect, setRect] = useState<Rect | null>(null);

  const paginate = useCallback((next: number) => {
    setStepState(([cur]) => [clamp(next, 0, STEPS.length - 1), next > cur ? 1 : -1]);
  }, []);

  useEffect(() => { if (user && !onboarded && !dismissed) setOpen(true); }, [user, onboarded, dismissed]);
  useEffect(() => {
    const openManual = () => { setStepState([0, 0]); setOpen(true); };
    window.addEventListener(OPEN_JOURNEY_EVENT, openManual);
    return () => window.removeEventListener(OPEN_JOURNEY_EVENT, openManual);
  }, []);

  // Ukur elemen sorotan (target) tiap langkah + saat resize/scroll.
  useEffect(() => {
    if (!open) return;
    const sel = STEPS[step].target;
    if (!sel) { setRect(null); return; }
    const measure = () => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) { setRect(null); return; }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    const t1 = setTimeout(measure, 90);
    const t2 = setTimeout(measure, 300);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [open, step]);

  const close = useCallback(() => { setOpen(false); setDismissed(true); }, []);
  const finish = useCallback(async () => { setOpen(false); setDismissed(true); await markOnboarded(); }, [markOnboarded]);
  const goto = useCallback((href: string) => { setOpen(false); setDismissed(true); router.push(href); }, [router]);

  const s = STEPS[step];
  const Icon = s.icon;
  const isLast = step === STEPS.length - 1;
  const PAD = 8;

  // Posisi kartu: di samping sorotan bila muat, jika tidak → tengah.
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  let cardPos: { left: number; top: number };
  if (rect && vw >= 760) {
    const rightSpace = vw - (rect.left + rect.width);
    const left = rightSpace >= CARD_W + 40
      ? rect.left + rect.width + 24
      : clamp(rect.left - CARD_W - 24, 16, vw - CARD_W - 16);
    cardPos = { left, top: clamp(rect.top - 8, 16, Math.max(16, vh - 440)) };
  } else {
    cardPos = { left: clamp((vw - CARD_W) / 2, 16, vw - CARD_W - 16), top: clamp((vh - 420) / 2, 24, vh - 440) };
  }

  const slide: Variants = {
    enter: (d: number) => ({ x: reduce ? 0 : d > 0 ? 48 : -48, opacity: 0 }),
    center: { x: 0, opacity: 1, transition: { type: "spring", stiffness: 320, damping: 30 } },
    exit: (d: number) => ({ x: reduce ? 0 : d > 0 ? -48 : 48, opacity: 0, transition: { duration: 0.16 } }),
  };
  const listContainer: Variants = { center: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
  const listItem: Variants = {
    enter: { opacity: 0, x: reduce ? 0 : -8 },
    center: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 400, damping: 28 } },
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={close}
        >
          {/* Dim + lubang sorotan (SVG mask). Bila tak ada target → dim penuh. */}
          <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: "none" }} aria-hidden>
            <defs>
              <mask id="hpi-spotlight">
                <rect x="0" y="0" width="100%" height="100%" fill="white" />
                {rect && (
                  <rect
                    x={rect.left - PAD} y={rect.top - PAD}
                    width={rect.width + PAD * 2} height={rect.height + PAD * 2}
                    rx="14" fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect x="0" y="0" width="100%" height="100%" fill="rgba(0,0,0,0.66)" mask="url(#hpi-spotlight)" />
          </svg>

          {/* Cincin berpendar mengelilingi elemen nyata */}
          {rect && (
            <motion.div
              className="pointer-events-none absolute rounded-[14px]"
              initial={false}
              animate={{
                top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2,
                boxShadow: reduce
                  ? `0 0 0 2px ${s.glow}`
                  : [`0 0 0 2px ${s.glow}, 0 0 0 6px rgba(0,0,0,0)`, `0 0 0 2px ${s.glow}, 0 0 22px 6px ${s.glow}`, `0 0 0 2px ${s.glow}, 0 0 0 6px rgba(0,0,0,0)`],
              }}
              transition={{
                top: { type: "spring", stiffness: 260, damping: 28 }, left: { type: "spring", stiffness: 260, damping: 28 },
                width: { type: "spring", stiffness: 260, damping: 28 }, height: { type: "spring", stiffness: 260, damping: 28 },
                boxShadow: { duration: 1.8, repeat: Infinity, ease: "easeInOut" },
              }}
            />
          )}

          {/* Kartu panduan */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18, left: cardPos.left, top: cardPos.top }}
            animate={{ opacity: 1, scale: 1, y: 0, left: cardPos.left, top: cardPos.top }}
            exit={{ opacity: 0, scale: 0.96, y: 8, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 260, damping: 24, left: { type: "spring", stiffness: 260, damping: 30 }, top: { type: "spring", stiffness: 260, damping: 30 } }}
            style={{ position: "absolute", width: `min(${CARD_W}px, calc(100vw - 32px))` }}
            className="rounded-2xl border border-[var(--border-md)] bg-[var(--bg-card)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-[80px]"
              animate={{ background: s.glow }} transition={{ duration: 0.5 }} />

            {/* Header */}
            <div className="relative px-6 pt-6 pb-4">
              <button onClick={close} aria-label="Tutup panduan" className="absolute top-3 right-3 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--bg-card2)] cursor-pointer transition-colors z-10">
                <X className="w-4 h-4" />
              </button>
              <span className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-widest">Panduan · Langkah {step + 1}/{STEPS.length}</span>
              <div className="flex items-start gap-3 mt-3">
                <motion.div key={step} initial={{ scale: 0.5, rotate: reduce ? 0 : -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="w-11 h-11 rounded-xl bg-[var(--bg-card2)] border border-[var(--border)] flex items-center justify-center shrink-0">
                  <motion.span animate={reduce ? {} : { y: [0, -2.5, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
                    <Icon className={`w-5 h-5 ${s.accent}`} />
                  </motion.span>
                </motion.div>
                <div className="min-h-[44px] flex items-center">
                  <AnimatePresence mode="wait" custom={dir}>
                    <motion.h2 key={step} custom={dir} variants={slide} initial="enter" animate="center" exit="exit"
                      className="text-lg font-bold text-[var(--foreground)] leading-tight">{s.title}</motion.h2>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 pb-5 min-h-[200px] overflow-hidden">
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div key={step} custom={dir} variants={slide} initial="enter" animate="center" exit="exit">
                  <p className="text-[13px] text-[var(--muted)] leading-relaxed">{s.lead}</p>

                  {s.chain && (
                    <motion.div variants={listContainer} initial="enter" animate="center" className="flex flex-wrap items-center gap-1.5 mt-4">
                      {s.chain.map((c, i) => (
                        <motion.span key={c} variants={listItem} className="inline-flex items-center gap-1.5">
                          <motion.span className="text-[11px] font-semibold text-[var(--foreground)] bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg px-2.5 py-1.5"
                            animate={reduce ? {} : { boxShadow: ["0 0 0 0 rgba(96,165,250,0)", "0 0 0 3px rgba(96,165,250,0.18)", "0 0 0 0 rgba(96,165,250,0)"] }}
                            transition={{ duration: 1.6, repeat: Infinity, delay: 0.8 + i * 0.28, ease: "easeInOut" }}>
                            {c}
                          </motion.span>
                          {i < s.chain!.length - 1 && <ArrowRight className="w-3 h-3 text-[var(--muted)]" />}
                        </motion.span>
                      ))}
                      <motion.span variants={listItem} className="text-[10px] text-[var(--muted)] mt-1 w-full">↺ kembali memantau — perbaikan berkelanjutan.</motion.span>
                    </motion.div>
                  )}

                  {s.points && (
                    <motion.ul variants={listContainer} initial="enter" animate="center" className="mt-4 space-y-2.5">
                      {s.points.map((p) => (
                        <motion.li key={p.b} variants={listItem} className="flex gap-2.5 text-[12px] leading-snug">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                          <span className="text-[var(--muted)]"><span className="font-semibold text-[var(--foreground)]">{p.b}</span> — {p.t}</span>
                        </motion.li>
                      ))}
                    </motion.ul>
                  )}

                  {s.cta && (
                    <motion.button variants={listItem} initial="enter" animate="center" onClick={() => goto(s.cta!.href)} whileHover={{ x: 3 }}
                      className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors">
                      {s.cta.label} <ExternalLink className="w-3.5 h-3.5" />
                    </motion.button>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer nav */}
            <div className="px-6 py-4 border-t border-[var(--border)] flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                {STEPS.map((_, i) => (
                  <button key={i} onClick={() => paginate(i)} aria-label={`Ke langkah ${i + 1}`} className="py-1 cursor-pointer group">
                    <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 34 }}
                      className={`block h-1.5 rounded-full ${i === step ? "w-6 bg-indigo-400" : "w-1.5 bg-[var(--border-md)] group-hover:bg-[var(--muted)]"}`} />
                  </button>
                ))}
              </div>
              <div className="ml-auto flex items-center gap-2">
                {step > 0 && (
                  <button onClick={() => paginate(step - 1)} className="flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors">
                    <ArrowLeft className="w-3.5 h-3.5" /> Sebelumnya
                  </button>
                )}
                {!isLast ? (
                  <>
                    <button onClick={close} className="px-3 py-2 rounded-lg text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors">Lewati</button>
                    <motion.button whileTap={{ scale: 0.96 }} onClick={() => paginate(step + 1)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold cursor-pointer transition-colors">
                      Berikutnya <ArrowRight className="w-3.5 h-3.5" />
                    </motion.button>
                  </>
                ) : (
                  <motion.button initial={reduce ? {} : { scale: 0.9 }} animate={{ scale: 1 }} whileHover={reduce ? {} : { scale: 1.03 }} whileTap={{ scale: 0.96 }}
                    onClick={finish} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors">
                    <CheckCircle2 className="w-4 h-4" /> Saya sudah mengerti
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
