import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import BusinessDirectory from "./components/BusinessDirectory";
import ForBusinesses from "./components/ForBusinesses";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import { businesses, getFeaturedBusinesses } from "../data/businesses";

const title = "Velune Nodo | Turnos online de estética, masajes y manicura";
const description =
  "Elegí un negocio de cuidado personal, mirá sus servicios y precios y reservá tu turno online.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

export default async function Home() {
  // Se arma en cada visita: los filtros vienen en la dirección y el orden de los destacados cambia
  // cada día. (Armada de antemano, al volver al inicio reaparecían filtros viejos.)
  await connection();

  // QA_NOT_FEATURED lo usa solo la prueba automática, para ver cómo queda un negocio no destacado.
  const list = businesses.map((business) =>
    business.slug === process.env.QA_NOT_FEATURED ? { ...business, featured: false } : business,
  );

  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand="Velune Nodo">
        {/* Discreto a propósito: la portada es para quien viene a reservar */}
        <Link
          href="/ingresar"
          className="flex min-h-11 items-center text-sm font-semibold text-[var(--ui-muted)] underline-offset-4 hover:underline"
        >
          Soy un negocio
        </Link>
      </SiteHeader>

      <main>
        <div className="relative">
          <div className="ui-glow" />

          <section className="ui-container relative pb-8 pt-10 md:pb-10 md:pt-20">
            <p className="ui-eyebrow">Cuidado personal</p>

            <h1 className="ui-hero-title mt-4 max-w-3xl">
              Encontrá tu lugar y reservá <span className="ui-gradient-text">tu turno online</span>
            </h1>

            <p className="ui-lead mt-5 max-w-2xl">
              Estética, masajes, manicura, depilación y más. Elegí un negocio,
              mirá sus servicios y reservá sin esperar respuesta por WhatsApp.
            </p>
          </section>

          <BusinessDirectory businesses={list} featured={getFeaturedBusinesses(new Date(), list)} />
        </div>

        <ForBusinesses />
      </main>

      <SiteFooter
        links={[
          { href: "/negocios", label: "Para negocios" },
          { href: "/ingresar", label: "Ingresar al panel" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        Velune Nodo · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
