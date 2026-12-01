import type { Metadata } from "next";
import BusinessDirectory from "./components/BusinessDirectory";
import ButtonLink from "./components/ButtonLink";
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

// El orden de los destacados cambia cada día: la portada se vuelve a armar cada hora.
export const revalidate = 3600;

export default function Home() {
  // QA_NOT_FEATURED lo usa solo la prueba automática, para ver cómo queda un negocio no destacado.
  const list = businesses.map((business) =>
    business.slug === process.env.QA_NOT_FEATURED ? { ...business, featured: false } : business,
  );

  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand="Velune Nodo">
        <ButtonLink href="/ingresar" variant="outline" size="sm">
          Soy un negocio
        </ButtonLink>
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

        <section className="ui-container pb-14">
          <div className="ui-card-glass relative overflow-hidden p-6 md:flex md:items-center md:justify-between md:gap-8 md:p-10">
            <div className="ui-glow" />

            <div className="relative">
              <p className="ui-eyebrow">Para negocios</p>

              <h2 className="mt-3 max-w-xl text-2xl font-bold md:text-3xl">
                ¿Tenés un negocio? Organizá tus turnos con TurnoFlow
              </h2>
            </div>

            <ButtonLink href="/negocios" className="relative mt-6 shrink-0 md:mt-0">
              Conocer TurnoFlow
            </ButtonLink>
          </div>
        </section>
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
