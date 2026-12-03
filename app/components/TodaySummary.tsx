"use client";

import Link from "next/link";
import { useState } from "react";
import type { Appointment } from "../../data/appointments";
import { formatDateShort, formatPrice, formatTime } from "../../lib/format";
import type { FreeGap } from "../../lib/todaySummary";

type Props = {
  shownOnPhone: boolean; // en compu se ve siempre; en el celular, al tocar "Resumen"
  today: string;
  upcoming: Appointment[]; // los próximos turnos, ya ordenados
  gaps: FreeGap[];
  pending: number;
  income: number;
  newAppointmentHref: string;
  onOpenAppointment: (appointment: Appointment) => void;
  onShowPending: () => void;
  onShowToday: () => void;
};

const chip = "ui-btn ui-btn-sm ui-btn-outline min-w-0 !px-2 text-center font-medium";

// Los datos de hoy. En el celular arranca cerrado, así la agenda sigue en la primera pantalla.
export default function TodaySummary(props: Props) {
  const [open, setOpen] = useState<"next" | "gaps" | null>(null);
  const toggle = (panel: "next" | "gaps") => setOpen((current) => (current === panel ? null : panel));

  return (
    <section
      id="today-summary"
      aria-label="Resumen de hoy"
      data-testid="today-summary"
      className={`mb-3 min-w-0 print:hidden ${props.shownOnPhone ? "" : "max-sm:hidden"}`}
    >
      <div className="theme-panel grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button type="button" aria-expanded={open === "next"} onClick={() => toggle("next")} className={chip}>
          Próximos: {props.upcoming.length}
        </button>
        <button type="button" onClick={props.onShowPending} className={chip}>
          Por confirmar: {props.pending}
        </button>
        <button type="button" aria-expanded={open === "gaps"} onClick={() => toggle("gaps")} className={chip}>
          Huecos libres: {props.gaps.length}
        </button>
        <button type="button" onClick={props.onShowToday} className={chip}>
          Ingreso estimado: {formatPrice(props.income)}
        </button>
      </div>

      {open === "next" && (
        <ul data-testid="today-next" className="panel-card ui-appear mt-2 flex flex-col gap-1 p-2">
          {props.upcoming.length === 0 && <li className="px-3 py-2 text-sm">No hay turnos por delante.</li>}
          {props.upcoming.map((appointment) => (
            <li key={appointment.id}>
              <button type="button" onClick={() => props.onOpenAppointment(appointment)} className="panel-menu-item w-full text-left">
                {appointment.date === props.today ? "Hoy" : formatDateShort(appointment.date)} {formatTime(appointment.time)} ·{" "}
                {appointment.customer}
              </button>
            </li>
          ))}
        </ul>
      )}

      {open === "gaps" && (
        <ul data-testid="today-gaps" className="panel-card ui-appear mt-2 flex flex-col gap-1 p-2">
          {props.gaps.length === 0 && <li className="px-3 py-2 text-sm">No quedan huecos libres hoy.</li>}
          {props.gaps.map((gap) => (
            <li key={`${gap.staffId}-${gap.from}`}>
              <Link href={props.newAppointmentHref} className="panel-menu-item">
                {gap.name}: de {gap.from} a {gap.to}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
