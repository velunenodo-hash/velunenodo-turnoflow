"use client";

import { useState } from "react";
import { toLocalISODate } from "../../lib/dates";
import { formatDateShort, formatTime } from "../../lib/format";
import type { Appointment } from "../../data/appointments";
import { StaffDot } from "./StaffColors";

const STATUS = {
  confirmed: { label: "Confirmado", box: "border-emerald-300/40 bg-emerald-400/10" },
  pending: { label: "Pendiente", box: "border-dashed border-yellow-300/60 bg-yellow-400/10" },
  cancelled: { label: "Cancelado", box: "border-red-300/30 bg-red-400/10 line-through" },
} as const;

// Los 7 días (lunes a domingo) de la semana que está `offset` semanas después de la de hoy.
function weekDays(offset: number) {
  const today = new Date();
  const monday = today.getDate() - ((today.getDay() + 6) % 7) + offset * 7;
  return Array.from({ length: 7 }, (_, index) => toLocalISODate(new Date(today.getFullYear(), today.getMonth(), monday + index)));
}

// Grilla de la semana: una columna por día y una fila por cada hora con turnos.
export default function WeekGrid({
  appointments,
  staff,
  services,
  onSelectDate,
}: {
  appointments: Appointment[];
  staff: { id: number; name: string }[];
  services: { id: number; name: string }[];
  onSelectDate: (date: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const days = weekDays(offset);
  const today = toLocalISODate();
  const inWeek = appointments.filter((item) => days.includes(item.date));
  const hours = [...new Set(inWeek.map((item) => formatTime(item.time).slice(0, 2)))].sort();

  return (
    <section data-testid="week-grid" className="panel-card mt-6 min-w-0 p-4 sm:mt-8 sm:p-6">
      <h2 className="panel-title">Grilla semanal</h2>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="ui-btn ui-btn-outline ui-btn-sm" onClick={() => setOffset(offset - 1)}>
          ‹ Anterior
        </button>
        <p role="status" data-testid="week-range" className="text-sm font-semibold">
          {formatDateShort(days[0])} al {formatDateShort(days[6])}
        </p>
        <button type="button" className="ui-btn ui-btn-outline ui-btn-sm" onClick={() => setOffset(offset + 1)}>
          Siguiente ›
        </button>
        {offset !== 0 && (
          <button type="button" className="ui-btn ui-btn-outline ui-btn-sm" onClick={() => setOffset(0)}>
            Semana actual
          </button>
        )}
      </div>

      {hours.length === 0 ? (
        <div className="panel-empty mt-4">
          <p className="font-semibold text-[var(--ui-text)]">Sin turnos esta semana</p>
          <p className="mt-1 text-sm">Probá con la semana anterior o la siguiente.</p>
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-[var(--ui-muted)] lg:hidden">Deslizá hacia el costado para ver todos los días.</p>
          {/* En el celular la tabla se desliza dentro de su caja; el resto de la pantalla no se mueve. */}
          <div data-testid="week-grid-scroll" tabIndex={0} role="region" aria-label="Turnos de la semana por hora" className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[52rem] table-fixed border-separate border-spacing-1 text-left">
              <thead>
                <tr>
                  <th scope="col" className="w-14 text-sm text-[var(--ui-muted)]">Hora</th>
                  {days.map((date) => (
                    <th key={date} scope="col">
                      <button
                        type="button"
                        onClick={() => onSelectDate(date)}
                        aria-current={date === today ? "date" : undefined}
                        className={`min-h-11 w-full rounded-xl text-sm font-semibold hover:bg-white/10 ${date === today ? "text-[var(--ui-accent)]" : ""}`}
                      >
                        {formatDateShort(date)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hours.map((hour) => (
                  <tr key={hour}>
                    <th scope="row" className="align-top text-sm text-[var(--ui-muted)]">{hour}:00</th>
                    {days.map((date) => (
                      <td key={date} data-slot={`${date} ${hour}`} className="space-y-1 rounded-xl bg-white/5 p-1 align-top">
                        {inWeek
                          .filter((item) => item.date === date && formatTime(item.time).startsWith(hour))
                          .sort((a, b) => a.time.localeCompare(b.time))
                          .map((item) => (
                            <div key={item.id} data-testid="week-grid-item" className={`rounded-lg border p-1.5 text-sm ${STATUS[item.status].box}`}>
                              <p className="flex items-center gap-1 font-semibold">
                                <StaffDot staffId={item.staffId} />
                                {formatTime(item.time)}
                              </p>
                              <p className="break-words">{item.customer}</p>
                              <p className="break-words text-[var(--ui-muted)]">
                                {services.find((service) => service.id === item.serviceId)?.name ?? "Servicio"} · {staff.find((member) => member.id === item.staffId)?.name ?? "Sin asignar"}
                              </p>
                              <p className="text-[var(--ui-muted)]">{STATUS[item.status].label}</p>
                            </div>
                          ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
