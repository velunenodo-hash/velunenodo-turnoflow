import type { MetadataRoute } from "next";

import { NOMBRE_PLATAFORMA } from "../lib/marca";
// Permite instalar la página en el celular. Sin conexión solo aparece el aviso de public/sw.js:
// los turnos nunca se guardan en el dispositivo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NOMBRE_PLATAFORMA,
    short_name: NOMBRE_PLATAFORMA,
    description: "Reservá tu turno online o manejá la agenda de tu negocio.",
    lang: "es-AR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0a0a16",
    theme_color: "#0a0a16",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Explorar negocios", short_name: "Explorar", url: "/explorar" },
      { name: "Mis turnos", url: "/mis-turnos" },
      { name: "Panel de mi negocio", short_name: "Mi panel", url: "/dashboard" },
    ],
  };
}
