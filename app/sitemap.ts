import type { MetadataRoute } from "next";
import { businesses } from "../data/businesses";

// Vercel informa el dominio principal del proyecto; fuera de Vercel se usa el publicado.
const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "velunenodo-turnoflow.vercel.app"}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/negocios", "/para-negocios", ...businesses.map((business) => `/site/${business.slug}`)];

  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
