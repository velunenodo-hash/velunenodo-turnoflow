import type { MetadataRoute } from "next";

// Vercel informa el dominio principal del proyecto; fuera de Vercel se usa el publicado.
const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "velunenodo-turnoflow.vercel.app"}`;

// Los buscadores pueden ver todo menos el panel de los dueños y el ingreso.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/ingresar"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
