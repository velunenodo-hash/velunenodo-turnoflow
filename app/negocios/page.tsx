import type { Metadata } from "next";
import ButtonLink from "../components/ButtonLink";
import Icon, { type IconName } from "../components/Icon";
import PanelMockup from "../components/PanelMockup";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

// WhatsApp de contacto de TurnoFlow
const WHATSAPP_URL = "https://wa.me/5491157501801?text=Hola%2C%20quiero%20probar%20TurnoFlow";
const EXAMPLE_SITE = "/site/glowesthetic";

const steps: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "calendar",
    title: "Tu clienta elige",
    text: "Entra a la página de tu negocio y elige servicio, profesional, día y horario. Deja su nombre y su teléfono.",
  },
  {
    icon: "inbox",
    title: "El turno llega a tu panel",
    text: "Queda anotado como pendiente, con todos los datos. No hace falta copiar nada a mano.",
  },
  {
    icon: "chat",
    title: "Confirmás y avisás",
    text: "Confirmás con un toque y le mandás por WhatsApp un mensaje que ya viene escrito.",
  },
];

const benefits: { icon: IconName; title: string; text: string; wide?: boolean }[] = [
  {
    icon: "clock",
    title: "Reservas las 24 horas",
    text: "Tu página recibe pedidos de turno aunque estés atendiendo, durmiendo o de descanso.",
    wide: true,
  },
  {
    icon: "panel",
    title: "Un panel ordenado",
    text: "Los turnos del día y de la semana, con buscador y un resumen de cómo viene tu negocio.",
  },
  {
    icon: "chat",
    title: "Avisos por WhatsApp",
    text: "Confirmaciones y recordatorios con el mensaje armado. Vos lo enviás desde tu WhatsApp.",
  },
  {
    icon: "shield",
    title: "Sin doble reserva",
    text: "Los horarios ocupados no se vuelven a ofrecer en tu página.",
  },
  {
    icon: "phone",
    title: "Desde el celular",
    text: "Vos y tus clientas lo usan en el navegador, sin instalar nada.",
  },
];

const questions = [
  {
    question: "¿Mis clientas tienen que bajar una aplicación?",
    answer: "No. Reservan desde el navegador del celular o de la computadora, entrando a la página de tu negocio.",
  },
  {
    question: "¿Tienen que crear una cuenta para reservar?",
    answer: "No. Solo dejan su nombre y su teléfono al pedir el turno.",
  },
  {
    question: "¿Los mensajes de WhatsApp se mandan solos?",
    answer: "No. El panel te deja el mensaje escrito y vos lo enviás con un toque, desde tu propio WhatsApp.",
  },
  {
    question: "¿Puedo anotar los turnos que me piden en persona o por teléfono?",
    answer: "Sí. Desde el panel los cargás con «Nuevo turno» y quedan junto a los demás.",
  },
  {
    question: "¿Quién puede ver mis turnos?",
    answer: "Al panel se entra con email y clave, y cada negocio ve solamente sus propios turnos.",
  },
  {
    question: "¿Cuánto cuesta y cómo sumo mi negocio?",
    answer: "Escribinos por WhatsApp: te contamos las condiciones y vemos juntos cómo cargar tu negocio.",
  },
];

const title = "TurnoFlow | Turnos online para tu negocio";
const description =
  "Tus clientas reservan online y vos ordenás los turnos desde un panel simple, con avisos por WhatsApp.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "es_AR" },
};

export default function BusinessLandingPage() {
  return (
    <div className="theme-dark min-h-screen overflow-x-clip">
      <SiteHeader brand="TurnoFlow">
        <ButtonLink href="/ingresar" variant="outline" size="sm">
          Ingresar
        </ButtonLink>
      </SiteHeader>

      <main>
        <section aria-labelledby="titulo" className="relative">
          <div className="ui-glow" />

          <div className="ui-container relative grid items-center gap-10 pb-16 pt-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
            <div>
              <p className="ui-badge">Para salones, barberías y estéticas</p>

              <h1 id="titulo" className="ui-hero-title mt-5">
                Tu agenda llena, <span className="ui-gradient-text">sin vivir pegada al celular</span>
              </h1>

              <p className="ui-lead mt-5 max-w-xl">
                Tus clientas reservan online y vos ordenás todos los turnos en un solo lugar.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href={WHATSAPP_URL}>Hablar por WhatsApp</ButtonLink>

                <ButtonLink href={EXAMPLE_SITE} variant="outline">
                  Ver un negocio de ejemplo
                </ButtonLink>
              </div>
            </div>

            <div data-testid="hero-mockup" className="mx-auto w-full max-w-md">
              <PanelMockup />
            </div>
          </div>
        </section>

        <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="ui-container ui-section">
          <p className="ui-eyebrow">En 3 pasos</p>
          <h2 id="como-funciona-titulo" className="ui-section-title mt-3">
            Cómo funciona
          </h2>

          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="ui-card p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[image:var(--ui-gradient)] text-white">
                  <Icon name={step.icon} />
                </span>

                <h3 className="mt-5 text-xl font-bold">
                  {index + 1}. {step.title}
                </h3>
                <p className="mt-2 leading-7 text-[var(--ui-muted)]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="beneficios" aria-labelledby="beneficios-titulo" className="ui-container ui-section">
          <p className="ui-eyebrow">Qué incluye</p>
          <h2 id="beneficios-titulo" className="ui-section-title mt-3">
            Menos mensajes, <span className="ui-gradient-text">más orden</span>
          </h2>

          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {benefits.map((benefit) => (
              <li
                key={benefit.title}
                className={`ui-card ui-card-hover relative overflow-hidden p-6 ${benefit.wide ? "md:col-span-2 md:p-8" : ""}`}
              >
                {benefit.wide && <div className="ui-glow" />}

                <div className="relative">
                  <Icon name={benefit.icon} className="h-8 w-8 text-[var(--ui-accent)]" />
                  <h3 className={`mt-4 font-bold ${benefit.wide ? "text-2xl" : "text-xl"}`}>{benefit.title}</h3>
                  <p className="mt-2 max-w-md leading-7 text-[var(--ui-muted)]">{benefit.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="panel" aria-labelledby="panel-titulo" className="relative">
          <div className="ui-glow" />

          <div className="ui-container ui-section relative grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="ui-eyebrow">Tu panel</p>
              <h2 id="panel-titulo" className="ui-section-title mt-3">
                Todo el día de un vistazo
              </h2>
              <p className="ui-lead mt-4 max-w-md">
                Ves quién viene, a qué hora y para qué. Confirmás, cancelás o cambiás un turno en
                segundos, y preparás los recordatorios de mañana.
              </p>
            </div>

            <div className="mx-auto w-full max-w-lg">
              <PanelMockup detailed />
            </div>
          </div>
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

        <section id="contacto" aria-labelledby="contacto-titulo" className="ui-container ui-section">
          <div className="ui-card-glass relative overflow-hidden px-6 py-12 text-center md:py-16">
            <div className="ui-glow" />

            <div className="relative flex flex-col items-center">
              <h2 id="contacto-titulo" className="ui-section-title">
                ¿Lo probamos en tu negocio?
              </h2>
              <p className="ui-lead mt-4 max-w-xl">
                Escribinos y contanos cómo trabajás hoy. Te mostramos TurnoFlow funcionando.
              </p>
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
          { href: "/ingresar", label: "Ingresar al panel" },
          { href: "/terminos", label: "Términos" },
          { href: "/privacidad", label: "Privacidad" },
        ]}
      >
        TurnoFlow · Turnos online para negocios de belleza y bienestar
      </SiteFooter>
    </div>
  );
}
