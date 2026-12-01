import ButtonLink from "./ButtonLink";
import Icon, { type IconName } from "./Icon";

const steps: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "grid",
    title: "Armás tu sitio",
    text: "Nos escribís y vemos juntos cómo cargar tus servicios, tu equipo y tus horarios.",
  },
  {
    icon: "calendar",
    title: "Tus clientes reservan solos",
    text: "Eligen servicio, profesional, día y horario en tu página, y el turno te llega como pendiente.",
  },
  {
    icon: "panel",
    title: "Manejás todo desde el panel",
    text: "Confirmás turnos, mirás tu semana y avisás por WhatsApp con el mensaje ya escrito.",
  },
];

const benefits: { icon: IconName; text: string }[] = [
  { icon: "grid", text: "Tu negocio aparece en esta portada" },
  { icon: "clock", text: "Reservas las 24 horas" },
  { icon: "chat", text: "Recordatorios por WhatsApp ya escritos" },
];

// WhatsApp de contacto de TurnoFlow (el mismo número que usa /negocios)
const WHATSAPP_URL =
  "https://wa.me/5491157501801?text=Hola%2C%20quiero%20sumar%20mi%20negocio%20a%20Velune%20Nodo";

/*
  Final de la portada, para el dueño de un negocio que llegó mirando los demás: qué gana y cómo
  se suma. Va último para no competir con el escaparate.
*/
export default function ForBusinesses() {
  return (
    <section id="para-negocios" aria-labelledby="para-negocios-titulo" className="ui-container pb-14">
      <div className="ui-card-glass relative overflow-hidden p-6 md:p-10">
        <div className="ui-glow" />

        <div className="relative">
          <p className="ui-eyebrow">Para negocios</p>

          <h2 id="para-negocios-titulo" className="ui-section-title mt-3 max-w-2xl">
            ¿Querés que tu negocio <span className="ui-gradient-text">esté acá?</span>
          </h2>

          <ul data-testid="business-benefits" className="mt-5 flex flex-col gap-3 md:flex-row md:flex-wrap md:gap-x-8">
            {benefits.map((benefit) => (
              <li key={benefit.text} className="flex items-center gap-3 font-semibold">
                <Icon name={benefit.icon} className="h-5 w-5 shrink-0 text-[var(--ui-accent)]" />
                {benefit.text}
              </li>
            ))}
          </ul>

          <ol data-testid="business-steps" className="mt-6 grid gap-4 md:mt-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="ui-card flex gap-4 p-5 md:flex-col">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[image:var(--ui-gradient)] text-white">
                  <Icon name={step.icon} />
                </span>

                <div className="min-w-0">
                  <h3 className="text-lg font-bold">
                    {index + 1}. {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-[var(--ui-muted)]">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-8">
            <ButtonLink href={WHATSAPP_URL}>Quiero sumar mi negocio</ButtonLink>

            <ButtonLink href="/negocios" variant="outline">
              Conocer TurnoFlow
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
