import ButtonLink from "./ButtonLink";
import Icon, { type IconName } from "./Icon";

// Mismo número de contacto que usa /negocios; el mensaje cambia.
const JOIN_URL = `https://wa.me/5491157501801?text=${encodeURIComponent(
  "Hola, quiero sumar mi negocio a Velune Nodo",
)}`;

const steps = [
  {
    title: "Armás tu sitio",
    text: "Nos pasás tus servicios, precios y horarios, y preparamos tu página con tu color.",
  },
  {
    title: "Tus clientes reservan solos",
    text: "Eligen servicio, profesional, día y horario desde el celular.",
  },
  {
    title: "Manejás todo desde el panel",
    text: "Confirmás, cambiás o cancelás turnos en un solo lugar.",
  },
];

const benefits: { icon: IconName; text: string }[] = [
  { icon: "grid", text: "Aparecés en el escaparate" },
  { icon: "clock", text: "Reservas las 24 horas, los 7 días" },
  { icon: "chat", text: "Recordatorios por WhatsApp con el mensaje armado" },
];

// Bloque para dueños de negocio: va al final de la portada, para no competir con el escaparate.
export default function ForBusinesses() {
  return (
    <section aria-labelledby="para-negocios" data-testid="for-businesses" className="ui-container pb-14 pt-4">
      <div className="ui-card-glass relative overflow-hidden p-6 md:p-10">
        <div className="ui-glow" />

        <div className="relative">
          <p className="ui-eyebrow">Para negocios</p>

          <h2 id="para-negocios" className="ui-section-title mt-3">
            ¿Querés que tu negocio <span className="ui-gradient-text">esté acá</span>?
          </h2>

          <p className="ui-lead mt-4 max-w-2xl">
            Sumate ahora, los primeros negocios entran con condiciones de lanzamiento.
          </p>

          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4 md:flex-col md:gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[image:var(--ui-gradient)] text-lg font-bold text-white"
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

          <ul aria-label="Qué gana tu negocio" className="mt-8 flex flex-col gap-3 border-t border-[var(--ui-border)] pt-6 md:flex-row md:flex-wrap md:gap-x-8">
            {benefits.map((benefit) => (
              <li key={benefit.text} className="flex items-center gap-3 font-semibold">
                <Icon name={benefit.icon} className="h-5 w-5 text-[var(--ui-accent)]" />
                {benefit.text}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={JOIN_URL}>Quiero sumar mi negocio</ButtonLink>

            <ButtonLink href="/negocios" variant="outline">
              Conocer TurnoFlow
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
