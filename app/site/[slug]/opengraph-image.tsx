import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getSiteBusiness } from "../../../lib/siteBusiness";

import { NOMBRE_PLATAFORMA } from "../../../lib/marca";
// Tarjeta que se ve al compartir el link de un negocio: nombre, rubro, barrio y su color.
export const alt = "Reservá tu turno online";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Se rearma cada 30 s, igual que la página del negocio.
export const revalidate = 30;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const business = await getSiteBusiness((await params).slug);

  if (!business) {
    notFound();
  }

  const { name, rubro, city, accent } = business;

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
          backgroundImage: `linear-gradient(135deg, ${accent.main} 0%, ${accent.to} 100%)`,
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 38 }}>{`${rubro} · ${city}`}</div>

        <div style={{ display: "flex", fontSize: name.length > 18 ? 96 : 128, letterSpacing: -3, lineHeight: 1.1 }}>
          {name}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              padding: "22px 44px",
              borderRadius: 999,
              backgroundColor: "#ffffff",
              color: accent.main,
              fontSize: 42,
            }}
          >
            Reservá tu turno online
          </div>
          <div style={{ display: "flex", fontSize: 32 }}>{NOMBRE_PLATAFORMA}</div>
        </div>
      </div>
    ),
    size,
  );
}
