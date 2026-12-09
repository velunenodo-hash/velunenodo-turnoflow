import type { Metadata } from "next";
import type { ReactNode } from "react";
import ButtonLink from "../../components/ButtonLink";
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../../lib/marca";
const WHATSAPP_URL = "https://wa.me/5491157501801?text=Hola%2C%20quiero%20mi%20p%C3%A1gina%20en%20Velune%20Nodo";

const title = `Armá tu página en 5 minutos | ${NOMBRE_PLATAFORMA}`;
const description = "Guía paso a paso para dueños: dejá tu página lista para recibir turnos y compartila.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

// Dibujos propios y simples, uno por paso. Son decorativos: el texto dice todo.
const steps: { title: string; text: string; drawing: ReactNode }[] = [
  {
    title: "Pedí tu página",
    text: "Escribinos por WhatsApp con el nombre de tu negocio, tus servicios con precio y seña (si pedís) y quiénes atienden. La creamos y te damos tu email y clave para entrar al panel.",
    drawing: (
      <>
        <rect x="16" y="14" width="88" height="52" rx="14" />
        <path d="M36 66v14l18-14M38 34h44M38 48h28" />
      </>
    ),
  },
  {
    title: "Presentá tu negocio",
    text: "En el panel, entrá a «Mi página». En «Editar mi página» escribí la descripción, tu WhatsApp y la dirección, y elegí el color. En «Mis historias» podés subir una foto de tu trabajo.",
    drawing: (
      <>
        <rect x="22" y="10" width="76" height="70" rx="10" />
        <circle cx="45" cy="32" r="9" />
        <path d="M62 28h24M62 38h18M34 56h52M34 68h36" />
      </>
    ),
  },
  {
    title: "Revisá servicios y precios",
    text: "En «Configuración», «Servicios», revisá el precio y la duración de cada uno. Si falta un servicio o cambia una seña, pedinos el cambio por WhatsApp.",
    drawing: (
      <>
        <path d="M18 24h52M18 46h52M18 68h52" />
        <rect x="80" y="16" width="24" height="16" rx="5" />
        <rect x="80" y="38" width="24" height="16" rx="5" />
        <rect x="80" y="60" width="24" height="16" rx="5" />
      </>
    ),
  },
  {
    title: "Cargá los horarios",
    text: "En «Configuración», «Personal», revisá el nombre y el horario de cada profesional. Con eso tu página ofrece los turnos libres.",
    drawing: (
      <>
        <circle cx="44" cy="45" r="30" />
        <path d="M44 28v17l12 8" />
        <circle cx="92" cy="32" r="9" />
        <path d="M78 68c2-22 26-22 28 0" />
      </>
    ),
  },
  {
    title: "Compartí el enlace y el cartel",
    text: "En «Mi página» tenés textos listos para Instagram y WhatsApp, y tu código QR para imprimir en el mostrador.",
    drawing: (
      <>
        <path d="M20 16h22v22H20zM78 16h22v22H78zM20 58h22v22H20z" />
        <path d="M54 18v18h12M54 50h16v14M82 54h18v26H66v-4" />
      </>
    ),
  },
];

export default function FirstStepsGuidePage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/ayuda" variant="outline" size="sm">
          Ayuda
        </ButtonLink>
      </SiteHeader>

      <main className="ui-container pb-14 pt-8 lg:pt-16">
        <div className="mx-auto max-w-3xl">
          <h1 className="ui-hero-title">Armá tu página en 5 minutos</h1>
          <p className="ui-lead mt-4">Cinco pasos para empezar a recibir turnos. Tené a mano tus precios y horarios.</p>

          <ol data-testid="guide-steps" className="mt-8 grid gap-4">
            {steps.map((step, index) => (
              <li key={step.title} className="ui-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <svg
                  viewBox="0 0 120 90"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-24 w-32 shrink-0 text-[var(--ui-accent)]"
                >
                  {step.drawing}
                </svg>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">
                    {index + 1}. {step.title}
                  </h2>
                  <p className="mt-2 leading-7 text-[var(--ui-muted)]">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={WHATSAPP_URL}>Pedir mi página por WhatsApp</ButtonLink>
            <ButtonLink href="/ingresar" variant="outline">
              Ya tengo cuenta: ingresar
            </ButtonLink>
          </div>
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
