import type { Metadata } from "next";
import Link from "next/link";
import ButtonLink from "../components/ButtonLink";
import Icon, { type IconName } from "../components/Icon";
import PanelMockup from "../components/PanelMockup";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import LostTurnsCalculator from "./LostTurnsCalculator";

import { NOMBRE_PLATAFORMA } from "../../lib/marca";
// WhatsApp de contacto (el mismo de la portada)
const WHATSAPP_URL = "https://wa.me/5491157501801?text=Hola%2C%20quiero%20sumar%20mi%20negocio%20a%20Velune%20Nodo";

const title = `Sumá tu negocio | ${NOMBRE_PLATAFORMA}`;
const description =
  "Tu negocio de cuidado personal con sitio propio, reservas online y un panel para ordenar los turnos. Así es el alta, paso a paso.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

const benefits: { icon: IconName; title: string; text: string }[] = [
  { icon: "grid", title: "Tu sitio propio", text: "Con tus servicios, tu equipo, tus horarios y tu color. Lo compartís con un link." },
  { icon: "clock", title: "Reservas a toda hora", text: "Tus clientes eligen servicio, profesional y horario libre sin escribirte." },
  { icon: "calendar", title: "Un panel ordenado", text: "Ves los turnos del día y de la semana, y confirmás o cambiás cada uno en segundos." },
  { icon: "chat", title: "Avisos por WhatsApp", text: "Preparás el mensaje de confirmación o recordatorio y lo mandás con un toque." },
];

const steps = [
  { title: "Nos escribís", text: "Por WhatsApp nos contás qué hacés, qué servicios ofrecés y cómo atendés hoy." },
  { title: "Cargamos tu negocio", text: "Armamos tu sitio con tus servicios, precios, duración, equipo y horarios. Vos nos pasás los datos." },
  { title: "Lo probás con nosotros", text: "Te damos tu ingreso al panel, hacemos una reserva de prueba y ajustamos lo que haga falta." },
  { title: "Empezás a recibir turnos", text: "Compartís el link de tu sitio y las reservas llegan a tu panel." },
];

const questions = [
  {
    question: "¿Cuánto cuesta?",
    answer: "Todavía estamos definiendo los planes. Consultanos por WhatsApp y te contamos cómo es hoy.",
    link: { href: "/planes", label: "Ver el borrador de planes" },
  },
  {
    question: "¿Necesito saber de computación?",
    answer: "No. Nos pasás tus datos y lo cargamos nosotros. El panel se usa desde el celular, como una agenda.",
  },
  {
    question: "¿Mis clientes tienen que crear una cuenta?",
    answer: "No. Reservan dejando su nombre y su teléfono, sin registrarse.",
  },
  {
    question: "¿Cobran los turnos o la seña?",
    answer: "Hoy no. El pago lo arreglás vos con tu cliente, como siempre.",
  },
  {
    question: "¿Quién puede ver mis turnos?",
    answer: "Solo vos, ingresando con tu email y tu clave. Más detalles en la política de privacidad.",
  },
  {
    question: "¿Puedo cambiar mis servicios o mis horarios después?",
    answer: "Sí. Desde el panel editás la descripción, el WhatsApp, la dirección, el color y los horarios de tu equipo.",
  },
];

