// Estadísticas simples de los próximos 7 días (hoy incluido). Sin librerías: barras con CSS.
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

export default function StatsPanel({ appointments }: { appointments: StatsAppointment[] }) {
  const stats = computeStats(appointments);
  const maxCount = Math.max(1, ...stats.perDay.map((d) => d.count));

  return (
    <section className="mt-8 rounded-2xl bg-slate-900 p-4 sm:p-6" data-testid="stats-panel">
      <h2 className="text-xl font-semibold">Estadísticas de los próximos 7 días</h2>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="min-w-0 rounded-xl bg-white/5 p-3 sm:p-4">
          <p className="text-sm text-slate-400">Turnos de la semana</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400 sm:text-3xl" data-testid="stat-week">{stats.weekCount}</p>
        </div>
        <div className="min-w-0 rounded-xl bg-white/5 p-3 sm:p-4">
          <p className="text-sm text-slate-400">Ingresos estimados</p>
          <p className="mt-1 break-words text-2xl font-bold sm:text-3xl" data-testid="stat-revenue">{formatPrice(stats.revenue)}</p>
        </div>
        <div className="min-w-0 rounded-xl bg-white/5 p-3 sm:p-4">
          <p className="text-sm text-slate-400">Servicio más pedido</p>
          <p className="mt-1 break-words text-sm font-bold sm:text-lg" data-testid="stat-top">
            {stats.topService ? `${stats.topService.name} (${stats.topService.count})` : "Sin turnos todavía"}
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-white/5 p-3 sm:p-4">
          <p className="text-sm text-slate-400">Turnos cancelados</p>
          <p className="mt-1 text-2xl font-bold text-red-300 sm:text-3xl" data-testid="stat-cancelled">{stats.cancelledCount}</p>
        </div>
      </div>

      <p className="mt-8 text-sm text-slate-400">Turnos por día</p>
      <div className="mt-3 flex h-32 items-end gap-1 sm:gap-2">
        {stats.perDay.map((day) => (
          <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-xs text-slate-300">{day.count}</span>
            <div
              className="w-full rounded-t-md bg-emerald-400/80"
              style={{ height: `${(day.count / maxCount) * 80 + (day.count ? 4 : 1)}px` }}
            />
            <span className="text-xs text-slate-400">{dayShort(day.date)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
