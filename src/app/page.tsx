"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Crosshair, BookOpen, Workflow, Plus, ArrowRight, FolderKanban, Layers } from "lucide-react";
import { listEngagements, type Engagement } from "@/lib/data";
import { BEM_FACTORS } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import { Card, Pill, PagePurpose, CodeBadge, SkeletonList } from "@/components/ui";

const STATUS_CLS: Record<string, string> = {
  draft: "bg-slate-500/10 border-slate-500/20 text-slate-400",
  diagnosing: "bg-amber-500/10 border-amber-500/20 text-amber-400",
  solution: "bg-blue-500/10 border-blue-500/20 text-blue-400",
  done: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
};

export default function Dashboard() {
  const router = useRouter();
  const [items, setItems] = useState<Engagement[] | null>(null);

  useEffect(() => {
    listEngagements().then(setItems).catch(() => setItems([]));
  }, []);

  const counts = {
    total: items?.length ?? 0,
    diagnosing: items?.filter((e) => e.status === "diagnosing").length ?? 0,
    solution: items?.filter((e) => e.status === "solution").length ?? 0,
    done: items?.filter((e) => e.status === "done").length ?? 0,
  };

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        {/* Hero */}
        <Card className="p-6 mb-5 bg-gradient-to-br from-blue-500/5 to-indigo-500/5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-[var(--foreground)]">Business Performance Consultant</h2>
              <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
                Workbench Business Improvement Consultant berbasis <span className="text-[var(--foreground)] font-medium">Behavior Engineering Model (BEM)</span>.
                Diagnosa akar masalah performa melalui 6 faktor, didukung AI dan knowledge base dari metodologi
                Business Performance Improvement &amp; Evaluation.
              </p>
            </div>
            {/* CTA konversi utama — aksen hangat (amber = --warning), maks 1/viewport (Trust & Authority) */}
            <button
              onClick={() => router.push("/rca")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer transition-colors duration-200 active:scale-[0.98] shrink-0"
            >
              <Plus className="w-4 h-4" /> Mulai Analisa
            </button>
          </div>
        </Card>

        <PagePurpose
          className="mb-5"
          maksud="Pusat kendali (control center) bagi Business Improvement Consultant untuk seluruh engagement perbaikan performa."
          tujuan="Memantau status tiap engagement, mengakses pintasan modul, dan memulai analisa akar masalah baru dengan cepat."
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[
            { label: "Total Engagement", value: counts.total, icon: FolderKanban, cls: "text-blue-400" },
            { label: "Sedang Diagnosa", value: counts.diagnosing, icon: Crosshair, cls: "text-amber-400" },
            { label: "Tahap Solusi", value: counts.solution, icon: Layers, cls: "text-violet-400" },
            { label: "Selesai", value: counts.done, icon: ArrowRight, cls: "text-emerald-400" },
          ].map((s) => {
            const I = s.icon;
            return (
              <Card key={s.label} className="p-4">
                <div className="flex items-center justify-between">
                  <I className={`w-4 h-4 ${s.cls}`} />
                  <span className="nums text-2xl font-bold tracking-tight text-[var(--foreground)]">{items === null ? "—" : s.value}</span>
                </div>
                <p className="text-[11px] text-[var(--muted)] mt-1">{s.label}</p>
              </Card>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          {/* Recent engagements */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">Engagement Terbaru</p>
              <button onClick={() => router.push("/rca")} className="text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">Lihat semua →</button>
            </div>
            {items === null ? (
              <SkeletonList rows={3} />
            ) : items.length === 0 ? (
              <Card className="p-8 text-center">
                <Crosshair className="w-9 h-9 text-[var(--muted)] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada engagement</p>
                <button onClick={() => router.push("/rca")} className="mt-3 inline-flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">
                  <Plus className="w-3.5 h-3.5" /> Buat engagement pertama
                </button>
              </Card>
            ) : (
              <div className="space-y-2">
                {items.slice(0, 6).map((e) => (
                  <Card key={e.id} className="p-3.5 hover:border-blue-500/30 transition-colors duration-200 cursor-pointer" >
                    <button onClick={() => router.push(`/rca/${e.id}`)} className="w-full text-left flex items-center justify-between gap-3 cursor-pointer">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <CodeBadge code={e.code} />
                          <h3 className="text-sm font-semibold text-[var(--foreground)] truncate">{e.title}</h3>
                        </div>
                        <p className="text-[11px] text-[var(--muted)] truncate">{e.client_unit || "—"}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {e.performance_gap && <span className="text-[11px] text-amber-400 font-semibold">Gap {e.performance_gap}</span>}
                        <Pill className={STATUS_CLS[e.status] ?? STATUS_CLS.draft}>{e.status}</Pill>
                      </div>
                    </button>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Quick links + BEM factors */}
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">Pintasan</p>
              <div className="space-y-2">
                {[
                  { href: "/rca", icon: Crosshair, label: "Root Cause Analysis", desc: "Diagnosa 6 faktor BEM" },
                  { href: "/knowledge-base", icon: BookOpen, label: "BEM Knowledge Base", desc: "Pertanyaan, cause & solusi" },
                  { href: "/framework", icon: Workflow, label: "Methodology Framework", desc: "Alur 6 fase BPI" },
                ].map((l) => {
                  const I = l.icon;
                  return (
                    <Card key={l.href} className="p-3 hover:border-blue-500/30 transition-colors duration-200 cursor-pointer">
                      <button onClick={() => router.push(l.href)} className="w-full text-left flex items-center gap-3 cursor-pointer">
                        <I className="w-4 h-4 text-blue-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--foreground)]">{l.label}</p>
                          <p className="text-[10px] text-[var(--muted)] truncate">{l.desc}</p>
                        </div>
                      </button>
                    </Card>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">6 Faktor BEM</p>
              <Card className="p-3 space-y-1.5">
                {BEM_FACTORS.map((f) => {
                  const h = hue(f.hue);
                  return (
                    <div key={f.key} className="flex items-center gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full ${h.dot} shrink-0`} />
                      <span className="text-[11px] text-[var(--foreground)]">{f.name}</span>
                      <span className="text-[10px] text-[var(--muted)] ml-auto">{f.category === "environment" ? "Lingkungan" : "Individu"}</span>
                    </div>
                  );
                })}
              </Card>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
