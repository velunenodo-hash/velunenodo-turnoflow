import { ImageResponse } from "next/og";
import { formatPrice } from "../../../../lib/format";
import { getSiteBusiness } from "../../../../lib/siteBusiness";
import { nameFontSize, SOCIAL_FORMATS, SOCIAL_TEMPLATES, type SocialFormat, type SocialTemplate } from "../../../../lib/socialImages";

// Imágenes para Instagram/TikTok. Solo usan datos que ya son públicos en la página del negocio.
// /api/redes/<slug>?formato=publicacion|historia&plantilla=color|claro|servicio&servicio=<id>
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = await getSiteBusiness(slug);
  const query = new URL(request.url).searchParams;
  const format = query.get("formato") ?? "publicacion";
  const template = query.get("plantilla") ?? "color";

  if (!business || !Object.hasOwn(SOCIAL_FORMATS, format) || !Object.hasOwn(SOCIAL_TEMPLATES, template)) {
    return new Response("No existe", { status: 404 });
  }

  const { width, height } = SOCIAL_FORMATS[format as SocialFormat];
  const { name, rubro, city, accent } = business;
  const services = business.categories.flatMap((category) => category.services);
  const service = services.find((item) => String(item.id) === query.get("servicio")) ?? services[0];
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || new URL(request.url).host;
  const light = (template as SocialTemplate) === "claro";
  const featured = (template as SocialTemplate) === "servicio";
  const story = format === "historia";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          // En las historias, arriba y abajo quedan los botones de la aplicación: se deja aire.
          padding: story ? "220px 90px" : "90px",
          backgroundColor: light ? accent.soft : accent.main,
          backgroundImage: light ? "none" : `linear-gradient(160deg, ${accent.main} 0%, ${accent.to} 100%)`,
          color: light ? "#1f1630" : "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 40 }}>{`${rubro} · ${city}`}</div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: nameFontSize(name), lineHeight: 1.1, color: light ? accent.main : "#ffffff" }}>
            {name}
          </div>

          {service && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                marginTop: 56,
                padding: featured ? "48px" : "0",
                borderRadius: 36,
                backgroundColor: featured ? "#ffffff" : "transparent",
                color: featured ? "#1f1630" : light ? "#1f1630" : "#ffffff",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", fontSize: featured ? 72 : 52, lineHeight: 1.15 }}>{service.name}</div>
              <div style={{ display: "flex", marginTop: 16, fontSize: featured ? 56 : 40, color: featured ? accent.main : light ? "#1f1630" : "#ffffff" }}>
                {`${formatPrice(service.price)} · ${service.duration}`}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div
            style={{
              display: "flex",
              padding: "26px 52px",
              borderRadius: 999,
              backgroundColor: light ? accent.main : "#ffffff",
              color: light ? "#ffffff" : accent.main,
              fontSize: 48,
            }}
          >
            Reservá tu turno online
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 32, fontSize: 34, wordBreak: "break-all" }}>
            {`${host}/site/${slug}`}
          </div>
        </div>
      </div>
    ),
    {
      width,
      height,
      headers: {
        "content-disposition": `attachment; filename="${slug}-${format}-${template}.png"`,
        "cache-control": "public, max-age=60",
      },
    },
  );
}
