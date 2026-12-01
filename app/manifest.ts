import type { MetadataRoute } from "next";

// Permite "Agregar a pantalla de inicio" en el celular (panel y sitios). Sin service worker:
// no funciona sin conexión, solo se instala como acceso directo con su ícono.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Velune Nodo | TurnoFlow",
    short_name: "Velune Nodo",
    description: "Reservá tu turno online o manejá la agenda de tu negocio.",
    lang: "es-AR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0a0a16",
    theme_color: "#0a0a16",
    icons: [{ src: "/icon", sizes: "192x192", type: "image/png", purpose: "any" }],
  };
}
