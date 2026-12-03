// Estadísticas simples de los próximos 7 días (hoy incluido). Sin librerías: barras con CSS.
import Link from "next/link";
import { toLocalISODate } from "../../lib/dates";
import { formatPrice } from "../../lib/format";
import type { ClosingState } from "../../lib/closing";
import ClosingTotals from "./ClosingTotals";

// Sirve tanto para el panel real (Supabase) como para los paneles de ejemplo.

export type StatsAppointment = {
  date: string; // AAAA-MM-DD
  status: "confirmed" | "pending" | "cancelled";
  serviceName: string;
  price: number;
  /** "HH:MM" (con o sin segundos) */
  time?: string;
  staffId?: number;
  /** Solo con cierre de turnos (lib/closing.ts): la facturación cuenta solo "done" */
  closing?: ClosingState;
};

export type StatsStaff = { id: number; name: string };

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

  // Horarios pico: cuántos turnos empiezan en cada hora, de más a menos pedida
  const byHour = new Map<string, number>();
  active.forEach((a) => {
    if (a.time) byHour.set(a.time.slice(0, 2), (byHour.get(a.time.slice(0, 2)) ?? 0) + 1);
  });
  const peakHours = [...byHour.entries()]
    .map(([hour, count]) => ({ hour: `${hour}:00`, count }))
    .sort((a, b) => b.count - a.count || a.hour.localeCompare(b.hour))
    .slice(0, 5);

  const byStaff = new Map<number, number>();
  active.forEach((a) => {
    if (a.staffId !== undefined) byStaff.set(a.staffId, (byStaff.get(a.staffId) ?? 0) + 1);
  });

  // Con cierre de turnos, lo facturado mira hacia atrás: los últimos 7 días (hoy incluido) y los 7 de antes.
  const closing = appointments.some((a) => a.closing !== undefined);
  const lastDays = Array.from({ length: 7 }, (_, offset) => isoDay(-offset));
  const beforeDays = Array.from({ length: 7 }, (_, offset) => isoDay(-offset - 7));
  const doneIn = (list: string[]) => appointments.filter((a) => a.closing === "done" && list.includes(a.date));
  const sum = (list: StatsAppointment[]) => list.reduce((total, a) => total + a.price, 0);
  const billed = closing ? doneIn(lastDays) : active;

  const revenueByService = new Map<string, number>();
  billed.forEach((a) => revenueByService.set(a.serviceName, (revenueByService.get(a.serviceName) ?? 0) + a.price));
  const serviceRevenue = [...revenueByService.entries()]
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, "es"));

  // Los 7 días de antes de hoy, para comparar.
  const previousDays = Array.from({ length: 7 }, (_, offset) => isoDay(offset - 7));
  const previous = appointments.filter((a) => previousDays.includes(a.date) && a.status !== "cancelled");

  return {
    previousCount: previous.length,
    previousRevenue: sum(closing ? doneIn(beforeDays) : previous),
    closing,
    expectedRevenue: sum(active.filter((a) => a.closing === "expected")),
    unclosedRevenue: sum(appointments.filter((a) => a.closing === "unclosed")),
    // Sobre todos los turnos de la semana, cuántos se cancelaron.
    cancelledRate: inWeek.length ? Math.round((cancelled.length / inWeek.length) * 100) : 0,
    peakHours,
    staffCounts: byStaff,
    serviceRevenue,
    weekCount: active.length,
    revenue: sum(billed),
    cancelledCount: cancelled.length,
    topService: top ? { name: top[0], count: top[1] } : null,
    perDay,
  };
}

export default function StatsPanel({
  appointments,
  staff = [],
  newAppointmentHref,
}: {
  appointments: StatsAppointment[];
  staff?: StatsStaff[];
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
          <p className="panel-stat-label">{stats.closing ? "Facturado, últimos 7 días" : "Ingresos estimados"}</p>
          <p className="panel-stat-value" data-testid="stat-revenue">
            <span className="ui-gradient-text">{formatPrice(stats.revenue)}</span>
          </p>
          {stats.closing && <ClosingTotals testId="stat-closing" expected={stats.expectedRevenue} unclosed={stats.unclosedRevenue} />}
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
        <div
          role="img"
          aria-label={`Turnos por día: ${stats.perDay.map((day) => `${dayShort(day.date)} ${day.count}`).join(", ")}`}
          className="mt-3 flex h-36 items-end gap-1 sm:gap-3"
        >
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

      {(stats.weekCount > 0 || stats.previousCount > 0 || stats.revenue > 0) && (
        <div data-testid="stat-compare" className="mt-8 grid gap-8 sm:grid-cols-2">
          <StatBars
            testId="stat-compare-count"
            title="Turnos: esta semana y los 7 días anteriores"
            empty=""
            rows={[
              { label: "Próximos 7 días", value: stats.weekCount, text: String(stats.weekCount) },
              { label: "7 días anteriores", value: stats.previousCount, text: String(stats.previousCount) },
            ]}
          />
          <StatBars
            testId="stat-compare-revenue"
            title={stats.closing ? "Facturado: comparación" : "Ingresos estimados: comparación"}
            empty=""
            rows={[
              { label: stats.closing ? "Últimos 7 días" : "Próximos 7 días", value: stats.revenue, text: formatPrice(stats.revenue) },
              { label: "7 días anteriores", value: stats.previousRevenue, text: formatPrice(stats.previousRevenue) },
            ]}
          />
          <p data-testid="stat-cancel-rate" className="text-sm text-[var(--ui-muted)] sm:col-span-2">
            Tasa de cancelación de la semana: <strong className="text-[var(--ui-text)]">{stats.cancelledRate}%</strong>
          </p>
        </div>
      )}

      {stats.weekCount > 0 && (
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <StatBars
            testId="stat-peak-hours"
            title="Horarios pico"
            empty="Todavía no hay horarios para mostrar."
            rows={stats.peakHours.map((item) => ({ label: item.hour, value: item.count, text: String(item.count) }))}
          />
          <StatBars
            testId="stat-staff"
            title="Ocupación por profesional"
            empty="Cargá profesionales para ver su ocupación."
            rows={staff.map((member) => {
              const count = stats.staffCounts.get(member.id) ?? 0;
              return { label: member.name, value: count, text: count === 1 ? "1 turno" : `${count} turnos` };
            })}
          />
          <StatBars
            testId="stat-service-revenue"
            title={stats.closing ? "Facturado por servicio" : "Ingresos estimados por servicio"}
            empty="Todavía no hay servicios para mostrar."
            rows={stats.serviceRevenue.map((item) => ({ label: item.name, value: item.revenue, text: formatPrice(item.revenue) }))}
          />
        </div>
      )}
    </section>
  );
}

// Barras horizontales simples, hechas con CSS.
function StatBars({ title, rows, empty, testId }: { title: string; rows: { label: string; value: number; text: string }[]; empty: string; testId: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));

  return (
    <div data-testid={testId} className="min-w-0">
      <h3 className="text-sm font-semibold text-[var(--ui-muted)]">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--ui-muted)]">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((row) => (
            <li key={row.label} data-testid="stat-row">
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">{row.label}</span>
                <span className="shrink-0 font-bold">{row.text}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10">
                <div className="panel-bar h-2 rounded-full" style={{ width: `${row.value ? Math.max(4, (row.value / max) * 100) : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
