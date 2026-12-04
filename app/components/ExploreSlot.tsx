"use client";

import { useEffect, useState } from "react";
import type { Business } from "../../data/businesses";
import { firstOpenSlot, type FirstSlot } from "../../lib/openSlots";
import { dayLabel } from "./ExploreBooking";

// Los mismos días que mira la portada del negocio ("Próximo turno libre").
export const EXPLORE_DAYS = 14;

type ExploreSlotProps = {
  business: Business;
  /** Solo las tarjetas que se ven (y sus vecinas) consultan la agenda */
  active: boolean;
  /** Cambia después de reservar, para volver a consultar */
  version: number;
  onPick: (slot: FirstSlot) => void;
};

// "Libre hoy 17:30 · Reservar": abre la reserva con ese horario ya elegido, sin salir de Explorar.
// Sin lugar en 14 días no se muestra nada.
export default function ExploreSlot({ business, active, version, onPick }: ExploreSlotProps) {
  // undefined: todavía no se sabe; null: no hay lugar
  const [slot, setSlot] = useState<FirstSlot | null | undefined>(undefined);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    firstOpenSlot(business, EXPLORE_DAYS).then((result) => {
      if (alive) setSlot(result);
    });
    return () => {
      alive = false;
    };
  }, [business, active, version]);

  if (slot === null) return null;
  // Se guarda el lugar para que el texto no salte cuando llega el horario.
  if (!slot) return <span aria-hidden="true" className="block min-h-11" />;

  return (
    <button
      type="button"
      data-testid="explore-slot"
      onClick={() => onPick(slot)}
      className="pointer-events-auto flex min-h-11 items-center gap-2 rounded-full bg-white py-1 pl-4 pr-1 text-sm font-bold text-[#14532d] [text-shadow:none]"
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-green-600" />
      <span data-testid="first-slot">
        Libre {dayLabel(slot.date).toLowerCase()} {slot.time}
      </span>
      <span className="rounded-full bg-[var(--slide-accent)] px-3 py-1.5 text-white">Reservar</span>
    </button>
  );
}
