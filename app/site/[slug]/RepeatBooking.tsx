"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { hideLastBooking, isLastBookingHidden, lastBookingKey, parseLastBooking } from "../../../lib/lastBooking";
import { readPref } from "../../../lib/panelPrefs";

/*
  "Tu último turno: Corte de pelo con Julieta · Reservar de nuevo". Aparece solo si esta persona ya reservó en
  este negocio desde este navegador, y el servicio y el profesional todavía existen. Lleva directo a elegir fecha.
  Se puede ocultar. Sin nada guardado no aparece.
*/
export default function RepeatBooking({ slug, serviceIds, staffIds }: { slug: string; serviceIds: number[]; staffIds: number[] }) {
  const [closed, setClosed] = useState(false);
  // Se lee del navegador; en el servidor (y al hidratar) no hay nada, así que no hay diferencias entre los dos.
  const stored = useSyncExternalStore(
    () => () => {},
    () => `${readPref(lastBookingKey(slug))}|${isLastBookingHidden(slug)}`,
    () => "null|false",
  );
  const [raw, hidden] = [stored.slice(0, stored.lastIndexOf("|")), stored.endsWith("|true")];
  const last = hidden || closed ? null : parseLastBooking(raw === "null" ? null : raw);

  if (!last || !serviceIds.includes(last.serviceId) || !staffIds.includes(last.staffId)) return null;

  return (
    <div data-testid="repeat-booking" className="ui-card mb-3 flex items-center gap-2 py-1 pl-4 pr-1">
      <p className="min-w-0 flex-1 py-2 text-sm">
        <span className="text-[var(--ui-muted)]">Tu último turno:</span>{" "}
        <span className="font-semibold [overflow-wrap:anywhere]">
          {last.service} con {last.staff}
        </span>
      </p>
      <Link href={`/site/${slug}/booking?serviceId=${last.serviceId}&staffId=${last.staffId}`} className="ui-btn ui-btn-primary ui-btn-sm shrink-0">
        Reservar de nuevo
      </Link>
      <button
        type="button"
        aria-label="Ocultar este aviso"
        onClick={() => {
          hideLastBooking(slug);
          setClosed(true);
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center text-xl leading-none text-[var(--ui-muted)]"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
