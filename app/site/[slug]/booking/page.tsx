import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllServices, getBusinessBySlug } from "../../../../data/businesses";
import { SlotsSkeleton } from "../../../components/Loading";
import BookingSteps from "./BookingSteps";
import { formatDateLong, formatPrice, formatTime } from "../../../../lib/format";
import { todayInArgentina } from "./dates";
import TimeSlots from "./TimeSlots";

type BookingPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
  serviceId?: string;
  staffId?: string;
  date?: string;
  time?: string;
}>;
};

export default async function BookingPage({
  params,
  searchParams,
}: BookingPageProps) {
  const { slug } = await params;
  const { serviceId, staffId, date, time } = await searchParams;

  const business = getBusinessBySlug(slug);

  if (!business) {
    notFound();
  }

  const selectedService = getAllServices(business).find(
    (service) => service.id === Number(serviceId),
  );

  const availableStaff = business.staff.filter((employee) =>
    selectedService?.staffIds?.includes(employee.id),
  );
  const selectedStaff = availableStaff.find(
    (employee) => employee.id === Number(staffId),
  );

  const today = todayInArgentina();
  const isPastDate = Boolean(date && date < today);

  return (
    <main className="min-h-screen px-5 py-6">
      <section className="mx-auto max-w-xl">
        <Link
          href={`/site/${slug}/services`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--ui-accent)]"
        >
          ← Volver a servicios
        </Link>

        <div className="mt-6">
          <BookingSteps current={selectedService ? 2 : 1} />
        </div>

        <div className="mt-8">
          <p className="ui-accent-eyebrow">
            Reserva · {business.name}
          </p>

          <h1 className="ui-serif-title mt-2 text-4xl">
            {selectedStaff ? "Elegí fecha y hora" : "Elegí una profesional"}
          </h1>

          {selectedService ? (
            <div className="ui-card mt-6 border-t-4 border-t-[var(--ui-accent)] p-5">
                <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="ui-serif-title text-2xl">
                    {selectedService.name}
                    </h2>

                    <p className="mt-2 text-sm text-[var(--ui-muted)]">
                    Presencial • {selectedService.duration} • Seña{" "}
                    {formatPrice(selectedService.deposit)}
                    </p>
                </div>

                <p className="shrink-0 text-lg font-bold text-[var(--ui-accent)]">
                    {formatPrice(selectedService.price)}
                </p>
                </div>
            </div>
            ) : (
            <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
                <p>No encontramos el servicio seleccionado.</p>
                <Link href={`/site/${slug}/services`} className="mt-2 inline-block font-semibold underline">
                    Elegir un servicio
                </Link>
            </div>
            )}
            {selectedService && (
            <div className="mt-8">
                <h2 className="ui-serif-title text-2xl">
                Profesionales disponibles
                </h2>

                <div className="mt-4 space-y-3">
                {availableStaff.length > 0 ? (
                    availableStaff.map((employee) => (
                    <Link
                        key={employee.id}
                        href={`/site/${slug}/booking?serviceId=${serviceId}&staffId=${employee.id}`}
                        aria-current={selectedStaff?.id === employee.id ? "true" : undefined}
                        className="ui-card ui-card-hover flex w-full items-center justify-between p-5 text-left aria-[current=true]:border-[var(--ui-accent)] aria-[current=true]:bg-[var(--biz-accent-soft)]"
                        >
                        <div>
                        <p className="font-bold">
                            {employee.name}
                        </p>

                        <p className="mt-1 text-sm text-[var(--ui-muted)]">
                            Horario: {formatTime(employee.workingHours.start)}–{formatTime(employee.workingHours.end)}
                        </p>
                        </div>

                        <span aria-hidden="true" className="text-xl text-[var(--ui-accent)]">
                        ›
                        </span>
                    </Link>
                    ))
                ) : (
                    <p className="ui-card p-4 text-[var(--ui-muted)]">
                    No hay profesionales asignadas a este servicio.
                    </p>
                )}
                </div>
            </div>
            )}
            {selectedService && selectedStaff && (
                <div className="ui-card mt-8 p-5">
                    <p className="ui-accent-eyebrow">
                    Siguiente paso
                    </p>

                    <h2 className="ui-serif-title mt-2 text-2xl">
                    Elegí una fecha
                    </h2>

                    <p className="mt-2 text-sm text-[var(--ui-muted)]">
                    Profesional seleccionada: {selectedStaff.name}
                    </p>

                    <form method="get" className="mt-5">
                    <input
                        type="hidden"
                        name="serviceId"
                        value={selectedService.id}
                    />

                    <input
                        type="hidden"
                        name="staffId"
                        value={selectedStaff.id}
                    />

                    <input
                        key={`${selectedStaff.id}-${date ?? ""}`}
                        type="date"
                        name="date"
                        aria-label="Fecha del turno"
                        defaultValue={date}
                        min={today}
                        required
                        className="ui-field"
                    />

                    <button
                        type="submit"
                        className="ui-btn ui-btn-primary mt-4 w-full"
                    >
                        Continuar
                    </button>
                    </form>
                    {date && (
                        <div className="mt-6">
                            <p className="ui-accent-eyebrow">
                            Fecha seleccionada: {formatDateLong(date)}
                            </p>

                            <h2 className="ui-serif-title mt-2 text-2xl">
                            Elegí un horario
                            </h2>

                            {isPastDate && (
                              <p role="alert" data-testid="past-date" className="mt-4 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
                                Esa fecha ya pasó. Elegí una fecha a partir de hoy.
                              </p>
                            )}

                            {!isPastDate && (
                              // Los horarios libres se consultan aparte: el resto de la pantalla no espera.
                              <Suspense key={`${selectedStaff.id}-${date}`} fallback={<SlotsSkeleton />}>
                                <TimeSlots
                                  slug={slug}
                                  service={selectedService}
                                  staff={selectedStaff}
                                  date={date}
                                  time={time}
                                />
                              </Suspense>
                            )}
                        </div>
)}
                    {date && !isPastDate && time && selectedService && selectedStaff && (
                    <div className="ui-accent-panel mt-6 p-5">
                        <p className="text-sm font-bold uppercase tracking-[0.18em]">
                        Resumen
                        </p>

                        <h2 className="ui-serif-title mt-2 text-2xl">
                        Confirmá tu turno
                        </h2>

                        <div className="mt-4 space-y-2 text-sm">
                        <p>Servicio: {selectedService.name}</p>
                        <p>Profesional: {selectedStaff.name}</p>
                        <p>Fecha: {formatDateLong(date)}</p>
                        <p>Horario: {time}</p>
                        </div>
                        <Link
                            href={`/site/${slug}/booking/confirmation?serviceId=${selectedService.id}&staffId=${selectedStaff.id}&date=${date}&time=${time}`}
                            className="ui-btn ui-btn-light mt-5 w-full"
                            >
                            Confirmar reserva
                            </Link>
                    </div>
                    )}
                </div>
                )}
        </div>
      </section>
    </main>
  );
}
