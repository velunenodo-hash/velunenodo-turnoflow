import type { Metadata } from "next";
import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import InstallHint from "../dashboard/InstallHint";
import MyBookings from "./MyBookings";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
export const metadata: Metadata = {
  title: `Mis turnos | ${NOMBRE_PLATAFORMA}`,
  description: "Los turnos que reservaste desde este dispositivo.",
  robots: { index: false, follow: false },
};

export default function MisTurnosPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/" variant="outline" size="sm">
          Ver negocios
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container pb-16 pt-10 md:pt-16">
        <p className="ui-eyebrow">Tus reservas</p>
        <h1 className="ui-hero-title mt-4 max-w-3xl text-4xl md:text-5xl">Mis turnos</h1>
        <p className="mt-4 max-w-2xl text-[var(--ui-muted)]">
          Acá ves los turnos que reservaste desde este dispositivo. Se guardan solo en este navegador:
          si usás otro celular o borrás los datos del navegador, no van a aparecer.
        </p>

        <InstallHint className="mt-6 max-w-2xl" />

        <MyBookings />
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Inicio" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
