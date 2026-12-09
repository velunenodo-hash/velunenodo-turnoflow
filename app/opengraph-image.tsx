import { ImageResponse } from "next/og";

import { NOMBRE_PLATAFORMA } from "../lib/marca";
// Tarjeta que se ve al compartir un link de TurnoFlow por WhatsApp o redes.
// Mismos colores que --tf-bg y --tf-gradient (acá no se pueden usar variables CSS).
export const alt = `${NOMBRE_PLATAFORMA}: turnos online de estética, masajes y manicura`;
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
          justifyContent: "space-between",
          padding: 80,
          backgroundColor: "#0a0a16",
          backgroundImage:
            "radial-gradient(circle at 8% 0%, rgba(109, 40, 217, 0.55), rgba(10, 10, 22, 0) 55%), radial-gradient(circle at 100% 30%, rgba(190, 52, 85, 0.45), rgba(10, 10, 22, 0) 50%)",
          color: "#f5f4fb",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 34, color: "#cbc8dc" }}>{NOMBRE_PLATAFORMA}</div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 132, letterSpacing: -4, lineHeight: 1.05 }}>{NOMBRE_PLATAFORMA}</div>
          <div
            style={{
              display: "flex",
              width: 220,
              height: 14,
              marginTop: 24,
              borderRadius: 999,
              backgroundImage: "linear-gradient(90deg, #6d28d9, #be3455)",
            }}
          />
          <div style={{ display: "flex", marginTop: 36, fontSize: 48, lineHeight: 1.3 }}>
            Turnos online de estética, masajes y manicura
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 34, color: "#cbc8dc" }}>
          Elegí el servicio, el día y la hora desde el celular
        </div>
      </div>
    ),
    size,
  );
}
