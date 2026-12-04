"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getBusinessBySlug } from "../../data/businesses";
import { buildIcs, downloadIcs } from "../../lib/calendar";
import { formatDateLong } from "../../lib/format";
import { readMyBookings, removeMyBooking, splitBookings, type SavedBooking } from "../../lib/myBookings";
import { buildWhatsAppLink } from "../../lib/whatsapp";
import ButtonLink from "../components/ButtonLink";
import { EXAMPLE_NO_WHATSAPP, ExampleTag } from "../components/ExampleNotice";
import Icon from "../components/Icon";

function BookingItem({ booking, past, onRemove }: { booking: SavedBooking; past: boolean; onRemove: () => void }) {
  // También para turnos guardados antes: un negocio de ejemplo no ofrece WhatsApp.
  const example = getBusinessBySlug(booking.slug)?.example ?? false;
  const whatsapp = example ? null : buildWhatsAppLink(
    booking.whatsapp ?? "",
    `Hola ${booking.business}, te escribo por mi turno ${booking.code}: ${booking.service} el ${formatDateLong(booking.date).toLowerCase()} a las ${booking.time}.`,
  );
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.mapsQuery)}`;

  function addToCalendar() {
    const appointment = {
      business: booking.business,
      city: booking.city,
      address: booking.address,
      service: booking.service,
      staff: booking.staff,
      date: booking.date,
      time: booking.time,
      duration: booking.duration,
    };
    downloadIcs(`turno-${booking.slug}-${booking.date}.ics`, buildIcs(appointment, `${booking.code}-${booking.slug}@turnoflow`));
  }

  return (
    <li data-testid="my-booking" className="ui-card p-5">
      <p className="ui-eyebrow flex items-center gap-2 text-xs">
        {booking.business}
        {example && <ExampleTag />}
      </p>
      <h3 className="mt-1 text-xl font-bold">{booking.service}</h3>
      <p className="mt-1 text-[var(--ui-muted)]">
        {formatDateLong(booking.date)} · {booking.time} · con {booking.staff}
      </p>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Código: <span className="font-semibold text-[var(--ui-text)]">{booking.code}</span>
      </p>

      {example && !past && (
        <p className="mt-2 text-sm text-[var(--ui-muted)]">Turno de prueba. WhatsApp: {EXAMPLE_NO_WHATSAPP.toLowerCase()}.</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {!past && (
          <>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary ui-btn-sm">
                <Icon name="chat" className="h-4 w-4" />
                Hablar por WhatsApp
              </a>
            )}
            <button type="button" onClick={addToCalendar} className="ui-btn ui-btn-outline ui-btn-sm">
              <Icon name="calendar" className="h-4 w-4" />
              Agregar al calendario
            </button>
          </>
        )}
        <a href={maps} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-outline ui-btn-sm">
          <Icon name="pin" className="h-4 w-4" />
          Cómo llegar
        </a>
        {past && (
          <Link href={`/site/${booking.slug}/services`} className="ui-btn ui-btn-outline ui-btn-sm">
            Reservar de nuevo
          </Link>
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar de la lista: ${booking.service} en ${booking.business}`}
          className="min-h-11 px-2 text-sm font-semibold text-[var(--ui-muted)] underline underline-offset-4"
        >
          Quitar de la lista
        </button>
      </div>
    </li>
  );
}

export default function MyBookings() {
  // Hasta leer el navegador no se sabe si hay turnos: null = todavía no.
  const [list, setList] = useState<SavedBooking[] | null>(null);

  useEffect(() => {
    queueMicrotask(() => setList(readMyBookings()));
  }, []);

  if (list === null) {
    return <p role="status" className="mt-10 text-[var(--ui-muted)]">Buscando tus turnos…</p>;
  }

  if (list.length === 0) {
    return (
      <div data-testid="my-bookings-empty" className="ui-card mt-10 p-8 text-center">
        <p className="text-lg font-semibold">Todavía no reservaste turnos desde este dispositivo</p>
        <p className="mt-2 text-sm text-[var(--ui-muted)]">
          Cuando reserves, tu turno aparece acá con su código y atajos para avisar al negocio.
        </p>
        <ButtonLink href="/" className="mt-5">
          Ver negocios
        </ButtonLink>
      </div>
    );
  }

  const { upcoming, past } = splitBookings(list);
  const remove = (code: string) => {
    removeMyBooking(code);
    setList(readMyBookings());
  };

  return (
    <>
      <section aria-labelledby="proximos" className="mt-10">
        <h2 id="proximos" className="text-2xl font-bold">
          Próximos
        </h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-[var(--ui-muted)]">No tenés turnos próximos.</p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {upcoming.map((item) => (
              <BookingItem key={item.code} booking={item} past={false} onRemove={() => remove(item.code)} />
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="pasados" className="mt-10">
          <h2 id="pasados" className="text-2xl font-bold">
            Pasados
          </h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {past.map((item) => (
              <BookingItem key={item.code} booking={item} past onRemove={() => remove(item.code)} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
