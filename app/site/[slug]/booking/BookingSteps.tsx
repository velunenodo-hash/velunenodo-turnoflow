// Pasos de la reserva con su barra de progreso. current = 5 significa que ya se completaron todos.
const STEPS = ["Servicio", "Profesional", "Día y hora", "Tus datos"];

export default function BookingSteps({ current }: { current: 1 | 2 | 3 | 4 | 5 }) {
  const reached = Math.min(current, STEPS.length);

  return (
    <nav aria-label="Pasos de la reserva" data-testid="booking-steps">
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

      <ol className="mt-2 grid grid-cols-4 gap-1.5">
        {STEPS.map((label, index) => {
          const step = index + 1;
          const done = step < current;
          const active = step === current;

          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={`text-center text-[0.6875rem] leading-snug sm:text-sm ${
                active
                  ? "font-bold text-[var(--ui-accent)]"
                  : done
                    ? "font-semibold text-[var(--ui-accent)]"
                    : "font-semibold text-[var(--ui-muted)]"
              }`}
            >
              {step}. {label}
              {done && <span aria-label="completado" className="max-sm:sr-only"> ✓</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
