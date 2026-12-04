import type { MetadataRoute } from "next";
import { businesses } from "../data/businesses";
import { landingPaths } from "../lib/landing";

// Vercel informa el dominio principal del proyecto; fuera de Vercel se usa el publicado.
const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "velunenodo-turnoflow.vercel.app"}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/explorar", "/negocios", "/para-negocios", "/planes", "/para-clientes", "/ayuda", "/ayuda/primeros-pasos", ...businesses.filter((business) => !business.example).map((business) => `/site/${business.slug}`), ...landingPaths()];

  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
