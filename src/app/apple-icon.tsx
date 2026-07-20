import { ImageResponse } from "next/og";

// Apple touch icon HPI Studio — grafik performa menanjak + spark, padding aman.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 52%, #06b6d4 100%)",
        }}
      >
        <svg width="118" height="118" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 15.5L9.2 11L13 13.4L19.4 6.6"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g fill="#ffffff" opacity="0.9">
            <rect x="4.6" y="16.4" width="2.6" height="2.6" rx="1" opacity="0.55" />
            <rect x="9.1" y="14" width="2.6" height="5" rx="1" opacity="0.7" />
            <rect x="13.6" y="15.2" width="2.6" height="3.8" rx="1" opacity="0.6" />
            <rect x="18.1" y="11.4" width="2.6" height="7.6" rx="1" />
          </g>
          <circle cx="19.4" cy="6.6" r="2.6" fill="#a5f3fc" />
          <circle cx="19.4" cy="6.6" r="1.3" fill="#ffffff" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
