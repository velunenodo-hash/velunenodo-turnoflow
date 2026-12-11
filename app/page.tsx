import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { connection } from "next/server";
import Link from "next/link";
import BusinessDirectory from "./components/BusinessDirectory";
import ButtonLink from "./components/ButtonLink";
import HomeForBusinesses from "./components/HomeForBusinesses";
import HomeHowItWorks from "./components/HomeHowItWorks";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import { businesses, getFeaturedBusinesses } from "../data/businesses";
import { getRatings } from "../lib/ratings";

import { NOMBRE_PLATAFORMA } from "../lib/marca";
const title = `${NOMBRE_PLATAFORMA} | Turnos online de estética, masajes y manicura`;
const description =
  "Elegí un negocio de cuidado personal, mirá sus servicios y precios y reservá tu turno online.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

export default async function Home() {
  // La portada se arma en cada visita. No volver a armarla de antemano: los filtros viven en la
  // dirección y Next guardaba la primera, así que tocar el logo traía de vuelta filtros viejos.
  // (De paso, el orden de los destacados cambia justo con el día.)
  await connection();

  // QA_NOT_FEATURED lo usa solo la prueba automática, para ver cómo queda un negocio no destacado.
  const list = businesses.map((business) =>
    business.slug === process.env.QA_NOT_FEATURED ? { ...business, featured: false } : business,
  );

  const ratings = await getRatings();
  const spotlight = getFeaturedBusinesses(new Date(), list, ratings).slice(0, 2);

  return (
    <div className="home-page theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/ingresar" variant="outline" size="sm">
          Soy un negocio
        </ButtonLink>
      </SiteHeader>

      <main>
        <div className="relative">
          <div className="ui-glow" />

          <section className="ui-container relative grid items-center gap-10 pb-8 pt-10 md:pb-10 md:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
            <div>
            <p className="ui-eyebrow ui-enter">Cuidado personal</p>

            <h1 className="ui-hero-title ui-enter mt-4 max-w-3xl" style={{ "--enter-delay": "0.1s" } as CSSProperties}>
              Encontrá tu lugar y reservá <span className="ui-gradient-text">tu turno online</span>
            </h1>

            <p className="ui-lead ui-enter mt-5 max-w-2xl" style={{ "--enter-delay": "0.2s" } as CSSProperties}>
              Estética, masajes, manicura, depilación y más. Elegí un negocio,
              mirá sus servicios y reservá sin esperar respuesta por WhatsApp.
            </p>
            </div>

            {/* Solo en pantalla ancha: la mitad derecha muestra dos negocios en vez de quedar vacía */}
            <ul data-testid="home-spotlight" className="ui-enter hidden gap-4 lg:grid" style={{ "--enter-delay": "0.3s" } as CSSProperties}>
              {spotlight.map((business) => (
                <li key={business.slug}>
                  <Link
                    href={`/explorar/${business.slug}`}
                    data-testid="home-spotlight-item"
                    style={{ backgroundImage: `linear-gradient(160deg, ${business.accent.main}, ${business.accent.to})` }}
                    className="ui-card ui-card-hover flex min-h-36 flex-col justify-end p-5 text-white"
                  >
                    <span className="ui-serif-title text-2xl leading-tight">{business.name}</span>
                    <span className="mt-1 text-sm font-semibold">
                      {business.rubro} · {business.city}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {list.some((business) => business.example) && (
            <div className="ui-container relative pb-4">
              <p data-testid="example-banner" className="ui-card px-4 py-3 text-sm leading-6 md:max-w-3xl">
                Estos negocios son ficticios y están de ejemplo para mostrar cómo funciona {NOMBRE_PLATAFORMA}. Los turnos que
                pidas acá no se atienden de verdad.
              </p>
            </div>
          )}

          <BusinessDirectory businesses={list} featured={getFeaturedBusinesses(new Date(), list, ratings)} ratings={ratings} />
        </div>

        <HomeHowItWorks />

        <HomeForBusinesses />
      </main>

      <SiteFooter
        links={[
          { href: "/mis-turnos", label: "Mis turnos" },
          { href: "/negocios", label: "Para negocios" },
          { href: "/para-clientes", label: "Para clientes" },
          { href: "/ingresar", label: "Ingresar al panel" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
