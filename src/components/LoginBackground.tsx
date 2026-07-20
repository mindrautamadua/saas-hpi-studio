"use client";

import { useEffect, useRef } from "react";

/**
 * Background animasi untuk halaman login: jaringan partikel (constellation)
 * yang melayang dan saling terhubung — metafora visual dari analisis kausal
 * (gejala → faktor → akar masalah). Digambar di <canvas> dengan
 * requestAnimationFrame, sadar tema, hemat resource, dan menghormati
 * prefers-reduced-motion.
 */
export function LoginBackground({ isLight }: { isLight: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Simpan tema di ref supaya loop animasi membaca nilai terbaru tanpa restart.
  const isLightRef = useRef(isLight);
  isLightRef.current = isLight;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    type Node = { x: number; y: number; vx: number; vy: number; r: number };
    let nodes: Node[] = [];

    // Parallax target (mengikuti kursor, di-ease).
    const pointer = { x: 0.5, y: 0.5 };
    const eased = { x: 0.5, y: 0.5 };

    function rand(min: number, max: number) {
      // Hindari Math.random di SSR — komponen client-only, aman dipakai di efek.
      return min + Math.random() * (max - min);
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Kepadatan node mengikuti luas layar, dibatasi agar tetap ringan.
      const count = Math.min(72, Math.max(28, Math.floor((width * height) / 22000)));
      nodes = Array.from({ length: count }, () => ({
        x: rand(0, width),
        y: rand(0, height),
        vx: rand(-0.22, 0.22),
        vy: rand(-0.22, 0.22),
        r: rand(1.1, 2.6),
      }));
    }

    const LINK_DIST = 150;

    function draw() {
      const light = isLightRef.current;
      ctx!.clearRect(0, 0, width, height);

      // Ease parallax.
      eased.x += (pointer.x - eased.x) * 0.05;
      eased.y += (pointer.y - eased.y) * 0.05;
      const shiftX = (eased.x - 0.5) * 36;
      const shiftY = (eased.y - 0.5) * 36;

      const nodeColor = light ? "59, 130, 246" : "96, 165, 250"; // blue-500 / blue-400
      const lineColor = light ? "79, 70, 229" : "129, 140, 248"; // indigo-600 / indigo-400

      // Garis penghubung.
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK_DIST) {
            const alpha = (1 - dist / LINK_DIST) * (light ? 0.28 : 0.34);
            ctx!.strokeStyle = `rgba(${lineColor}, ${alpha})`;
            ctx!.lineWidth = 1;
            ctx!.beginPath();
            ctx!.moveTo(a.x + shiftX, a.y + shiftY);
            ctx!.lineTo(b.x + shiftX, b.y + shiftY);
            ctx!.stroke();
          }
        }
      }

      // Node + halo.
      for (const n of nodes) {
        const px = n.x + shiftX;
        const py = n.y + shiftY;
        const glow = ctx!.createRadialGradient(px, py, 0, px, py, n.r * 4);
        glow.addColorStop(0, `rgba(${nodeColor}, ${light ? 0.55 : 0.7})`);
        glow.addColorStop(1, `rgba(${nodeColor}, 0)`);
        ctx!.fillStyle = glow;
        ctx!.beginPath();
        ctx!.arc(px, py, n.r * 4, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.fillStyle = `rgba(${nodeColor}, ${light ? 0.9 : 1})`;
        ctx!.beginPath();
        ctx!.arc(px, py, n.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      if (!reduceMotion) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = width + 20;
          else if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          else if (n.y > height + 20) n.y = -20;
        }
      }
    }

    let raf = 0;
    function loop() {
      draw();
      raf = requestAnimationFrame(loop);
    }

    function onResize() {
      build();
    }
    function onPointerMove(e: PointerEvent) {
      pointer.x = e.clientX / window.innerWidth;
      pointer.y = e.clientY / window.innerHeight;
    }

    build();
    if (reduceMotion) {
      draw(); // satu frame statis
    } else {
      loop();
    }
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="absolute inset-0 h-full w-full"
    />
  );
}
