"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Rocket, ArrowRight, CheckCircle2, Search } from "lucide-react";
import { listImplementations, type ImplSummary } from "@/lib/data";
import { Card, Pill, PagePurpose, CodeBadge, SkeletonList } from "@/components/ui";

export default function ImplementationListPage() {
  const router = useRouter();
  const [items, setItems] = useState<ImplSummary[] | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    listImplementations().then(setItems).catch(() => setItems([]));
  }, []);

  const filtered = useMemo(() => {
    if (!items) return null;
    const ql = query.trim().toLowerCase();
    if (!ql) return items;
    return items.filter(({ engagement: e }) => `${e.code ?? ""} ${e.title} ${e.client_unit ?? ""}`.toLowerCase().includes(ql));
  }, [items, query]);

  return (
    <div className="p-6 max-w-[1100px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[var(--foreground)]">Implementation &amp; Evaluation</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Eksekusi &amp; pantau program kerja (solusi terpilih) hingga gap performa tertutup.</p>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Mengeksekusi rencana 5W1H dari Solution Selection menjadi program kerja yang dipantau (fase 6 — fase terakhir BPI&E)."
          tujuan="Melacak status & progres tiap solusi, mencatat realisasi vs Success Indicator, mengevaluasi dampak ke KPI, dan menghitung cost/benefit."
        />

        {items === null ? (
          <SkeletonList rows={4} />
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <Rocket className="w-10 h-10 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada program kerja</p>
            <p className="text-xs text-[var(--muted)] mt-1">Pilih &amp; centang solusi di Solution Selection terlebih dahulu.</p>
            <button onClick={() => router.push("/solution-selection")} className="mt-3 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">Ke Solution Selection →</button>
          </Card>
        ) : (
          <>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder="Cari program kerja (kode ENG-…, judul, unit)…"
              className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg pl-9 pr-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-emerald-500/50"
            />
          </div>
          {filtered && filtered.length === 0 ? (
            <Card className="p-6 text-center"><p className="text-xs text-[var(--muted)]">Tidak ada engagement cocok dengan “{query}”.</p></Card>
          ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {(filtered ?? []).map(({ engagement: e, total, done, avgProgress }) => {
              const allDone = total > 0 && done === total;
              return (
                <Card key={e.id} className="p-4 hover:border-emerald-500/30 transition-colors group">
                  <button onClick={() => router.push(`/implementation/${e.id}`)} className="w-full text-left cursor-pointer">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <CodeBadge code={e.code} />
                          <h3 className="text-sm font-bold text-[var(--foreground)] group-hover:text-emerald-400 transition-colors truncate">{e.title}</h3>
                        </div>
                        <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{e.client_unit || "—"}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-emerald-400 transition-colors shrink-0" />
                    </div>

                    {/* progress bar */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[10px] mb-1">
                        <span className="text-[var(--muted)]">{done}/{total} solusi selesai</span>
                        <span className="font-bold text-[var(--foreground)]">{avgProgress}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-card2)] overflow-hidden">
                        <div className={`h-full transition-all ${allDone ? "bg-emerald-500" : "bg-blue-500"}`} style={{ width: `${avgProgress}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      {allDone ? (
                        <Pill className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"><CheckCircle2 className="w-3 h-3" /> Tuntas</Pill>
                      ) : (
                        <Pill className="bg-blue-500/10 border-blue-500/20 text-blue-400">Berjalan</Pill>
                      )}
                      {e.performance_gap && <span className="text-[11px] text-amber-400 font-semibold truncate ml-2">Gap awal: {e.performance_gap}</span>}
                    </div>
                  </button>
                </Card>
              );
            })}
          </div>
          )}
          </>
        )}
      </motion.div>
    </div>
  );
}
