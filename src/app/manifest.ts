import type { MetadataRoute } from "next";

// Web App Manifest (Next.js menghasilkan /manifest.webmanifest & menautkannya otomatis).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "HPI Studio — Business Performance Consultant",
    short_name: "HPI Studio",
    description:
      "Workbench Business Improvement Consultant — analisis akar masalah performa berbasis Behavior Engineering Model (BEM).",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    lang: "id",
    dir: "ltr",
    categories: ["business", "productivity"],
    background_color: "#070b15",
    theme_color: "#070b15",
    icons: [
      { src: "/icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512x512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
