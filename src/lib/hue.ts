/**
 * Peta warna aksen per "hue" dengan kelas Tailwind LITERAL (bukan dirangkai dinamis),
 * supaya Tailwind v4 JIT mendeteksinya saat scan source.
 */
export interface HueClasses {
  text: string;
  bg: string;
  border: string;
  dot: string;
  gradient: string;
}

const MAP: Record<string, HueClasses> = {
  blue: { text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", dot: "bg-blue-500", gradient: "from-blue-500 to-indigo-600" },
  indigo: { text: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20", dot: "bg-indigo-500", gradient: "from-indigo-500 to-violet-600" },
  sky: { text: "text-sky-400", bg: "bg-sky-500/10", border: "border-sky-500/20", dot: "bg-sky-500", gradient: "from-sky-500 to-blue-600" },
  cyan: { text: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/20", dot: "bg-cyan-500", gradient: "from-cyan-500 to-sky-600" },
  violet: { text: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20", dot: "bg-violet-500", gradient: "from-violet-500 to-purple-600" },
  emerald: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", dot: "bg-emerald-500", gradient: "from-emerald-500 to-teal-600" },
  amber: { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", dot: "bg-amber-500", gradient: "from-amber-500 to-orange-600" },
  rose: { text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20", dot: "bg-rose-500", gradient: "from-rose-500 to-pink-600" },
};

export function hue(name: string): HueClasses {
  return MAP[name] ?? MAP.blue;
}
