import type { Metadata } from "next";
import Link from "next/link";
import { FREE_MONTHLY_BOOKINGS } from "../../lib/plans";
import ButtonLink from "../components/ButtonLink";
import Icon, { type IconName } from "../components/Icon";
import PanelMockup from "../components/PanelMockup";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
// WhatsApp de contacto de TurnoFlow
const WHATSAPP_URL = `https://wa.me/5491157501801?text=Hola%2C%20quiero%20mi%20p%C3%A1gina%20en%20${encodeURIComponent(NOMBRE_PLATAFORMA)}`;

const benefits: { icon: IconName; title: string; text: string }[] = [
  { icon: "clock", title: "Reservas a toda hora", text: "Te piden turno aunque estés atendiendo o durmiendo." },
  { icon: "panel", title: "Todo en un solo lugar", text: "Turnos del día, de la semana y tus clientes, desde el celular." },
  { icon: "chat", title: "Avisás con un toque", text: "El mensaje de WhatsApp ya viene escrito. Lo mandás vos." },
];

// Según docs/planes-y-precios.md: gratis permanente con límite y suscripción mensual (precio sin definir).
const plans = [
  {
    name: "Gratis",
    lines: [`Tu página y reservas online, hasta ${FREE_MONTHLY_BOOKINGS} turnos por mes.`, `No vence. Tu página dice «Hecho con ${NOMBRE_PLATAFORMA}».`],
  },
  {
    name: "Pago",
    lines: ["Turnos sin límite, estadísticas, vista de la semana y sin la marca.", "Suscripción mensual: consultanos el precio."],
  },
];

const questions = [
  {
    question: "¿Mis clientes tienen que bajar una app o crear una cuenta?",
    answer: "No. Reservan desde el navegador y solo dejan su nombre y su teléfono.",
  },
  {
    question: "¿Los mensajes de WhatsApp se mandan solos?",
    answer: "No. El panel te deja el mensaje escrito y vos lo enviás desde tu WhatsApp.",
  },
  {
    question: "¿Puedo anotar turnos que me piden en persona?",
    answer: "Sí. Los cargás desde el panel con «Nuevo turno».",
  },
  {
    question: "¿Cómo sumo mi negocio?",
    answer: "Escribinos por WhatsApp con «Quiero mi página» y la armamos con vos.",
  },
];

const title = `${NOMBRE_PLATAFORMA} | Turnos online para tu negocio`;
const description =
  "Tus clientes reservan online y vos ordenás los turnos desde un panel simple, con avisos por WhatsApp.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

const demoLink = "ui-btn ui-btn-outline w-full sm:w-auto";

export default function BusinessLandingPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand={NOMBRE_PLATAFORMA}>
        <ButtonLink href="/ingresar" variant="outline" size="sm">
          Ingresar
        </ButtonLink>
      </SiteHeader>

      <main>
        <section aria-labelledby="titulo" className="relative">
          <div className="ui-glow" />

          <div className="ui-container relative flex flex-col items-center pb-12 pt-10 text-center lg:pt-20">
            <p className="ui-badge">Para salones, barberías y estéticas</p>

            <h1 id="titulo" className="ui-hero-title mt-5 max-w-3xl">
              Tus turnos se reservan <span className="ui-gradient-text">solos</span>
            </h1>

            <ButtonLink href={WHATSAPP_URL} className="mt-8 w-full sm:w-auto">
              Quiero mi página
            </ButtonLink>
          </div>
        </section>

        <section aria-labelledby="beneficios-titulo" className="ui-container ui-section">
          <h2 id="beneficios-titulo" className="sr-only">
            Qué ganás
          </h2>

          <ul data-testid="owner-benefits" className="grid gap-4 md:grid-cols-3">
            {benefits.map((benefit) => (
              <li key={benefit.title} className="ui-card flex items-start gap-4 p-5">
                <Icon name={benefit.icon} className="h-8 w-8 shrink-0 text-[var(--ui-accent)]" />
                <div>
                  <h3 className="text-lg font-bold">{benefit.title}</h3>
                  <p className="mt-1 leading-7 text-[var(--ui-muted)]">{benefit.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="demostracion" aria-labelledby="demostracion-titulo" className="ui-container ui-section">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <h2 id="demostracion-titulo" className="ui-section-title">
                Miralo funcionando
              </h2>
              <p className="ui-lead mt-4 max-w-md">Con un negocio inventado, para que pruebes sin compromiso.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/site/glowesthetic" className={demoLink}>
                  Ver la página de ejemplo
                </Link>
                <Link href="/negocios/panel-de-ejemplo" className={demoLink}>
                  Ver el panel de ejemplo
                </Link>
              </div>
            </div>

            <div className="mx-auto w-full max-w-md">
              <PanelMockup />
            </div>
          </div>
        </section>

        <section id="planes" aria-labelledby="planes-titulo" className="ui-container ui-section">
          <h2 id="planes-titulo" className="ui-section-title">
            Dos planes
          </h2>

          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {plans.map((plan) => (
              <li key={plan.name} className="ui-card p-5">
                <h3 className="text-xl font-bold">{plan.name}</h3>
                {plan.lines.map((line) => (
                  <p key={line} className="mt-2 leading-7 text-[var(--ui-muted)]">
                    {line}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>

        <section id="preguntas" aria-labelledby="preguntas-titulo" className="ui-container ui-section">
          <div className="mx-auto max-w-3xl">
            <h2 id="preguntas-titulo" className="ui-section-title">
              Preguntas frecuentes
            </h2>

            <div className="mt-8 space-y-3">
              {questions.map((item) => (
                <details key={item.question} className="ui-card group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-card)] px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span
                      aria-hidden="true"
                      className="text-2xl leading-none text-[var(--ui-accent)] transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 leading-7 text-[var(--ui-muted)]">{item.answer}</p>
                </details>
              ))}
            </div>

            <ButtonLink href="/ayuda/primeros-pasos" variant="outline" className="mt-6 w-full sm:w-auto">
              Armá tu página en 5 minutos
            </ButtonLink>
          </div>
        </section>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/ingresar", label: "Ingresar al panel" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Turnos online para negocios de belleza y bienestar
      </SiteFooter>
    </div>
  );
}
