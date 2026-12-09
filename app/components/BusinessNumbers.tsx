import type { Appointment } from "../../data/appointments";
import { formatDateShort } from "../../lib/format";
import { negocioEnNumeros } from "../../lib/negocioEnNumeros";

type BusinessNumbersProps = {
  appointments: Appointment[];
  services: { id: number; name: string }[];
  staff: { id: number; name: string }[];
  today: string;
  /** Modo ejemplo: se avisa que los números salen de turnos inventados */
  example?: boolean;
};

function Big({ label, value, note, testId }: { label: string; value: string | number; note?: string; testId: string }) {
  return (
    <div data-testid={testId} className="panel-item min-w-0 p-3 sm:p-4">
      <p className="text-sm font-medium text-[var(--ui-muted)]">{label}</p>
      <p className="mt-1 break-words text-3xl font-extrabold leading-tight tracking-tight">{value}</p>
      {note && <p className="mt-0.5 text-sm text-[var(--ui-muted)]">{note}</p>}
    </div>
  );
}

// "Mi negocio en números": cinco datos grandes y un gráfico simple por semana, sin tablas.
export default function BusinessNumbers({ appointments, services, staff, today, example = false }: BusinessNumbersProps) {
  const numbers = negocioEnNumeros(appointments, services, staff, today);

  if (numbers.vacio) {
    return (
      <section data-testid="business-numbers" aria-labelledby="numbers-title" className="panel-card mb-6 p-4 sm:mb-8 sm:p-6">
        <h2 id="numbers-title" className="panel-title">Mi negocio en números</h2>
        <p data-testid="numbers-empty" className="panel-empty mt-3">
          Todavía no hay turnos para contar. Cuando lleguen las primeras reservas, acá vas a ver cómo va tu mes.
        </p>
      </section>
    );
  }

  const difference = numbers.mes - numbers.mesAnterior;
  const comparison =
    numbers.mesAnterior === 0
      ? "El mes pasado no hubo turnos"
      : difference === 0
        ? "Igual que el mes pasado"
        : `${difference > 0 ? "+" : "−"}${Math.abs(difference)} que el mes pasado (${numbers.mesAnterior})`;
  const max = Math.max(1, ...numbers.semanas.map((week) => week.total));

  return (
    <section data-testid="business-numbers" aria-labelledby="numbers-title" className="panel-card mb-6 min-w-0 p-4 sm:mb-8 sm:p-6">
      <h2 id="numbers-title" className="panel-title">Mi negocio en números</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Este mes, sin contar los turnos cancelados.{example ? " Son datos de ejemplo." : ""}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Big testId="number-month" label="Turnos del mes" value={numbers.mes} note={comparison} />
        </div>
        <Big
          testId="number-top-service"
          label="Servicio más pedido"
          value={numbers.servicioTop?.name ?? "—"}
          note={numbers.servicioTop ? `${numbers.servicioTop.total} ${numbers.servicioTop.total === 1 ? "turno" : "turnos"}` : "Sin turnos este mes"}
        />
        <Big
          testId="number-top-staff"
          label="Con más turnos"
          value={numbers.personaTop?.name ?? "—"}
          note={numbers.personaTop ? `${numbers.personaTop.total} ${numbers.personaTop.total === 1 ? "turno" : "turnos"}` : "Sin turnos este mes"}
        />
        <Big
          testId="number-repeat"
          label="Clientes que repiten"
          value={numbers.repiten}
          note={numbers.repiten === 1 ? "Volvió 1 cliente" : "Clientes con 2 o más turnos"}
        />
        <Big testId="number-cancelled" label="Cancelados del mes" value={numbers.cancelados} />
      </div>

      <h3 className="mt-5 text-sm font-semibold text-[var(--ui-muted)]">Turnos por semana</h3>
      <div role="img" aria-label={`Turnos por semana: ${numbers.semanas.map((week) => `${week.total} desde el ${formatDateShort(week.desde)}`).join(", ")}`} className="mt-2 flex h-28 items-end gap-3">
        {numbers.semanas.map((week, index) => (
          <div key={week.desde} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span data-testid="numbers-week-total" className="text-sm font-bold">{week.total}</span>
            <div data-testid="numbers-week-bar" className="panel-bar w-full rounded-t" style={{ height: `${Math.max(4, (week.total / max) * 70)}%` }} />
            <span className="text-xs text-[var(--ui-muted)]">{index === 3 ? "Esta" : formatDateShort(week.desde)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
