import type { Metadata } from "next";
import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import { FREE_MONTHLY_BOOKINGS, PLAN_ROWS } from "../../lib/plans";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
const WHATSAPP_URL = "https://wa.me/5491157501801?text=Hola%2C%20quiero%20consultar%20por%20los%20planes%20de%20Velune%20Nodo";

const title = `Planes para negocios | ${NOMBRE_PLATAFORMA}`;
const description = `Plan gratis con hasta ${FREE_MONTHLY_BOOKINGS} turnos por mes y plan pago sin límite. Borrador: los precios se consultan.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

const plans = [
  { key: "free", name: "Gratis", price: "Sin costo" },
  { key: "paid", name: "Pago", price: "Consultá" },
] as const;

export default function PlansPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/ingresar" variant="outline" size="sm">
          Ingresar
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container pb-14 pt-8 lg:pt-16">
        <p className="ui-badge">Borrador</p>
        <h1 className="ui-hero-title mt-5">Planes para tu negocio</h1>
        <p data-testid="plans-draft" className="ui-lead mt-5 max-w-2xl">
          Esto es un borrador: todavía no se cobra nada y las funciones de cada plan pueden cambiar. Hoy los límites
          de esta tabla no se aplican.
        </p>

        <div data-testid="plans" className="mt-8 grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <section key={plan.key} aria-labelledby={`plan-${plan.key}`} className="ui-card p-5 sm:p-6">
              <h2 id={`plan-${plan.key}`} className="text-2xl font-bold">
                {plan.name}
              </h2>
              <p className="mt-1 text-lg font-semibold text-[var(--ui-accent)]">{plan.price}</p>
              <dl className="mt-4 divide-y divide-[var(--ui-border)]">
                {PLAN_ROWS.map((row) => (
                  <div key={row.feature} className="flex flex-wrap justify-between gap-x-4 py-3">
                    <dt className="text-[var(--ui-muted)]">{row.feature}</dt>
                    <dd className="font-semibold">{row[plan.key]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <ButtonLink href={WHATSAPP_URL} className="mt-8 w-full sm:w-auto">
          Consultar por WhatsApp
        </ButtonLink>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/para-negocios", label: "Sumá tu negocio" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Reservá turnos online en negocios de cuidado personal
      </SiteFooter>
    </div>
  );
}
