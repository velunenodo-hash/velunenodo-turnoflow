import { ImageResponse } from "next/og";

// Ícono de la app: un calendario simple sobre el degradado violeta a coral de TurnoFlow.
export const size = { width: 192, height: 192 };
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
          borderRadius: 44,
          backgroundImage: "linear-gradient(135deg, #6d28d9 0%, #be3455 100%)",
        }}
      >
        <svg
          width="132"
          height="132"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4M8.5 15l2.4 2.4 4.6-4.6" />
        </svg>
      </div>
    ),
    size,
  );
}
