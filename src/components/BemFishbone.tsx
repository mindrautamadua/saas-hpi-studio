"use client";

import { BEM_FACTORS } from "@/data/bemKnowledge";
import { hue } from "@/lib/hue";
import type { FactorResponse } from "@/lib/data";

/** severity 0–100 dari skor faktor (1–5); skor rendah → severity tinggi. 0 = belum dinilai. */
export function severityOf(score: number): number {
  if (!score || score <= 0) return 0;
  return Math.round(((5 - score) / 4) * 100);
}

function sevColor(sev: number): string {
  if (sev >= 60) return "text-red-400";
  if (sev >= 35) return "text-amber-400";
  if (sev > 0) return "text-emerald-400";
  return "text-[var(--muted)]";
}

function Branch({ factorKey, responses }: { factorKey: string; responses: Record<string, FactorResponse> }) {
  const f = BEM_FACTORS.find((x) => x.key === factorKey)!;
  const h = hue(f.hue);
  const r = responses[f.key];
  const sev = severityOf(r?.score ?? 0);
  const causes = r?.causes ?? [];
  return (
    <div className={`rounded-lg border ${h.border} ${h.bg} p-2.5`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[11px] font-bold ${h.text}`}>{f.name}</span>
        <span className={`text-[11px] font-bold ${sevColor(sev)}`}>{sev > 0 ? `${sev}` : "—"}</span>
      </div>
      {causes.length > 0 ? (
        <ul className="mt-1.5 space-y-0.5">
          {causes.map((c) => (
            <li key={c} className="text-[10px] text-[var(--foreground)] flex gap-1.5 items-start">
              <span className={`mt-[5px] w-1 h-1 rounded-full ${h.dot} shrink-0`} />
              <span className="leading-snug break-words">{c}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[10px] text-[var(--muted)] mt-1.5">belum ada cause dicentang</p>
      )}
    </div>
  );
}

export function BemFishbone({ responses }: { responses: Record<string, FactorResponse> }) {
  const env = BEM_FACTORS.filter((f) => f.category === "environment").map((f) => f.key);
  const ind = BEM_FACTORS.filter((f) => f.category === "individual").map((f) => f.key);
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[10px] font-semibold text-sky-400 uppercase tracking-wider mb-2">Environment Factors</p>
        <div className="grid md:grid-cols-3 gap-2">
          {env.map((k) => <Branch key={k} factorKey={k} responses={responses} />)}
        </div>
      </div>

      {/* spine */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--border-md)] to-[var(--border-md)]" />
        <span className="text-[10px] font-bold text-[var(--foreground)] px-3 py-1 rounded-full bg-[var(--bg-card2)] border border-[var(--border-md)] whitespace-nowrap">
          PERFORMANCE GAP
        </span>
        <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[var(--border-md)] to-[var(--border-md)]" />
      </div>

      <div>
        <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider mb-2">Individual Factors</p>
        <div className="grid md:grid-cols-3 gap-2">
          {ind.map((k) => <Branch key={k} factorKey={k} responses={responses} />)}
        </div>
      </div>
    </div>
  );
}
