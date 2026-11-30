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
    <section data-testid="week-view" className="mt-8 rounded-2xl bg-slate-900 p-4 sm:p-6">
      <h2 className="text-xl font-semibold">Esta semana</h2>

      <p className="mt-1 text-sm text-slate-400">Tocá un día para ver sus turnos.</p>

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
              className={`flex min-h-20 min-w-0 flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition ${
                isSelected
                  ? "border-emerald-300 bg-emerald-400/10"
                  : "border-transparent bg-slate-800 hover:bg-slate-700"
              }`}
            >
              <span className={`text-xs ${isToday ? "font-semibold text-emerald-300" : "text-slate-400"}`}>
                {isToday ? "Hoy" : day.name} {day.label}
              </span>
              <span className="mt-1 text-2xl font-bold">{count}</span>
              <span className="text-xs text-slate-400">{count === 1 ? "turno" : "turnos"}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
