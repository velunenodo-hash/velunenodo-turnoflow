import type { Metadata } from "next";
import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
const title = `Reservar por ${NOMBRE_PLATAFORMA} | Para clientes`;
const description = "Mirá los horarios libres, reservá sin crear una cuenta y encontrá tus turnos en «Mis turnos».";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

// Solo lo que ya funciona hoy. Las reseñas se suman acá recién cuando estén activas.
const reasons = [
  { title: "Ves los horarios libres", text: "Elegís servicio, profesional, día y horario entre los que están disponibles." },
  { title: "No hace falta crear una cuenta", text: "Para reservar alcanza con tu nombre y tu teléfono." },
  { title: "Tus turnos, a mano", text: "En «Mis turnos» los ves desde el mismo celular o computadora donde reservaste." },
  { title: "Reservás a cualquier hora", text: "Sin esperar que te contesten un mensaje. El turno queda pendiente hasta que el negocio lo confirme." },
];

export default function ForClientsPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA} />

      <main className="ui-container pb-14 pt-8 lg:pt-16">
        <p className="ui-badge">Para clientes</p>
        <h1 className="ui-hero-title mt-5 max-w-3xl">Reservá tu turno sin vueltas</h1>

        <ul data-testid="client-reasons" className="mt-8 grid gap-4 sm:grid-cols-2">
          {reasons.map((reason) => (
            <li key={reason.title} className="ui-card p-6">
              <h2 className="text-xl font-bold">{reason.title}</h2>
              <p className="mt-2 leading-7 text-[var(--ui-muted)]">{reason.text}</p>
            </li>
          ))}
        </ul>

        <ButtonLink href="/" className="mt-8 w-full sm:w-auto">
          Buscar negocios
        </ButtonLink>
      </main>

      <SiteFooter
        links={[
          { href: "/mis-turnos", label: "Mis turnos" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
