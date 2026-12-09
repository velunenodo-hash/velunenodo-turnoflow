"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { nearbyTimes, nextDayWithRoom } from "../../../../../lib/suggestions";
import { durationToMinutes } from "../../../../../lib/slots";
import { formatDateLong } from "../../../../../lib/format";
import { HONEYPOT_FIELD } from "../../../../../lib/bookingGuard";
import { checkBookingForm, readBookingMemory, sendBooking } from "../../../../../lib/submitBooking";
import { buildIcs, downloadIcs, googleCalendarLink, shareAppointmentLink } from "../../../../../lib/calendar";
import { formatDateShort, formatPrice } from "../../../../../lib/format";
import { bookingCode } from "../../../../../lib/myBookings";
import { bookingMemoryKey, writePref } from "../../../../../lib/panelPrefs";
import { MAX_PERSON_NAME, MAX_PHONE } from "../../../../../lib/validation";
import { buildWhatsAppLink } from "../../../../../lib/whatsapp";
import { EXAMPLE_NO_WHATSAPP } from "../../../../components/ExampleNotice";
import Icon from "../../../../components/Icon";
import { Spinner } from "../../../../components/Loading";
import { BookingSummaryRow } from "../BookingBar";
import BookingSteps from "../BookingSteps";
import ShareBusiness from "./ShareBusiness";

type ConfirmBookingProps = {
  slug: string;
  businessName: string;
  city: string;
  address?: string;
  mapsQuery: string;
  whatsapp?: string;
  /** Negocio ficticio: la reserva es de prueba */
  example: boolean;
  serviceId: number;
  staffId: number;
  serviceName: string;
  duration: string;
  staffName: string;
  date: string;
  dateLabel: string;
  time: string;
  staffHours: { start: string; end: string };
  price: number;
  deposit: number;
};

