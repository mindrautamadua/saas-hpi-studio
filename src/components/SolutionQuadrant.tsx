"use client";

import type { Solution } from "@/lib/data";

/**
 * Solutions Quadrant (hal. 81): sumbu X = Biaya (kiri Murah → kanan Mahal),
 * sumbu Y = Impact (atas Tinggi → bawah Rendah). Hanya plot solusi yang
 * impact & biaya-nya sudah dinilai. Kuadran kiri-atas = prioritas (Quick Win).
 */
export function SolutionQuadrant({ solutions }: { solutions: Solution[] }) {
  const plotted = solutions
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.score_impact > 0 && s.score_cost > 0);

  return (
    <div>
      <div className="flex gap-3">
        {/* Y axis label */}
        <div className="flex flex-col items-center justify-between py-2 shrink-0">
          <span className="text-[9px] text-emerald-400 font-semibold">Impact tinggi</span>
          <span className="text-[10px] text-[var(--muted)] font-semibold [writing-mode:vertical-rl] rotate-180">IMPACT</span>
          <span className="text-[9px] text-[var(--muted)]">rendah</span>
        </div>

        <div className="flex-1">
          <div className="relative w-full aspect-[16/10] rounded-lg border border-[var(--border-md)] overflow-hidden bg-[var(--bg-card2)]">
            {/* quadrant cells */}
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
              <div className="border-r border-b border-[var(--border)] bg-emerald-500/[0.05] flex items-start justify-start p-2">
                <span className="text-[9px] font-semibold text-emerald-400">Prioritas · Quick Win</span>
              </div>
              <div className="border-b border-[var(--border)] flex items-start justify-end p-2">
                <span className="text-[9px] font-semibold text-amber-400">Major Project</span>
              </div>
              <div className="border-r border-[var(--border)] flex items-end justify-start p-2">
                <span className="text-[9px] font-semibold text-[var(--muted)]">Fill-in / Nice to have</span>
              </div>
              <div className="flex items-end justify-end p-2">
                <span className="text-[9px] font-semibold text-red-400">Pertimbangkan ulang</span>
              </div>
            </div>

            {/* points */}
            {plotted.map(({ s, i }) => {
              const costFrac = (5 - s.score_cost) / 4; // murah → 0 (kiri)
              const impactFrac = (s.score_impact - 1) / 4; // tinggi → 1 (atas)
              const left = 6 + costFrac * 88;
              const top = 6 + (1 - impactFrac) * 88;
              const best = s.score_impact >= 4 && s.score_cost >= 4;
              return (
                <div
                  key={s.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${left}%`, top: `${top}%` }}
                  title={s.name}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-md ${best ? "bg-emerald-500 ring-2 ring-emerald-300/40" : s.is_selected ? "bg-blue-500" : "bg-slate-500"}`}>
                    {i + 1}
                  </div>
                </div>
              );
            })}
          </div>

          {/* X axis label */}
          <div className="flex items-center justify-between mt-1 px-1">
            <span className="text-[9px] text-emerald-400 font-semibold">Murah</span>
            <span className="text-[10px] text-[var(--muted)] font-semibold">BIAYA</span>
            <span className="text-[9px] text-red-400 font-semibold">Mahal</span>
          </div>
        </div>
      </div>

      {/* legend */}
      {plotted.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-x-4 gap-y-1 mt-3">
          {plotted.map(({ s, i }) => (
            <div key={s.id} className="flex items-center gap-2 text-[11px]">
              <span className="w-4 h-4 rounded-full bg-slate-500 text-white text-[9px] font-bold flex items-center justify-center shrink-0">{i + 1}</span>
              <span className="text-[var(--foreground)] truncate">{s.name}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-[var(--muted)] mt-3 text-center">Nilai Impact &amp; Biaya tiap solusi untuk memplot kuadran.</p>
      )}
    </div>
  );
}
