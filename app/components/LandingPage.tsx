import type { Metadata } from "next";
import Link from "next/link";
import type { Landing } from "../../lib/landing";
import BusinessCard from "./BusinessCard";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
export function landingMetadata(page: Landing | null): Metadata {
  if (!page) return { title: `Página no encontrada | ${NOMBRE_PLATAFORMA}` };
  const title = `${page.heading} | ${NOMBRE_PLATAFORMA}`;
  return {
    title,
    description: page.description,
    openGraph: { title, description: page.description, type: "website", locale: "es_AR" },
    robots: page.onlyExamples ? { index: false, follow: true } : undefined,
  };
}

export default function LandingPage({ page }: { page: Landing }) {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA} />

      <main className="ui-container pb-14 pt-8 lg:pt-14">
        <h1 className="ui-hero-title max-w-3xl">{page.heading}</h1>
        <p data-testid="landing-intro" className="ui-lead mt-5 max-w-2xl">
          {page.intro}
        </p>
        {page.list.some((business) => business.example) && (
          <p className="ui-card mt-5 max-w-2xl px-4 py-3 text-sm leading-6">
            Hay negocios ficticios de ejemplo: sus turnos no se atienden de verdad.
          </p>
        )}

        <ul data-testid="landing-list" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {page.list.map((business) => (
            <li key={business.slug}>
              <BusinessCard business={business} featured={false} />
            </li>
          ))}
        </ul>

        <nav aria-label="Búsquedas relacionadas" className="mt-10">
          <h2 className="ui-section-title">Seguir buscando</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {page.related.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="ui-btn ui-btn-outline ui-btn-sm">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver todos los negocios" },
          { href: "/para-clientes", label: "Para clientes" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
