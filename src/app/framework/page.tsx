"use client";

import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { PHASES } from "@/data/methodology";
import { hue } from "@/lib/hue";
import { Card, Pill, PagePurpose } from "@/components/ui";

function Icon({ name, className }: { name: string; className?: string }) {
  const C = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] ?? Icons.Square;
  return <C className={className} />;
}

export default function FrameworkPage() {
  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-6">
          <h2 className="text-lg font-bold text-[var(--foreground)]">Business Performance Improvement &amp; Evaluation</h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Kerangka kerja Human Performance Improvement (HPI) — alur engagement seorang Business Improvement Consultant,
            dari analisis bisnis hingga evaluasi dampak. Modul aplikasi saat ini fokus pada fase 4 (Cause Analysis / BEM).
          </p>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Peta kerangka kerja Business Performance Improvement & Evaluation (6 fase model Human Performance Improvement)."
          tujuan="Memberi konteks alur engagement end-to-end dan menempatkan modul Root Cause Analysis (BEM) dalam keseluruhan metodologi."
        />

        <div className="space-y-3">
          {PHASES.map((p, i) => {
            const h = hue(p.hue);
            const available = p.status === "available";
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
              >
                <Card className="p-5">
                  <div className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-xl ${h.bg} ${h.border} border flex items-center justify-center shrink-0`}>
                      <Icon name={p.icon} className={`w-5 h-5 ${h.text}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-[var(--muted)]">FASE {p.no}</span>
                        <h3 className="text-sm font-bold text-[var(--foreground)]">{p.name}</h3>
                        {available ? (
                          <Pill className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400">Tersedia</Pill>
                        ) : (
                          <Pill className="bg-slate-500/10 border-slate-500/20 text-slate-400">Roadmap</Pill>
                        )}
                      </div>
                      <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">{p.summary}</p>

                      <div className="grid md:grid-cols-3 gap-4 mt-4">
                        <div>
                          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5">Aktivitas</p>
                          <ul className="space-y-1">
                            {p.activities.map((a) => (
                              <li key={a} className="text-[11px] text-[var(--foreground)] flex gap-1.5">
                                <span className={`mt-1 w-1 h-1 rounded-full ${h.dot} shrink-0`} />
                                {a}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5">Output</p>
                          <ul className="space-y-1">
                            {p.outputs.map((o) => (
                              <li key={o} className="text-[11px] text-[var(--foreground)] flex gap-1.5">
                                <span className="mt-1 w-1 h-1 rounded-full bg-[var(--muted)] shrink-0" />
                                {o}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5">Metode</p>
                          <div className="flex flex-wrap gap-1.5">
                            {p.methods.map((m) => (
                              <span key={m} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg-card2)] text-[var(--muted)] border border-[var(--border)]">
                                {m}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
