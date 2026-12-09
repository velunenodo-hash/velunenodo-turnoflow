import type { Metadata } from "next";
import ButtonLink from "../components/ButtonLink";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import FaqList from "./FaqList";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
// WhatsApp de contacto de TurnoFlow (si queda vacío, no se muestra el botón)
const WHATSAPP_URL = `https://wa.me/5491157501801?text=Hola%2C%20necesito%20ayuda%20con%20${encodeURIComponent(NOMBRE_PLATAFORMA)}`;

const title = `Ayuda y preguntas frecuentes | ${NOMBRE_PLATAFORMA}`;
const description = `Respuestas para quienes reservan turnos y para quienes tienen un negocio en ${NOMBRE_PLATAFORMA}.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

export default function HelpPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/" variant="outline" size="sm">
          Ver negocios
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container pb-14 pt-8 lg:pt-16">
        <div className="mx-auto max-w-3xl">
          <h1 className="ui-hero-title">Ayuda</h1>
          <ButtonLink href="/ayuda/primeros-pasos" variant="outline" className="mt-6 w-full sm:w-auto">
            Armá tu página en 5 minutos
          </ButtonLink>
          <FaqList />
          {WHATSAPP_URL && (
            <ButtonLink href={WHATSAPP_URL} className="mt-10 w-full sm:w-auto">
              Escribirnos por WhatsApp
            </ButtonLink>
          )}
        </div>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online de cuidado personal
      </SiteFooter>
    </div>
  );
}
