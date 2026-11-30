"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createPublicBooking } from "../../../../../lib/bookings";
import { buildWhatsAppLink } from "../../../../../lib/whatsapp";
import BookingSteps from "../BookingSteps";

type ConfirmBookingProps = {
  slug: string;
  businessName: string;
  whatsapp?: string;
  serviceId: number;
  staffId: number;
  serviceName: string;
  staffName: string;
  date: string;
  dateLabel: string;
  time: string;
  price: number;
  deposit: number;
};

export default function ConfirmBooking(props: ConfirmBookingProps) {
  const { slug, serviceId, staffId, serviceName, staffName, date, dateLabel, time, price, deposit } = props;
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Solo después de guardar el turno, y si el negocio tiene número.
  const whatsappLink = saved
    ? buildWhatsAppLink(
        props.whatsapp ?? "",
        `Hola ${props.businessName}, soy ${customer.trim()}. Reservé ${serviceName} con ${staffName} el ${dateLabel.toLowerCase()} a las ${time}.`
      )
    : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const result = await createPublicBooking({ slug, serviceId, staffId, date, time, customer, phone });

    setSaving(false);

    if (result.ok) {
      setSaved(true);
      window.scrollTo(0, 0);
    } else {
      setError(result.message);
    }
  }

  return (
    <>
      <BookingSteps current={saved ? 4 : 3} />

      <div className="mt-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#efe5d5] text-3xl">
          {saved ? "✓" : "📅"}
        </div>

        <p className="mt-6 text-sm uppercase tracking-[0.25em] text-[#6f6457]">
          {saved ? "Reserva confirmada" : "Último paso"}
        </p>

        <h1 className="mt-2 text-4xl font-bold">
          {saved ? "¡Tu turno está listo!" : "Confirmá tu reserva"}
        </h1>

        <p className="mt-3 text-[#5c5c5c]">
          {saved
            ? `Gracias, ${customer.trim()}. El negocio va a confirmar tu turno. Guardá los datos de tu reserva.`
            : "Dejanos tu nombre y teléfono para reservar el turno."}
        </p>
      </div>

      <div data-testid="booking-summary" className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6f6457]">
          {saved ? "Datos de tu turno" : "Tu turno elegido"}
        </p>

        <h2 className="mt-2 text-xl font-bold">{serviceName}</h2>

        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          {[
            ["Profesional", staffName],
            ["Fecha", dateLabel],
            ["Horario", time],
            ["Precio", `$${price.toLocaleString("es-AR")}`],
            ["Seña", `$${deposit.toLocaleString("es-AR")}`],
            ...(saved
              ? [
                  ["A nombre de", customer.trim()],
                  ["Teléfono", phone.trim()],
                  ["Estado", "Pendiente de que el negocio lo confirme"],
                ]
              : []),
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[#6f6457]">{label}</dt>
              <dd className="mt-1 break-words font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        {!saved && (
          <Link
            href={`/site/${slug}/booking?serviceId=${serviceId}&staffId=${staffId}&date=${date}`}
            className="mt-5 inline-block text-sm font-semibold underline"
          >
            Cambiar fecha u horario
          </Link>
        )}
      </div>

      {!saved && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold">Tu nombre</span>
            <input
              type="text"
              name="customer"
              value={customer}
              onChange={(event) => setCustomer(event.target.value)}
              autoComplete="name"
              className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold">Tu teléfono</span>
            <input
              type="tel"
              name="phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              placeholder="Ej: 11 2345 6789"
              className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3"
            />
          </label>

          {error && (
            <p role="alert" data-testid="booking-error" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="block w-full rounded-xl bg-[#1f1f1f] px-4 py-3 text-center font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Confirmar reserva"}
          </button>
        </form>
      )}

      {whatsappLink && (
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 block w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-center font-semibold"
        >
          Escribinos por WhatsApp
        </a>
      )}

      <Link
        href={`/site/${slug}`}
        className={`mt-3 block w-full rounded-xl px-4 py-3 text-center font-semibold ${
          saved ? "bg-[#1f1f1f] text-white" : "border border-black/10 text-[#1f1f1f]"
        }`}
      >
        Volver al negocio
      </Link>
    </>
  );
}
