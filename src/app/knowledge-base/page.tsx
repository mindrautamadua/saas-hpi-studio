"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { BEM_FACTORS, RCA_TOOLS, RCA_METHODS, BENCHMARK_CASES, factorByKey } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import { Card, Pill, PagePurpose } from "@/components/ui";

function Icon({ name, className }: { name: string; className?: string }) {
  const C = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] ?? Icons.Square;
  return <C className={className} />;
}

export default function KnowledgeBasePage() {
  const [open, setOpen] = useState<string | null>(BEM_FACTORS[0].id);

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[var(--foreground)]">Behavior Engineering Model — 6 Faktor</h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Referensi diagnostik Influence/Cause Analysis: pertanyaan kunci, root cause tipikal, dan solusi generik/spesifik per faktor.
            Faktor <span className="text-sky-400 font-medium">lingkungan</span> diprioritaskan sebelum faktor{" "}
            <span className="text-emerald-400 font-medium">individu</span>.
          </p>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Referensi metodologi Behavior Engineering Model (BEM) sebagai panduan baku saat melakukan Influence/Cause Analysis."
          tujuan="Memahami pertanyaan diagnostik, root cause tipikal, serta solusi generik/spesifik tiap faktor — lengkap dengan benchmark ROI kasus nyata."
        />

        <div className="space-y-3">
          {BEM_FACTORS.map((f) => {
            const h = hue(f.hue);
            const isOpen = open === f.id;
            return (
              <Card key={f.id} className="overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : f.id)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-[var(--bg-card2)] transition-colors duration-200 cursor-pointer"
                >
                  <div className={`w-10 h-10 rounded-xl ${h.bg} ${h.border} border flex items-center justify-center shrink-0`}>
                    <Icon name={f.icon} className={`w-5 h-5 ${h.text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[var(--foreground)]">{f.name}</h3>
                      <span className="text-xs text-[var(--muted)]">· {f.nameId}</span>
                      <Pill className={`${h.bg} ${h.border} ${h.text}`}>
                        {f.category === "environment" ? "Lingkungan" : "Individu"}
                      </Pill>
                    </div>
                    <p className="text-[11px] text-[var(--muted)] mt-1 italic">“{f.diagnosticQuestion}”</p>
                  </div>
                  <Icons.ChevronDown className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>

                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    className="overflow-hidden border-t border-[var(--border)]"
                  >
                    <div className="p-4 space-y-4">
                      <p className="text-xs text-[var(--foreground)] leading-relaxed">{f.definition}</p>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Root Cause Tipikal</p>
                          <ul className="space-y-1">
                            {f.causes.map((c) => (
                              <li key={c} className="text-[11px] text-[var(--foreground)] flex gap-1.5">
                                <span className={`mt-1 w-1 h-1 rounded-full ${h.dot} shrink-0`} />
                                {c}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Solusi Generik</p>
                            <div className="flex flex-wrap gap-1.5">
                              {f.genericSolutions.map((s) => (
                                <span key={s} className={`text-[10px] px-2 py-0.5 rounded-md ${h.bg} ${h.text} border ${h.border}`}>{s}</span>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Solusi Spesifik</p>
                            <ul className="space-y-1.5">
                              {f.specificSolutions.map((s) => (
                                <li key={s.name} className="text-[11px]">
                                  <span className="font-semibold text-[var(--foreground)]">{s.name}</span>
                                  {s.detail && <span className="text-[var(--muted)]"> — {s.detail}</span>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </Card>
            );
          })}
        </div>

        {/* Tools & methods */}
        <div className="grid md:grid-cols-2 gap-3 mt-5">
          <Card className="p-4">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Tools Cause Analysis</p>
            <ul className="space-y-2">
              {RCA_TOOLS.map((t) => (
                <li key={t.name} className="text-[11px]">
                  <span className="font-semibold text-[var(--foreground)]">{t.name}</span>
                  <span className="text-[var(--muted)]"> — {t.detail}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Metode Pengumpulan Data</p>
            <div className="flex flex-wrap gap-1.5">
              {RCA_METHODS.map((m) => (
                <span key={m} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg-card2)] text-[var(--muted)] border border-[var(--border)]">{m}</span>
              ))}
            </div>
          </Card>
        </div>

        {/* Benchmark cases */}
        <Card className="p-4 mt-3">
          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">
            Benchmark Kasus Nyata (referensi prioritas — skor dampak/ROI relatif proyek terdahulu)
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="py-1.5 pr-3 font-semibold">Sumber</th>
                  <th className="py-1.5 pr-3 font-semibold">Faktor</th>
                  <th className="py-1.5 pr-3 font-semibold">Root Cause</th>
                  <th className="py-1.5 pr-3 font-semibold">Solusi</th>
                  <th className="py-1.5 font-semibold text-right">Skor</th>
                </tr>
              </thead>
              <tbody>
                {BENCHMARK_CASES.map((b, i) => {
                  const f = factorByKey(b.factorKey);
                  const h = hue(f?.hue ?? "blue");
                  return (
                    <tr key={i} className="border-b border-[var(--border)]/50">
                      <td className="py-1.5 pr-3 text-[var(--muted)] whitespace-nowrap">{b.source}</td>
                      <td className="py-1.5 pr-3 whitespace-nowrap"><span className={h.text}>{f?.name ?? b.factorKey}</span></td>
                      <td className="py-1.5 pr-3 text-[var(--foreground)]">{b.cause}</td>
                      <td className="py-1.5 pr-3 text-[var(--foreground)]">{b.solution}</td>
                      <td className="nums py-1.5 text-right font-bold text-emerald-400">{b.score}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