export default function ConfirmBooking(props: ConfirmBookingProps) {
  const { slug, serviceId, staffId, serviceName, staffName, date, dateLabel, price, deposit } = props;
  // El horario puede cambiar acá mismo si el elegido se ocupó (sin perder lo escrito)
  const [time, setTime] = useState(props.time);
  const [suggestions, setSuggestions] = useState<{ times: string[]; next: { date: string; firstTime: string } | null } | null>(null);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  // El negocio no toma más reservas online ese mes: se ofrece escribirle.
  const [atLimit, setAtLimit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // "Recordar mis datos": solo en este navegador. `stored` dice si ya hay datos guardados.
  const [remember, setRemember] = useState(false);
  const [stored, setStored] = useState(false);
  // Cuándo se abrió el formulario: no se confirma antes de 3 segundos.
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      const data = readBookingMemory();
      if (!data) return;
      // Lo que la persona ya escribió no se pisa
      setCustomer((current) => current || data.customer);
      setPhone((current) => current || data.phone);
      setRemember(true);
      setStored(true);
    });
  }, []);

  function forgetData() {
    writePref(bookingMemoryKey, null);
    setCustomer("");
    setPhone("");
    setRemember(false);
    setStored(false);
  }

  // Campo al que se refiere el aviso, para asociarlo y llevar ahí el foco.
  const invalid = error.startsWith("Escribí tu nombre")
    ? "customer"
    : error.startsWith("Escribí un teléfono")
      ? "phone"
      : null;
  const fieldProps = (name: "customer" | "phone") =>
    invalid === name ? { "aria-invalid": true, "aria-describedby": "booking-error" } : {};

  useEffect(() => {
    if (invalid) document.querySelector<HTMLInputElement>(`input[name="${invalid}"]`)?.focus();
  }, [invalid, error]);

  // Solo después de guardar el turno, y si el negocio tiene número.
  const whatsappLink = saved
    ? buildWhatsAppLink(
        props.whatsapp ?? "",
        `Hola ${props.businessName}, soy ${customer.trim()}. Reservé ${serviceName} con ${staffName} el ${dateLabel.toLowerCase()} a las ${time}.`
      )
    : null;

  const limitLink = atLimit
    ? buildWhatsAppLink(
        props.whatsapp ?? "",
        `Hola ${props.businessName}, soy ${customer.trim()}. Quiero un turno de ${serviceName} con ${staffName} el ${dateLabel.toLowerCase()} a las ${time}.`
      )
    : null;

  // El turno guardado, para llevarlo al calendario o compartirlo.
  const appointment = {
    business: props.businessName,
    city: props.city,
    address: props.address,
    service: serviceName,
    staff: staffName,
    date,
    time,
    duration: props.duration,
  };

  function addToCalendar() {
    const id = `${slug}-${date}-${time.replace(":", "")}-${staffId}`;

    downloadIcs(`turno-${slug}-${date}.ics`, buildIcs(appointment, `${id}@turnoflow`));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setAtLimit(false);

    // Primero lo que la persona puede corregir, sin esperas.
    const formError = checkBookingForm(customer, phone, String(new FormData(event.currentTarget).get(HONEYPOT_FIELD) ?? ""));
    if (formError) {
      setError(formError);
      return;
    }

    setSaving(true);

    // Si se tocó antes de los 3 segundos, se espera lo que falta (se ve "Guardando...").
    const result = await sendBooking({
      input: { slug, serviceId, staffId, date, time, customer, phone },
      openedAt: openedAt.current,
      remember,
      details: {
        business: props.businessName,
        city: props.city,
        address: props.address,
        whatsapp: props.whatsapp,
        mapsQuery: props.mapsQuery,
        service: serviceName,
        staff: staffName,
        duration: props.duration,
      },
    });

    setSaving(false);

    if (result.ok) {
      setSaved(true);
      window.scrollTo(0, 0);
    } else {
      setError(result.message);
      setAtLimit(result.reason === "limit");
      if (result.reason === "taken") void loadSuggestions();
    }
  }

  // Cuando el horario se ocupó: los 3 libres más cercanos ese día y el próximo día con lugar.
  async function loadSuggestions() {
    const minutes = durationToMinutes(props.duration);
    const staff = { workingHours: props.staffHours };
    const [times, next] = await Promise.all([
      nearbyTimes({ slug, staffId, staff, serviceMinutes: minutes, date, around: time }),
      nextDayWithRoom({ slug, staffList: [{ id: staffId, ...staff }], serviceMinutes: minutes, fromDate: date }),
    ]);
    setSuggestions({ times, next });
  }

  function pickSuggested(newTime: string) {
    setTime(newTime);
    setSuggestions(null);
    setError("");
    const url = new URL(window.location.href);
    url.searchParams.set("time", newTime);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <BookingSteps
        current={saved ? 4 : 3}
        // Antes de confirmar se puede volver a cualquier paso; el día y el horario elegidos se conservan.
        links={
          saved
            ? undefined
            : [
                `/site/${slug}/services`,
                `/site/${slug}/booking?serviceId=${serviceId}&staffId=${staffId}&date=${date}&time=${time}`,
              ]
        }
      />

      <div className="mt-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[image:var(--ui-gradient)] text-3xl text-white">
          {saved ? <span aria-hidden="true">✓</span> : <Icon name="calendar" className="h-8 w-8" />}
        </div>

        <p className="ui-accent-eyebrow mt-6">
          {saved ? "Reserva confirmada" : "Último paso"}
        </p>

        <h1 className="ui-serif-title mt-2 text-4xl">
          {saved ? "¡Tu turno está listo!" : "Confirmá tu reserva"}
        </h1>

        <p className="mt-3 break-words text-[var(--ui-muted)]">
          {saved
            ? `Gracias, ${customer.trim()}. El negocio va a confirmar tu turno. Guardá los datos de tu reserva.`
            : "Dejanos tu nombre y teléfono para reservar el turno."}
        </p>
      </div>

      <div data-testid="booking-summary" className="ui-card mt-8 border-t-4 border-t-[var(--ui-accent)] p-6">
        <p className="ui-accent-eyebrow">
          {saved ? "Datos de tu turno" : "Tu turno elegido"}
        </p>

        <h2 className="ui-serif-title mt-2 text-2xl">{serviceName}</h2>

        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          {[
            ["Profesional", staffName],
            ["Fecha", dateLabel],
            ["Horario", time],
            ["Precio", formatPrice(price)],
            ["Seña", formatPrice(deposit)],
            ...(saved
              ? [
                  ["A nombre de", customer.trim()],
                  ["Teléfono", phone.trim()],
                  ["Estado", "Pendiente de que el negocio lo confirme"],
                ]
              : []),
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[var(--ui-muted)]">{label}</dt>
              <dd className="mt-1 break-words font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        {!saved && (
          <Link
            href={`/site/${slug}/booking?serviceId=${serviceId}&staffId=${staffId}&date=${date}`}
            className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--ui-accent)] underline"
          >
            Cambiar fecha u horario
          </Link>
        )}
      </div>

      {props.example && (
        <p data-testid="example-booking" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
          <strong>Reserva de prueba:</strong> este negocio es de ejemplo y no existe. Nadie va a atender este turno.
        </p>
      )}

      {!saved && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Campo trampa (honeypot): fuera de pantalla, sin foco y sin avisar a lectores de pantalla. */}
          <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
            <input type="text" name={HONEYPOT_FIELD} aria-label="No completar este campo" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          <label className="block">
            <span className="text-sm font-semibold">Tu nombre</span>
            <input
              type="text"
              name="customer"
              {...fieldProps("customer")}
              value={customer}
              onChange={(event) => setCustomer(event.target.value)}
              autoComplete="name"
              maxLength={MAX_PERSON_NAME}
              className="ui-field mt-2"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold">Tu WhatsApp</span>
            <span id="phone-help" className="mt-0.5 block text-sm text-[var(--ui-muted)]">
              Lo usa el negocio para recordarte el turno y avisarte si hay algún cambio.
            </span>
            <input
              type="tel"
              name="phone"
              {...fieldProps("phone")}
              aria-required="true"
              {...(invalid === "phone" ? {} : { "aria-describedby": "phone-help" })}
              maxLength={MAX_PHONE}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              placeholder="Ej: 11 2345 6789"
              className="ui-field mt-2"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="remember"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-5 w-5 shrink-0 accent-[var(--ui-accent)]"
              />
              Recordar mis datos en este dispositivo
            </label>

            {stored && (
              <button
                type="button"
                data-testid="forget-data"
                onClick={forgetData}
                className="min-h-11 text-sm font-semibold text-[var(--ui-accent)] underline underline-offset-4"
              >
                Borrar mis datos
              </button>
            )}
          </div>

          {/* En el celular queda fijo abajo: resumen, aviso si algo falla y el botón. */}
          <div data-testid="booking-bar" className="ui-booking-bar space-y-3 md:space-y-4">
            <BookingSummaryRow service={serviceName} price={price} minutes={durationToMinutes(props.duration)} detail={`${formatDateShort(date)} · ${time} · ${staffName}`} />

            {suggestions && (
              <div data-testid="suggestions" className="rounded-xl bg-[var(--biz-accent-soft)] p-3 text-sm">
                <p className="font-semibold">Ese horario ya no está. Probá con:</p>
                {suggestions.times.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {suggestions.times.map((near) => (
                      <button key={near} type="button" onClick={() => pickSuggested(near)} className="ui-btn ui-btn-outline ui-btn-sm bg-white">
                        {near}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1">Ese día no quedan más horarios.</p>
                )}
                {suggestions.next && (
                  <Link
                    href={`/site/${slug}/booking?serviceId=${serviceId}&staffId=${staffId}&date=${suggestions.next.date}`}
                    data-testid="suggest-next-day"
                    className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--ui-accent)] underline"
                  >
                    Hay lugar el {formatDateLong(suggestions.next.date)} desde las {suggestions.next.firstTime}
                  </Link>
                )}
              </div>
            )}

            {error && (
              <p role="alert" id="booking-error" data-testid="booking-error" className="ui-appear rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}

            {limitLink && (
              <a data-testid="limit-whatsapp" href={limitLink} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-outline w-full bg-white">
                Escribile por WhatsApp
              </a>
            )}

            <button
              type="submit"
              disabled={saving}
              className="ui-btn ui-btn-primary w-full disabled:cursor-wait disabled:opacity-60"
            >
              {saving && <Spinner />}
              {saving ? "Guardando..." : "Confirmar reserva"}
            </button>

            {/* Se abren aparte para no perder lo que ya se escribió */}
            <p data-testid="booking-legal" className="text-center text-xs leading-5 text-[var(--ui-muted)] md:text-sm md:leading-6">
              Al reservar aceptás los{" "}
              <Link href="/terminos" target="_blank" className="font-semibold text-[var(--ui-accent)] underline">
                términos
              </Link>{" "}
              y la{" "}
              <Link href="/privacidad" target="_blank" className="font-semibold text-[var(--ui-accent)] underline">
                política de privacidad
              </Link>
              .
            </p>
          </div>
        </form>
      )}

      {saved && (
        <p data-testid="booking-code" className="mt-6 text-center text-sm text-[var(--ui-muted)]">
          Tu código de turno: <span className="font-semibold text-[var(--ui-text)]">{bookingCode({ slug, date, time, staffId, serviceId })}</span>
        </p>
      )}

      {saved && (
        <div data-testid="calendar-actions" className="mt-3 grid gap-3 sm:grid-cols-2">
          <a
            href={googleCalendarLink(appointment)}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-btn ui-btn-outline w-full bg-white"
          >
            <Icon name="calendar" className="h-5 w-5" />
            Agregar a Google Calendar
          </a>
          <button type="button" onClick={addToCalendar} className="ui-btn ui-btn-outline w-full bg-white">
            <Icon name="calendar" className="h-5 w-5" />
            Descargar para otro calendario
          </button>
          <a
            href={shareAppointmentLink(appointment, dateLabel)}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-btn ui-btn-outline w-full bg-white sm:col-span-2"
          >
            <Icon name="chat" className="h-5 w-5" />
            Compartir por WhatsApp
          </a>
        </div>
      )}

      {whatsappLink && (
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="ui-btn ui-btn-outline mt-3 w-full bg-white"
        >
          Escribinos por WhatsApp
        </a>
      )}

      {saved && props.example && (
        <p data-testid="example-no-whatsapp" className="mt-3 text-center text-sm text-[var(--ui-muted)]">
          Escribirle al negocio: {EXAMPLE_NO_WHATSAPP.toLowerCase()}.
        </p>
      )}

      {saved && <ShareBusiness slug={slug} businessName={props.businessName} />}

      {saved && (
        <Link href="/mis-turnos" className="ui-btn ui-btn-outline mt-3 w-full bg-white">
          Ver mis turnos
        </Link>
      )}

      <Link
        href={`/site/${slug}`}
        className={`ui-btn mt-3 w-full ${saved ? "ui-btn-primary" : "ui-btn-outline"}`}
      >
        Volver al negocio
      </Link>
    </>
  );
}
