"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createPublicBooking } from "../../../../../lib/bookings";

type ConfirmBookingProps = {
  slug: string;
  serviceId: number;
  staffId: number;
  serviceName: string;
  staffName: string;
  date: string;
  time: string;
  price: number;
  deposit: number;
};

export default function ConfirmBooking(props: ConfirmBookingProps) {
  const { slug, serviceId, staffId, serviceName, staffName, date, time, price, deposit } = props;
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const result = await createPublicBooking({ slug, serviceId, staffId, date, time, customer, phone });

    setSaving(false);

    if (result.ok) {
      setSaved(true);
    } else {
      setError(result.message);
    }
  }

  return (
    <>
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#efe5d5] text-3xl">
          {saved ? "✓" : "📅"}
        </div>

        <p className="mt-6 text-sm uppercase tracking-[0.25em] text-[#867b6d]">
          {saved ? "Reserva confirmada" : "Último paso"}
        </p>

        <h1 className="mt-2 text-4xl font-bold">
          {saved ? "¡Tu turno está listo!" : "Confirmá tu reserva"}
        </h1>

        <p className="mt-3 text-[#6d6d6d]">
          {saved
            ? `Gracias, ${customer.trim()}. El negocio va a confirmar tu turno. Guardá los datos de tu reserva.`
            : "Dejanos tu nombre y teléfono para reservar el turno."}
        </p>
      </div>

      <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">{serviceName}</h2>

        <div className="mt-5 space-y-4 text-sm">
          <div>
            <p className="text-[#867b6d]">Profesional</p>
            <p className="mt-1 font-semibold">{staffName}</p>
          </div>
          <div>
            <p className="text-[#867b6d]">Fecha</p>
            <p className="mt-1 font-semibold">{date}</p>
          </div>
          <div>
            <p className="text-[#867b6d]">Horario</p>
            <p className="mt-1 font-semibold">{time}</p>
          </div>
          <div>
            <p className="text-[#867b6d]">Precio</p>
            <p className="mt-1 font-semibold">${price.toLocaleString("es-AR")}</p>
          </div>
          <div>
            <p className="text-[#867b6d]">Seña</p>
            <p className="mt-1 font-semibold">${deposit.toLocaleString("es-AR")}</p>
          </div>
        </div>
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
            <p data-testid="booking-error" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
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

      <Link
        href={`/site/${slug}`}
        className={`mt-6 block w-full rounded-xl px-4 py-3 text-center font-semibold ${
          saved ? "bg-[#1f1f1f] text-white" : "border border-black/10 text-[#1f1f1f]"
        }`}
      >
        Volver al negocio
      </Link>
    </>
  );
}
