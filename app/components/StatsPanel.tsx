// Estadísticas simples de los próximos 7 días (hoy incluido). Sin librerías: barras con CSS.
import Link from "next/link";
import { toLocalISODate } from "../../lib/dates";
import { formatPrice } from "../../lib/format";

// Sirve tanto para el panel real (Supabase) como para los paneles de ejemplo.

export type StatsAppointment = {
  date: string; // AAAA-MM-DD
  status: "confirmed" | "pending" | "cancelled";
  serviceName: string;
  price: number;
};

function isoDay(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toLocalISODate(d);
}

const weekdayShort = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function dayShort(iso: string) {
  return weekdayShort[new Date(`${iso}T00:00:00`).getDay()];
}

export function computeStats(appointments: StatsAppointment[]) {
  const days = Array.from({ length: 7 }, (_, offset) => isoDay(offset));
  const inWeek = appointments.filter((a) => days.includes(a.date));
  const active = inWeek.filter((a) => a.status !== "cancelled");
  const cancelled = inWeek.filter((a) => a.status === "cancelled");

  const perDay = days.map((date) => ({
    date,
    count: active.filter((a) => a.date === date).length,
  }));

  const byService = new Map<string, number>();
  active.forEach((a) => byService.set(a.serviceName, (byService.get(a.serviceName) ?? 0) + 1));
  const top = [...byService.entries()].sort((a, b) => b[1] - a[1])[0];

  return {
    weekCount: active.length,
    revenue: active.reduce((total, a) => total + a.price, 0),
    cancelledCount: cancelled.length,
    topService: top ? { name: top[0], count: top[1] } : null,
    perDay,
  };
}

export default function StatsPanel({
  appointments,
  newAppointmentHref,
}: {
  appointments: StatsAppointment[];
  newAppointmentHref: string;
}) {
  const stats = computeStats(appointments);
  const maxCount = Math.max(1, ...stats.perDay.map((d) => d.count));

  return (
    <section className="panel-card mt-6 p-4 sm:mt-8 sm:p-6" data-testid="stats-panel">
      <h2 className="panel-title">Estadísticas de los próximos 7 días</h2>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="panel-item panel-stat">
          <p className="panel-stat-label">Turnos de la semana</p>
          <p className="panel-stat-value" data-testid="stat-week">{stats.weekCount}</p>
        </div>
        <div className="panel-item panel-stat">
          <p className="panel-stat-label">Ingresos estimados</p>
          <p className="panel-stat-value" data-testid="stat-revenue">
            <span className="ui-gradient-text">{formatPrice(stats.revenue)}</span>
          </p>
        </div>
        <div className="panel-item panel-stat">
          <p className="panel-stat-label">Servicio más pedido</p>
          <p className="mt-2 break-words text-base font-bold sm:text-xl" data-testid="stat-top">
            {stats.topService ? `${stats.topService.name} (${stats.topService.count})` : "Sin turnos todavía"}
          </p>
        </div>
        <div className="panel-item panel-stat">
          <p className="panel-stat-label">Turnos cancelados</p>
          <p className="panel-stat-value text-red-300" data-testid="stat-cancelled">{stats.cancelledCount}</p>
        </div>
      </div>

      <p className="mt-8 text-sm font-semibold text-[var(--ui-muted)]">Turnos por día</p>
      {stats.weekCount === 0 ? (
        <div className="panel-empty mt-3">
          <p className="font-semibold text-[var(--ui-text)]">Todavía no hay turnos para los próximos días</p>
          <p className="mt-1 text-sm">Cuando entren reservas, acá vas a ver qué días se llenan.</p>
          <Link href={newAppointmentHref} className="ui-btn ui-btn-sm ui-btn-outline mt-4">
            Anotar un turno
          </Link>
        </div>
      ) : (
        <div className="mt-3 flex h-36 items-end gap-1 sm:gap-3">
          {stats.perDay.map((day) => (
            <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs font-semibold">{day.count}</span>
              <div
                className="panel-bar w-full rounded-t-lg"
                style={{ height: `${(day.count / maxCount) * 80 + (day.count ? 4 : 1)}px` }}
              />
              <span className="text-xs text-[var(--ui-muted)]">{dayShort(day.date)}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
