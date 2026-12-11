import Link from "next/link";
import Icon, { type IconName } from "./Icon";

// Corto a propósito: las explicaciones largas viven en /para-clientes y las dudas en /ayuda.
const steps: { icon: IconName; title: string }[] = [
  { icon: "grid", title: "Elegís negocio" },
  { icon: "clock", title: "Elegís horario" },
  { icon: "calendar", title: "Listo" },
];

/* Entre la lista de negocios y "Para negocios": cómo se reserva, en una sola fila. */
export default function HomeHowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" data-testid="how-it-works" className="ui-container pb-8">
      <h2 id="como-funciona-titulo" className="text-xl font-bold">
        Reservá en <span className="ui-gradient-text">3 pasos</span>
      </h2>

      <ol data-testid="how-steps" className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
        {steps.map((step, index) => (
          <li key={step.title} className="ui-card flex flex-col items-center gap-2 px-2 py-3 text-center sm:flex-row sm:px-4 sm:text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[image:var(--ui-gradient)] text-white">
              <Icon name={step.icon} className="h-5 w-5" />
            </span>
            <h3 className="text-sm font-bold leading-tight">
              {index + 1}. {step.title}
            </h3>
          </li>
        ))}
      </ol>

      <p className="mt-3 flex flex-wrap gap-x-6 text-sm">
        <Link href="/para-clientes" className="inline-flex min-h-11 items-center font-semibold text-[var(--ui-accent)] underline-offset-4 hover:underline">
          Cómo funciona →
        </Link>
        <Link href="/ayuda" data-testid="customer-faq" className="inline-flex min-h-11 items-center font-semibold text-[var(--ui-accent)] underline-offset-4 hover:underline">
          Preguntas frecuentes →
        </Link>
      </p>
    </section>
  );
}
