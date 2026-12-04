"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Business } from "../../../data/businesses";
import { formatDateShort } from "../../../lib/format";
import { argentinaNow, firstOpenSlot, type FirstSlot } from "../../../lib/openSlots";
import { addDays } from "../../../lib/suggestions";

const DAYS_AHEAD = 14;

function dayName(date: string) {
  const today = argentinaNow().date;
  if (date === today) return "hoy";
  return date === addDays(today, 1) ? "mañana" : formatDateShort(date);
}

// "Próximo turno libre: hoy 17:30". Se calcula en el navegador (la página se guarda 30 s) con la
// misma disponibilidad que la reserva. Sin lugar en 14 días no se muestra nada.
export default function NextSlot({ business }: { business: Business }) {
  // undefined: todavía no se sabe; null: no hay lugar
  const [slot, setSlot] = useState<FirstSlot | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    firstOpenSlot(business, DAYS_AHEAD).then((result) => {
      if (alive) setSlot(result);
    });
    return () => {
      alive = false;
    };
  }, [business]);

  if (slot === null) return null;
  // Se guarda el lugar para que los botones no salten cuando llega el horario.
  if (!slot) return <span aria-hidden="true" className="block min-h-11" />;

  return (
    <Link
      data-testid="next-slot"
      href={`/site/${business.slug}/booking?serviceId=${slot.serviceId}&staffId=${slot.staffId}&date=${slot.date}&time=${slot.time}`}
      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"
    >
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-white" />
      Próximo turno libre: {dayName(slot.date)} {slot.time}
    </Link>
  );
}
