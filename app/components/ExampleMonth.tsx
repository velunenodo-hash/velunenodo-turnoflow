// Solo en "Modo ejemplo": cómo se vería un mes de actividad, con turnos inventados.
import type { Appointment } from "../../data/appointments";
import { toLocalISODate } from "../../lib/dates";
import { formatDateShort, formatPrice } from "../../lib/format";

export default function ExampleMonth({ appointments, services }: { appointments: Appointment[]; services: { id: number; price: number }[] }) {
  const days = Array.from({ length: 30 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - 29 + index);
    const date = toLocalISODate(day);
    return { date, list: appointments.filter((item) => item.date === date && item.status !== "cancelled") };
  });
  const total = days.reduce((sum, day) => sum + day.list.length, 0);
  const income = days
    .flatMap((day) => day.list)
    .reduce((sum, item) => sum + (services.find((service) => service.id === item.serviceId)?.price ?? 0), 0);
  const max = Math.max(1, ...days.map((day) => day.list.length));

  return (
    <section data-testid="example-month" className="panel-card mt-6 min-w-0 p-4 sm:mt-8 sm:p-6">
      <h2 className="panel-title">Últimos 30 días (ejemplo)</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        {total} turnos · {formatPrice(income)} estimados. Datos inventados.
      </p>
      <div role="img" aria-label={`Turnos por día en los últimos 30 días: ${total} en total`} className="mt-4 flex h-28 items-end gap-px sm:gap-1">
        {days.map((day) => (
          <div
            key={day.date}
            data-testid="example-month-day"
            title={`${formatDateShort(day.date)}: ${day.list.length}`}
            className="panel-bar min-w-0 flex-1 rounded-t"
            style={{ height: `${Math.max(2, (day.list.length / max) * 100)}%` }}
          />
        ))}
      </div>
    </section>
  );
}
