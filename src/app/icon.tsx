import { ImageResponse } from "next/og";

// Favicon HPI Studio — grafik performa menanjak + spark di atas tile gradient
// brand (indigo→blue→cyan). Bentuk sederhana & tebal agar tetap terbaca di 16px.
export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 12,
          background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 52%, #06b6d4 100%)",
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
          {/* garis tren menanjak */}
          <path
            d="M4 15.5L9.2 11L13 13.4L19.4 6.6"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* batang performa */}
          <g fill="#ffffff" opacity="0.9">
            <rect x="4.6" y="16.4" width="2.6" height="2.6" rx="1" opacity="0.55" />
            <rect x="9.1" y="14" width="2.6" height="5" rx="1" opacity="0.7" />
            <rect x="13.6" y="15.2" width="2.6" height="3.8" rx="1" opacity="0.6" />
            <rect x="18.1" y="11.4" width="2.6" height="7.6" rx="1" />
          </g>
          {/* spark puncak */}
          <circle cx="19.4" cy="6.6" r="2.6" fill="#a5f3fc" />
          <circle cx="19.4" cy="6.6" r="1.3" fill="#ffffff" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
