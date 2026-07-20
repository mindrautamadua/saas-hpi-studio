"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lightbulb, ArrowRight, Search } from "lucide-react";
import { listEngagements, type Engagement } from "@/lib/data";
import { Card, Pill, PagePurpose, CodeBadge, SkeletonList } from "@/components/ui";

const STATUS_CLS: Record<string, string> = {
  draft: "bg-slate-500/10 border-slate-500/20 text-slate-400",
  diagnosing: "bg-amber-500/10 border-amber-500/20 text-amber-400",
  solution: "bg-blue-500/10 border-blue-500/20 text-blue-400",
  done: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
};

export default function SolutionSelectionListPage() {
  const router = useRouter();
  const [items, setItems] = useState<Engagement[] | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    listEngagements().then(setItems).catch(() => setItems([]));
  }, []);

  const filtered = useMemo(() => {
    if (!items) return null;
    const ql = query.trim().toLowerCase();
    if (!ql) return items;
    return items.filter((e) => `${e.code ?? ""} ${e.title} ${e.client_unit ?? ""}`.toLowerCase().includes(ql));
  }, [items, query]);

  return (
    <div className="p-6 max-w-[1100px] mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[var(--foreground)]">Solution Selection</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Pilih engagement untuk menyeleksi & mengkustomisasi solusi.</p>
        </div>

        <PagePurpose
          className="mb-5"
          maksud="Daftar engagement yang siap masuk tahap pemilihan solusi (fase 5 setelah Root Cause Analysis)."
          tujuan="Membuka workspace Solution Selection sebuah engagement untuk scoring, pemetaan kuadran, dan rencana 5W1H."
        />

        {items === null ? (
          <SkeletonList rows={4} />
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <Lightbulb className="w-10 h-10 text-[var(--muted)] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[var(--foreground)]">Belum ada engagement</p>
            <p className="text-xs text-[var(--muted)] mt-1">Mulai dari Root Cause Analysis terlebih dahulu.</p>
            <button onClick={() => router.push("/rca")} className="mt-3 text-xs text-blue-400 hover:text-blue-300 cursor-pointer transition-colors duration-200">Ke Root Cause Analysis →</button>
          </Card>
        ) : (
          <>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder="Cari engagement (kode ENG-…, judul, unit)…"
              className="w-full bg-[var(--bg-card2)] border border-[var(--border)] rounded-lg pl-9 pr-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-amber-500/50"
            />
          </div>
          {filtered && filtered.length === 0 ? (
            <Card className="p-6 text-center"><p className="text-xs text-[var(--muted)]">Tidak ada engagement cocok dengan “{query}”.</p></Card>
          ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {(filtered ?? []).map((e) => (
              <Card key={e.id} className="p-4 hover:border-amber-500/30 transition-colors group">
                <button onClick={() => router.push(`/solution-selection/${e.id}`)} className="w-full text-left cursor-pointer">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <CodeBadge code={e.code} />
                        <h3 className="text-sm font-bold text-[var(--foreground)] group-hover:text-amber-400 transition-colors truncate">{e.title}</h3>
                      </div>
                      <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{e.client_unit || "—"}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-amber-400 transition-colors shrink-0" />
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <Pill className={STATUS_CLS[e.status] ?? STATUS_CLS.draft}>{e.status}</Pill>
                    {e.performance_gap && <span className="text-[11px] text-amber-400 font-semibold">Gap: {e.performance_gap}</span>}
                  </div>
                </button>
              </Card>
            ))}
          </div>
          )}
          </>
        )}
      </motion.div>
    </div>
  );
}
