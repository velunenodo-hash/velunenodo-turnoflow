import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllServices, getBusinessBySlug } from "../../../../data/businesses";
import { getTakenSlots } from "../../../../lib/availability";
import BookingSteps from "./BookingSteps";
import { formatBookingDate, todayInArgentina } from "./dates";

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )}`;
}

function durationToMinutes(duration: string) {
  const hoursMatch = duration.match(/(\d+)\s*h/);
  const minutesMatch = duration.match(/(\d+)\s*min/);

  const hours = Number(hoursMatch?.[1] ?? 0);
  const minutes = Number(minutesMatch?.[1] ?? 0);

  return hours * 60 + minutes;
}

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

  const takenSlots =
    selectedService && selectedStaff && date && !isPastDate
      ? await getTakenSlots(slug, selectedStaff.id, date)
      : [];

  const allTimes =
    selectedService && selectedStaff && date && !isPastDate
      ? Array.from(
          {
            length:
              Math.floor(
                (timeToMinutes(selectedStaff.workingHours.end) -
                  timeToMinutes(selectedStaff.workingHours.start) -
                  durationToMinutes(selectedService.duration)) /
                  30,
              ) + 1,
          },
          (_, index) =>
            minutesToTime(
              timeToMinutes(selectedStaff.workingHours.start) + index * 30,
            ),
        )
      : [];

  // Se ocultan los horarios que se pisan con un turno ya reservado
  const serviceMinutes = selectedService ? durationToMinutes(selectedService.duration) : 0;
  const availableTimes = allTimes.filter((candidate) => {
    const start = timeToMinutes(candidate);
    const end = start + serviceMinutes;
    return !takenSlots.some((slot) => start < slot.end && end > slot.start);
  });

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
                    Presencial • {selectedService.duration} • Seña $
                    {selectedService.deposit.toLocaleString("es-AR")}
                    </p>
                </div>

                <p className="shrink-0 text-lg font-bold text-[var(--ui-accent)]">
                    ${selectedService.price.toLocaleString("es-AR")}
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
                            Horario: {employee.workingHours.start}–{employee.workingHours.end}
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
                            Fecha seleccionada: {formatBookingDate(date)}
                            </p>

                            <h2 className="ui-serif-title mt-2 text-2xl">
                            Elegí un horario
                            </h2>

                            {isPastDate && (
                              <p role="alert" data-testid="past-date" className="mt-4 rounded-xl bg-red-50 p-4 font-semibold text-red-700">
                                Esa fecha ya pasó. Elegí una fecha a partir de hoy.
                              </p>
                            )}

                            {!isPastDate && availableTimes.length === 0 && (
                              <p className="mt-4 rounded-xl bg-[var(--biz-accent-soft)] p-4">
                                No quedan horarios disponibles ese día. Probá con otra fecha.
                              </p>
                            )}

                            <div className="mt-4 grid grid-cols-3 gap-3">
                            {availableTimes.map((availableTime) => (
                                <Link
                                    key={availableTime}
                                    href={`/site/${slug}/booking?serviceId=${selectedService.id}&staffId=${selectedStaff.id}&date=${date}&time=${availableTime}`}
                                    aria-current={time === availableTime ? "true" : undefined}
                                    className={`rounded-full border px-3 py-3 text-center font-semibold transition active:scale-[0.98] ${
                                    time === availableTime
                                        ? "border-transparent bg-[image:var(--ui-gradient)] text-white"
                                        : "border-[var(--ui-border-strong)] bg-white hover:bg-[var(--biz-accent-soft)]"
                                    }`}
                                >
                                    {availableTime}
                                </Link>
                                ))}
                            </div>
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
                        <p>Fecha: {formatBookingDate(date)}</p>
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
