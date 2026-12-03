"use client";

import { useEffect, useState } from "react";
import type { Business } from "../../data/businesses";
import { firstOpenSlot, type FirstSlot } from "../../lib/openSlots";
import { dayLabel } from "./ExploreBooking";

type FirstSlotButtonProps = {
  business: Business;
  /** Recién ahí se consulta la agenda (no se piden las de todos los negocios juntos) */
  active: boolean;
  /** Cambia después de reservar, para volver a consultar */
  version?: number;
  onPick: (slot: FirstSlot) => void;
  className?: string;
};

// "Hoy 17:30 libre": el primer horario libre real del servicio más corto. Tocarlo abre la reserva.
export default function FirstSlotButton({ business, active, version = 0, onPick, className = "" }: FirstSlotButtonProps) {
  // undefined: todavía no se sabe; null: no hay lugar
  const [slot, setSlot] = useState<FirstSlot | null | undefined>(undefined);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    firstOpenSlot(business).then((result) => {
      if (alive) setSlot(result);
    });
    return () => {
      alive = false;
    };
  }, [business, active, version]);

  const base = `inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold [text-shadow:none] ${className}`;

  if (slot === undefined) return <span aria-hidden="true" className="block min-h-11" />;
  if (slot === null) {
    return (
      <span data-testid="first-slot" className={`${base} bg-black/60 text-white`}>
        Sin lugar esta semana
      </span>
    );
  }

  return (
    <button type="button" data-testid="first-slot" onClick={() => onPick(slot)} className={`${base} bg-white text-[#14532d]`}>
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-green-600" />
      {dayLabel(slot.date)} {slot.time} libre
    </button>
  );
}
