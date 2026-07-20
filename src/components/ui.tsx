import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";

// Tooltip bantuan dipindah ke komponen client terpisah (portal + fixed position)
// agar tidak terpotong container ber-overflow. Re-export supaya impor lama tetap jalan.
export { HelpTip } from "./HelpTip";

/**
 * Banner "Maksud & Tujuan" — dipasang konsisten di setiap halaman agar
 * pengguna paham fungsi & sasaran tiap layar.
 */
export function PagePurpose({
  maksud,
  tujuan,
  className,
}: {
  maksud: string;
  tujuan: string;
  className?: string;
}) {
  return (
    <Card className={cn("p-4 bg-gradient-to-br from-blue-500/[0.04] to-transparent", className)}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
          <Compass className="w-4 h-4 text-blue-400" />
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex gap-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 shrink-0 w-12 pt-0.5">Maksud</span>
            <p className="text-[11px] text-[var(--foreground)] leading-relaxed">{maksud}</p>
          </div>
          <div className="flex gap-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 shrink-0 w-12 pt-0.5">Tujuan</span>
            <p className="text-[11px] text-[var(--foreground)] leading-relaxed">{tujuan}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("bg-[var(--bg-card)] border border-[var(--border)] rounded-xl", className)}>
      {children}
    </div>
  );
}

export function Pill({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border",
        className
      )}
    >
      {children}
    </span>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">
      {children}
    </p>
  );
}

/** Badge kode human-ID engagement (mis. ENG-2026-001). */
export function CodeBadge({ code, className }: { code?: string | null; className?: string }) {
  if (!code) return null;
  return (
    <span className={`inline-flex items-center rounded-md bg-[var(--bg-card2)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-tight text-[var(--muted)] ${className ?? ""}`}>
      {code}
    </span>
  );
}

/** Placeholder loading dengan shimmer. `className` menentukan ukuran/bentuk. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton", className)} />;
}

/** Skeleton daftar kartu — meniru layout baris (chevron/ikon + 2 baris teks + meta). */
export function SkeletonList({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} role="status" aria-label="Memuat…" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 flex items-center gap-3">
          <Skeleton className="w-4 h-4 shrink-0 rounded" />
          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-2.5 w-1/2" />
          </div>
          <Skeleton className="h-3 w-14 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton baris tabel — n baris × kolom bar. */
export function SkeletonTable({ rows = 4, cols = 4, className }: { rows?: number; cols?: number; className?: string }) {
  return (
    <div className={cn("space-y-2 py-1", className)} role="status" aria-label="Memuat…" aria-busy="true">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-3">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className={cn("h-3", c === 0 ? "flex-[2]" : "flex-1")} />
          ))}
        </div>
      ))}
    </div>
  );
}
