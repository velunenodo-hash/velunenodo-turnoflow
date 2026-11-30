// Indicador de pasos de la reserva. current = 4 significa que ya se completaron todos.
const STEPS = ["Servicio", "Fecha y hora", "Tus datos"];

export default function BookingSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <nav aria-label="Pasos de la reserva" data-testid="booking-steps">
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((label, index) => {
          const step = index + 1;
          const done = step < current;
          const active = step === current;

          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={`border-t-4 pt-2 text-xs font-semibold sm:text-sm ${
                done || active
                  ? "border-[var(--ui-accent)] text-[var(--ui-accent)]"
                  : "border-[var(--ui-border-strong)] text-[var(--ui-muted)]"
              }`}
            >
              {step}. {label}
              {done && <span aria-label="completado"> ✓</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
