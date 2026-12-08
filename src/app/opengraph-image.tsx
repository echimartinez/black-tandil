import { ImageResponse } from "next/og";

// Imagen que aparece al compartir el link del sitio (WhatsApp, Instagram,
// X, etc.). Las fichas de producto usan la foto del producto en su lugar.
export const alt = "BLACK — Ropa urbana";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#1C1916",
          color: "#fff",
        }}
      >
        <div style={{ fontSize: 40, letterSpacing: 24, color: "rgba(255,255,255,0.8)" }}>SOMOS</div>
        <div style={{ fontSize: 220, fontWeight: 900, letterSpacing: -4, lineHeight: 1 }}>BLACK</div>
        <div style={{ width: 120, height: 6, background: "#C2532B", marginTop: 28 }} />
        <div style={{ fontSize: 30, marginTop: 28, color: "rgba(255,255,255,0.65)", letterSpacing: 4 }}>
          Ropa urbana · Envíos a todo el país
        </div>
      </div>
    ),
    size
  );
}
