import Link from "next/link";
import Breadcrumbs from "../../../components/Breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getAllServices } from "../../../../data/businesses";
import { getSiteBusiness } from "../../../../lib/siteBusiness";
import { SlotsSkeleton } from "../../../components/Loading";
import BookingSteps from "./BookingSteps";
import { formatDateLong, formatDateShort, formatPrice, formatTime } from "../../../../lib/format";
import BookingBar from "./BookingBar";
import BookingCalendar from "./BookingCalendar";
import NoTurns from "./NoTurns";
import { durationToMinutes } from "../../../../lib/slots";
import { todayInArgentina } from "./dates";
import TimeSlots from "./TimeSlots";

type BookingPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
  serviceId?: string;
  staffId?: string;
  any?: string;
  date?: string;
  time?: string;
  mes?: string;
  // Links directos (QR y redes): ?servicio=<id>&profesional=<id>
  servicio?: string;
  profesional?: string;
  // "Reservar de nuevo" desde Mis turnos: el nombre del servicio de aquel turno
  repetir?: string;
}>;
};

export default async function BookingPage({
  params,
  searchParams,
}: BookingPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const { any, date, time, mes } = query;
  const serviceId = query.serviceId ?? query.servicio;
  const staffId = query.staffId ?? query.profesional;

  const business = await getSiteBusiness(slug);

  if (!business) {
    notFound();
  }

  if (query.repetir) {
    // El mismo servicio ya elegido; si el negocio ya no lo ofrece, su catálogo.
    const again = getAllServices(business).find((service) => service.name === query.repetir);
    redirect(again ? `/site/${slug}/booking?serviceId=${again.id}` : `/site/${slug}/services`);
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
  // Link directo a una persona, sin servicio: se le muestra qué hace para que elija.
  const linkedStaff = !serviceId ? business.staff.find((employee) => employee.id === Number(staffId)) : undefined;
  const linkedServices = linkedStaff
    ? getAllServices(business).filter((service) => service.staffIds?.includes(linkedStaff.id))
    : [];
  // "Cualquier profesional": se muestran los horarios de todas y cada horario queda con una profesional real
  const anyStaff = availableStaff.length > 1 && (staffId === "any" || any === "1");
  const staffChosen = Boolean(selectedStaff) || anyStaff;

  // Sin servicio elegido (o con uno que no existe) no hay pantalla de error: se lleva al catálogo con un aviso amable.
  if (!selectedService && !(linkedStaff && linkedServices.length > 0)) {
    redirect(`/site/${slug}/services?aviso=servicio`);
  }

  const today = todayInArgentina();
  const isPastDate = Boolean(date && date < today);
  // Con día y horario elegidos solo falta pasar a "Tus datos".
  const confirmHref =
    selectedService && selectedStaff && date && !isPastDate && time
      ? `/site/${slug}/booking/confirmation?serviceId=${selectedService.id}&staffId=${selectedStaff.id}&date=${date}&time=${time}`
      : null;

  return (
    <main className="min-h-screen px-5 py-4 md:py-6">
      <section className="mx-auto max-w-xl">
        <Link
          href={`/site/${slug}/services`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--ui-accent)]"
        >
          ← Volver a servicios
        </Link>

        <div className="mt-2 md:mt-3">
          <Breadcrumbs
            items={[
              { label: business.name, href: `/site/${slug}` },
              { label: "Servicios", href: `/site/${slug}/services` },
              { label: "Reserva" },
            ]}
          />
        </div>

        <div className="mt-2 md:mt-6">
          <BookingSteps
            current={selectedService ? 2 : 1}
            links={[`/site/${slug}/services`]}
          />
        </div>

        <div className="mt-5 md:mt-8">
          <p className="ui-accent-eyebrow">
            Reserva · {business.name}
          </p>

          <h1 className="ui-serif-title mt-2 text-3xl md:text-4xl">
            {staffChosen ? "Elegí fecha y hora" : linkedServices.length > 0 ? "Elegí un servicio" : "Elegí una profesional"}
          </h1>

          {selectedService ? (
            <div className="ui-card mt-4 border-t-4 border-t-[var(--ui-accent)] p-4 md:mt-6 md:p-5">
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
            ) : linkedStaff && linkedServices.length > 0 ? (
            <div data-testid="staff-link" className="mt-6">
              <h2 className="ui-serif-title text-2xl">¿Qué te hacés con {linkedStaff.name}?</h2>
              <div className="mt-4 space-y-3">
                {linkedServices.map((service) => (
                  <Link
                    key={service.id}
                    href={`/site/${slug}/booking?serviceId=${service.id}&staffId=${linkedStaff.id}`}
                    className="ui-card ui-card-hover flex w-full items-center justify-between gap-4 p-5"
                  >
                    <span className="font-bold">{service.name}</span>
                    <span className="shrink-0 font-bold text-[var(--ui-accent)]">{formatPrice(service.price)}</span>
                  </Link>
                ))}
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
            <div id="profesionales" className="mt-6 scroll-mt-4 md:mt-8">
                <h2 className="ui-serif-title text-2xl">
                Profesionales disponibles
                </h2>

                <div className="mt-4 space-y-3">
                {availableStaff.length > 0 ? (
                    <>
                    {availableStaff.map((employee) => (
                    <Link
                        key={employee.id}
                        href={`/site/${slug}/booking?serviceId=${serviceId}&staffId=${employee.id}`}
                        aria-current={!anyStaff && selectedStaff?.id === employee.id ? "true" : undefined}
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
                    ))}
                    {availableStaff.length > 1 && (
                    <Link
                        href={`/site/${slug}/booking?serviceId=${serviceId}&staffId=any`}
                        aria-current={anyStaff ? "true" : undefined}
                        className="ui-card ui-card-hover flex w-full items-center justify-between p-5 text-left aria-[current=true]:border-[var(--ui-accent)] aria-[current=true]:bg-[var(--biz-accent-soft)]"
                        >
                        <div>
                        <p className="font-bold">Cualquier profesional</p>
                        <p className="mt-1 text-sm text-[var(--ui-muted)]">Te mostramos todos los horarios libres.</p>
                        </div>

                        <span aria-hidden="true" className="text-xl text-[var(--ui-accent)]">
                        ›
                        </span>
                    </Link>
                    )}
                    </>
                ) : (
                    <div className="ui-card p-5 text-center">
                    <p className="text-[var(--ui-muted)]">
                    No hay profesionales asignadas a este servicio.
                    </p>
                    <Link href={`/site/${slug}/services`} className="ui-btn ui-btn-outline ui-btn-sm mt-4">
                    Elegir otro servicio
                    </Link>
                    </div>
                )}
                </div>
            </div>
            )}
            {selectedService && staffChosen && (
                <div id="fecha" className="ui-card mt-6 scroll-mt-4 p-5 md:mt-8">
                    <p className="ui-accent-eyebrow">
                    Siguiente paso
                    </p>

                    <h2 className="ui-serif-title mt-2 text-2xl">
                    Elegí una fecha
                    </h2>

                    <p className="mt-2 text-sm text-[var(--ui-muted)]">
                    {anyStaff ? (selectedStaff ? `Cualquier profesional: te atiende ${selectedStaff.name}` : "Cualquier profesional") : `Profesional seleccionada: ${selectedStaff?.name}`}
                    </p>

                    <Suspense key={`cal-${anyStaff ? "any" : selectedStaff?.id}-${mes ?? ""}`} fallback={<p role="status" className="mt-4 text-sm text-[var(--ui-muted)]">Cargando el calendario…</p>}>
                      <BookingCalendar
                        slug={slug}
                        serviceId={selectedService.id}
                        serviceMinutes={durationToMinutes(selectedService.duration)}
                        staffList={anyStaff ? availableStaff : selectedStaff ? [selectedStaff] : []}
                        staffParam={anyStaff ? "any" : selectedStaff!.id}
                        today={today}
                        date={date}
                        month={mes}
                        empty={<NoTurns business={business} />}
                      />
                    </Suspense>

                    <p className="mt-4 text-sm text-[var(--ui-muted)]">O escribí la fecha:</p>

                    <form id="booking-date" method="get" className="mt-2">
                    <input
                        type="hidden"
                        name="serviceId"
                        value={selectedService.id}
                    />

                    <input
                        type="hidden"
                        name="staffId"
                        value={anyStaff ? "any" : selectedStaff?.id}
                    />

                    <input
                        key={`${anyStaff ? "any" : selectedStaff?.id}-${date ?? ""}`}
                        type="date"
                        name="date"
                        aria-label="Fecha del turno"
                        defaultValue={date}
                        min={today}
                        required
                        className="ui-field"
                    />

                    {/* Antes de elegir el día, en el celular este botón está en la barra de abajo. */}
                    <button
                        type="submit"
                        className={`ui-btn ui-btn-primary mt-4 w-full ${date ? "" : "max-md:hidden"}`}
                    >
                        Continuar
                    </button>
                    </form>
                    {date && (
                        <div id="horarios" className="mt-6 scroll-mt-4">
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
                              <Suspense key={`${anyStaff ? "any" : selectedStaff?.id}-${date}`} fallback={<SlotsSkeleton />}>
                                <TimeSlots
                                  slug={slug}
                                  service={selectedService}
                                  staffList={anyStaff ? availableStaff : selectedStaff ? [selectedStaff] : []}
                                  anyStaff={anyStaff}
                                  date={date}
                                  time={time}
                                />
                              </Suspense>
                            )}
                        </div>
)}
                    {confirmHref && date && (
                    <div className="ui-accent-panel mt-6 p-5 max-md:hidden">
                        <p className="text-sm font-bold uppercase tracking-[0.18em]">
                        Resumen
                        </p>

                        <h2 className="ui-serif-title mt-2 text-2xl">
                        Confirmá tu turno
                        </h2>

                        <div className="mt-4 space-y-2 text-sm">
                        <p>Servicio: {selectedService.name}</p>
                        <p>Profesional: {selectedStaff?.name}</p>
                        <p>Fecha: {formatDateLong(date)}</p>
                        <p>Horario: {time}</p>
                        </div>
                        <Link
                            href={confirmHref}
                            className="ui-btn ui-btn-light mt-5 w-full"
                            >
                            Confirmar reserva
                            </Link>
                    </div>
                    )}
                </div>
                )}
        </div>

        {selectedService && (
          <BookingBar
            service={selectedService.name}
            price={selectedService.price}
            minutes={durationToMinutes(selectedService.duration)}
            detail={
              !staffChosen
                ? "Falta elegir profesional"
                : !date
                  ? `Con ${selectedStaff?.name ?? "cualquier profesional"} · falta el día`
                  : isPastDate
                    ? "Esa fecha ya pasó"
                    : time
                      ? `${formatDateShort(date)} · ${time} · ${selectedStaff?.name}`
                      : `${formatDateShort(date)} · falta el horario`
            }
          >
            {confirmHref ? (
              <Link href={confirmHref} className="ui-btn ui-btn-primary w-full">
                Confirmar reserva
              </Link>
            ) : !staffChosen ? (
              <a href="#profesionales" className="ui-btn ui-btn-primary w-full">
                Elegir profesional
              </a>
            ) : !date ? (
              <button type="submit" form="booking-date" className="ui-btn ui-btn-primary w-full">
                Continuar
              </button>
            ) : (
              <a href={isPastDate ? "#fecha" : "#horarios"} className="ui-btn ui-btn-primary w-full">
                {isPastDate ? "Cambiar fecha" : "Elegir horario"}
              </a>
            )}
          </BookingBar>
        )}
      </section>
    </main>
  );
}
