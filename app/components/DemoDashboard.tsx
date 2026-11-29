import Link from "next/link";
import { getAllServices, type Business } from "../../data/businesses";
import StatsPanel from "./StatsPanel";
import { getDemoAppointments } from "../../data/demoAppointments";

const statusLabel = {
  confirmed: "Confirmado",
  pending: "Pendiente",
  cancelled: "Cancelado",
} as const;

const statusStyle = {
  confirmed: "bg-emerald-400/15 text-emerald-300",
  pending: "bg-amber-300/15 text-amber-200",
  cancelled: "bg-red-400/15 text-red-300",
} as const;

function formatPrice(price: number) {
  return `$${price.toLocaleString("es-AR")}`;
}

function dayLabel(offset: number) {
  if (offset === 0) return "Hoy";
  if (offset === 1) return "Mañana";
  return "Pasado mañana";
}

// Panel de solo lectura con datos de ejemplo, para los negocios que todavía no usan Supabase.
export default function DemoDashboard({ business }: { business: Business }) {
  const appointments = getDemoAppointments(business);
  const services = getAllServices(business);
  const todayCount = appointments.filter((a) => a.dayOffset === 0 && a.status !== "cancelled").length;

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-6xl">
        <div className="mb-6 rounded-xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-sm text-amber-200">
          <p className="font-semibold">⚠ DATOS DE EJEMPLO (modo demo)</p>
          <p className="mt-1">
            Este negocio es ficticio: los turnos, clientes y precios son inventados y no se puede editar nada.
          </p>
        </div>

        <div className="mb-8">
          <p className="text-sm text-emerald-300">{business.name}</p>
          <h1 className="text-3xl font-bold">Panel del negocio</h1>
          <p className="mt-2 text-slate-400">
            {business.rubro} · {business.city}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href={`/site/${business.slug}`} className="rounded-xl border border-white/15 px-4 py-2 font-semibold">
              Ver el sitio público
            </Link>
            <Link href="/ingresar" className="rounded-xl border border-white/15 px-4 py-2 font-semibold">
              Cambiar de negocio
            </Link>
          </div>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/5 p-5">
            <p className="text-sm text-slate-400">Turnos de hoy</p>
            <p className="mt-1 text-3xl font-bold">{todayCount}</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-5">
            <p className="text-sm text-slate-400">Servicios</p>
            <p className="mt-1 text-3xl font-bold">{services.length}</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-5">
            <p className="text-sm text-slate-400">Profesionales</p>
            <p className="mt-1 text-3xl font-bold">{business.staff.length}</p>
          </div>
        </div>

        <StatsPanel
          appointments={appointments.map((a) => ({
            date: a.date,
            status: a.status,
            serviceName: a.serviceName,
            price: a.price,
          }))}
        />

        <h2 className="mb-3 mt-10 text-xl font-bold">Próximos turnos</h2>
        <div className="mb-10 space-y-3">
          {appointments.map((appointment) => (
            <article key={appointment.id} className="rounded-2xl bg-white/5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{appointment.customer}</p>
                  <p className="text-sm text-slate-400">
                    {appointment.serviceName} · con {appointment.staffName}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[appointment.status]}`}>
                  {statusLabel[appointment.status]}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-300">
                {dayLabel(appointment.dayOffset)} · {appointment.time} · {formatPrice(appointment.price)}
              </p>
            </article>
          ))}
        </div>

        <h2 className="mb-3 text-xl font-bold">Servicios</h2>
        <div className="mb-10 grid gap-3 md:grid-cols-2">
          {services.map((service) => (
            <div key={service.id} className="flex items-center justify-between rounded-2xl bg-white/5 p-4">
              <div>
                <p className="font-semibold">{service.name}</p>
                <p className="text-sm text-slate-400">{service.duration}</p>
              </div>
              <p className="font-semibold">{formatPrice(service.price)}</p>
            </div>
          ))}
        </div>

        <h2 className="mb-3 text-xl font-bold">Equipo</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {business.staff.map((member) => (
            <div key={member.id} className="rounded-2xl bg-white/5 p-4">
              <p className="font-semibold">{member.name}</p>
              <p className="text-sm text-slate-400">{member.role}</p>
              <p className="mt-1 text-sm text-slate-300">
                {member.workingHours.start} a {member.workingHours.end}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
