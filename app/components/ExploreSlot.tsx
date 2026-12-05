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

// "Libre hoy 17:30": informa; al tocarlo abre la reserva con ese horario ya elegido, sin salir de Explorar.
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
  if (!slot) return <span aria-hidden="true" className="block min-h-10" />;

  return (
    <button
      type="button"
      data-testid="explore-slot"
      onClick={() => onPick(slot)}
      className="pointer-events-auto relative flex min-h-10 items-center gap-2 rounded-full bg-white px-3 text-xs font-bold text-[#14532d] [text-shadow:none] after:absolute after:inset-x-0 after:-inset-y-0.5"
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-green-600" />
      <span data-testid="first-slot">
        Libre {dayLabel(slot.date).toLowerCase()} {slot.time}
      </span>
    </button>
  );
}