export default function ParaNegociosPage() {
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

          <div className="ui-container relative pb-12 pt-8 lg:py-16">
            <p className="ui-badge">Para negocios de cuidado personal</p>
            <h1 id="titulo" className="ui-hero-title mt-5">
              Sumá tu negocio a <span className="ui-gradient-text">{NOMBRE_PLATAFORMA}</span>
            </h1>
            <p className="ui-lead mt-5 max-w-xl">
              Un sitio propio para que te encuentren y reserven, y un panel para tener tus turnos en orden.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={WHATSAPP_URL}>Hablar por WhatsApp</ButtonLink>
              <ButtonLink href="/site/glowesthetic" variant="outline">
                Ver un sitio de ejemplo
              </ButtonLink>
            </div>
          </div>
        </section>

        <section aria-labelledby="que-obtenes-titulo" className="ui-container ui-section">
          <p className="ui-eyebrow">Qué obtenés</p>
          <h2 id="que-obtenes-titulo" className="ui-section-title mt-3">
            Todo lo que necesitás para recibir reservas
          </h2>
          <ul data-testid="para-negocios-benefits" className="mt-8 grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit) => (
              <li key={benefit.title} className="ui-card p-6">
                <Icon name={benefit.icon} className="h-8 w-8 text-[var(--ui-accent)]" />
                <h3 className="mt-4 text-xl font-bold">{benefit.title}</h3>
                <p className="mt-2 leading-7 text-[var(--ui-muted)]">{benefit.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="panel-titulo" className="relative">
          <div className="ui-glow" />
          <div className="ui-container ui-section relative grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="ui-eyebrow">Tu panel</p>
              <h2 id="panel-titulo" className="ui-section-title mt-3">
                Así se ve tu día
              </h2>
              <p className="ui-lead mt-4 max-w-md">
                Los turnos de hoy, con la hora, el cliente y el servicio. Es un ejemplo con datos inventados.
              </p>
            </div>
            <div className="mx-auto w-full max-w-lg">
              <PanelMockup detailed />
            </div>
          </div>
        </section>

        <section aria-labelledby="calculadora-titulo" className="ui-container ui-section">
          <p className="ui-eyebrow">Hacé la cuenta</p>
          <h2 id="calculadora-titulo" className="ui-section-title mt-3">
            ¿Cuánto se pierde en turnos a los que nadie llega?
          </h2>
          <p className="ui-lead mt-4 max-w-xl">Mové los controles con los números de tu negocio.</p>
          <LostTurnsCalculator />
        </section>

        <section aria-labelledby="alta-titulo" className="ui-container ui-section">
          <p className="ui-eyebrow">El alta</p>
          <h2 id="alta-titulo" className="ui-section-title mt-3">
            Cómo es sumarte, paso a paso
          </h2>
          <ol data-testid="alta-steps" className="mt-8 grid gap-4 md:grid-cols-2">
            {steps.map((step, index) => (
              <li key={step.title} className="ui-card flex gap-4 p-5">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[image:var(--ui-gradient)] font-bold text-white"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold">{step.title}</h3>
                  <p className="mt-1 leading-7 text-[var(--ui-muted)]">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-sm text-[var(--ui-muted)]">
            Por ahora el alta la hacemos juntos. Más adelante vas a poder registrarte vos solo.
          </p>
        </section>

        <section aria-labelledby="preguntas-titulo" className="ui-container ui-section">
          <div className="mx-auto max-w-3xl">
            <h2 id="preguntas-titulo" className="ui-section-title">
              Preguntas frecuentes
            </h2>
            <div className="mt-8 space-y-3">
              {questions.map((item) => (
                <details key={item.question} className="ui-card group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-card)] px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span aria-hidden="true" className="text-2xl leading-none text-[var(--ui-accent)] transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 leading-7 text-[var(--ui-muted)]">{item.answer}</p>
                  {item.link && (
                    <p className="px-5 pb-4">
                      <Link href={item.link.href} className="flex min-h-11 items-center font-semibold underline underline-offset-4">
                        {item.link.label}
                      </Link>
                    </p>
                  )}
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="contacto-titulo" className="ui-container ui-section">
          <div className="ui-card-glass relative overflow-hidden px-6 py-12 text-center md:py-16">
            <div className="ui-glow" />
            <div className="relative flex flex-col items-center">
              <h2 id="contacto-titulo" className="ui-section-title">
                ¿Hablamos?
              </h2>
              <p className="ui-lead mt-4 max-w-xl">Escribinos y contanos cómo trabajás hoy. Te respondemos por WhatsApp.</p>
              <ButtonLink href={WHATSAPP_URL} className="mt-8 w-full sm:w-auto">
                Hablar por WhatsApp
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        links={[
          { href: "/", label: "Ver negocios" },
          { href: "/negocios", label: `Conocer ${NOMBRE_PLATAFORMA}` },
          { href: "/planes", label: "Planes" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        {NOMBRE_PLATAFORMA} · Reservá turnos online en negocios de cuidado personal
      </SiteFooter>
    </div>
  );
}
