import Link from "next/link";

// Pasos de la reserva con su barra de progreso. current = 4 significa que ya se completaron todos.
// `links`: a dónde lleva cada paso ya hecho (del 1 al 3), para volver sin perder lo elegido.
const STEPS = ["Servicios", "Día y hora", "Tus datos"];

export default function BookingSteps({ current, links }: { current: 1 | 2 | 3 | 4; links?: (string | undefined)[] }) {
  const reached = Math.min(current, STEPS.length);

  return (
    <nav aria-label="Pasos de la reserva" data-testid="booking-steps">
      <p data-testid="step-count" aria-hidden="true" className="mb-1 text-right text-sm font-semibold text-[var(--ui-muted)]">
        {reached}/{STEPS.length}
      </p>
      <div
        role="progressbar"
        aria-label="Avance de la reserva"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={reached}
        aria-valuetext={
          current > STEPS.length ? "Reserva completa" : `Paso ${reached} de ${STEPS.length}: ${STEPS[reached - 1]}`
        }
        className="h-2 overflow-hidden rounded-full bg-[var(--ui-border)]"
      >
        <div
          className="h-full rounded-full bg-[image:var(--ui-gradient)]"
          style={{ width: `${(reached / STEPS.length) * 100}%` }}
        />
      </div>

      <ol className="mt-2 grid grid-cols-3 gap-1.5">
        {STEPS.map((label, index) => {
          const step = index + 1;
          const done = step < current;
          const active = step === current;

          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={`flex min-h-11 items-center justify-center text-center text-sm leading-snug ${
                active
                  ? "rounded-full bg-[var(--biz-accent-soft)] px-2 font-bold text-[var(--ui-accent)]"
                  : done
                    ? "font-semibold text-[var(--ui-accent)]"
                    : "font-semibold text-[var(--ui-muted)]"
              }`}
            >
              {done && links?.[index] ? (
                <Link href={links[index]!} data-testid="step-link" className="inline-flex min-h-11 items-center justify-center underline underline-offset-4">
                  {step}. {label}
                </Link>
              ) : (
                <>
                  {step}. {label}
                </>
              )}
              {done && <span aria-label="completado" className="ml-1 max-sm:sr-only">✓</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
