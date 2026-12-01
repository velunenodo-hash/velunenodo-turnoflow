import { toLocalISODate } from "../../lib/dates";
import type { Appointment } from "../../data/appointments";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// Los 7 días (lunes a domingo) de la semana de hoy, en fecha local.
function currentWeek(today = new Date()) {
  const daysSinceMonday = (today.getDay() + 6) % 7;

  return WEEKDAYS.map((name, index) => {
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - daysSinceMonday + index
    );

    return {
      name,
      date: toLocalISODate(day),
      label: `${day.getDate()}/${day.getMonth() + 1}`,
    };
  });
}

// Cuántos turnos activos (no cancelados) hay cada día de esta semana.
// Usa los turnos que el panel ya cargó: no consulta de nuevo la base.
export default function WeekView({
  appointments,
  selectedDate,
  onSelectDate,
}: {
  appointments: Appointment[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const today = toLocalISODate();

  return (
    <section data-testid="week-view" className="panel-card mt-8 p-4 sm:p-6">
      <h2 className="panel-title">Esta semana</h2>

      <p className="mt-1 text-sm text-[var(--ui-muted)]">Tocá un día para ver sus turnos.</p>

      <div className="mt-4 grid grid-cols-2 gap-2 min-[360px]:grid-cols-4 lg:grid-cols-7">
        {currentWeek().map((day) => {
          const count = appointments.filter(
            (appointment) => appointment.date === day.date && appointment.status !== "cancelled"
          ).length;
          const isSelected = day.date === selectedDate;
          const isToday = day.date === today;

          return (
            <button
              key={day.date}
              type="button"
              data-date={day.date}
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              onClick={() => onSelectDate(day.date)}
              className={`flex min-h-24 min-w-0 flex-col items-center justify-center rounded-2xl border px-1 py-2 text-center transition ${
                isSelected
                  ? "panel-filter-selected"
                  : "border-transparent bg-white/5 hover:bg-white/10"
              }`}
            >
              <span className={`text-xs ${isToday ? "font-semibold text-[var(--ui-accent)]" : "text-[var(--ui-muted)]"}`}>
                {isToday ? "Hoy" : day.name} {day.label}
              </span>
              <span className="mt-1 text-3xl font-extrabold">{count}</span>
              <span className="text-xs text-[var(--ui-muted)]">{count === 1 ? "turno" : "turnos"}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
