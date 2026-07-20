"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Ikon bantuan dengan tooltip hover/focus. `content` boleh teks atau ReactNode.
 *
 * Tooltip dirender via portal ke <body> dengan posisi `fixed`, sehingga tidak
 * terpotong oleh container ber-`overflow` (mis. tabel yang bisa di-scroll).
 * Posisi horizontal otomatis dijepit agar tetap di dalam viewport.
 */
export function HelpTip({ content, className }: { content: React.ReactNode; className?: string }) {
  const iconRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const WIDTH = 288; // w-72
  const MARGIN = 8;

  useLayoutEffect(() => {
    if (!open || !iconRef.current) return;
    const r = iconRef.current.getBoundingClientRect();
    const maxLeft = window.innerWidth - WIDTH - MARGIN;
    const left = Math.max(MARGIN, Math.min(r.left, maxLeft));
    setPos({ top: r.bottom + 6, left });
  }, [open]);

  return (
    <span
      ref={iconRef}
      className={cn("relative inline-flex align-middle", className)}
      tabIndex={0}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <HelpCircle className="w-3.5 h-3.5 text-[var(--muted)] hover:text-[var(--foreground)] cursor-help transition-colors" />
      {open && typeof document !== "undefined" && createPortal(
        <span
          role="tooltip"
          style={{ position: "fixed", top: pos.top, left: pos.left, width: WIDTH, maxWidth: "calc(100vw - 16px)" }}
          className="pointer-events-none z-[100] rounded-lg border border-[var(--border-md)] bg-[var(--bg-card)] p-3 text-[11px] font-normal normal-case text-left leading-relaxed text-[var(--foreground)] shadow-elevated"
        >
          {content}
        </span>,
        document.body,
      )}
    </span>
  );
}
