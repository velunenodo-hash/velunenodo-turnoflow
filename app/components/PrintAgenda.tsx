"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Appointment } from "../../data/appointments";
import { formatDateLong, formatDateShort, formatTime } from "../../lib/format";

const STATUS_NAMES: Record<Appointment["status"], string> = {
  confirmed: "Confirmado",
  pending: "Pendiente",
  cancelled: "Cancelado",
};

const noSubscribe = () => () => {};

type PrintAgendaProps = {
  businessName: string;
  date: string;
  /** Último día, para imprimir varios (la semana): se agrega la columna "Día" */
  to?: string;
  appointments: Appointment[]; // los de esos días (los cancelados no se imprimen)
  services: { id: number; name: string }[];
  staff: { id: number; name: string }[];
};

/*
  Agenda del día para imprimir: solo hora, cliente, teléfono, servicio y estado, en blanco y negro,
  una hoja por profesional. En pantalla está oculta; al imprimir (ver `.print-agenda` en globals.css)
  es lo único que sale. Va colgada directo del <body> para poder ocultar todo lo demás.
*/
export default function PrintAgenda({ businessName, date, to, appointments, services, staff }: PrintAgendaProps) {
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!isClient) return null;

  const title = to ? `Agenda del ${formatDateLong(date).toLowerCase()} al ${formatDateLong(to).toLowerCase()}` : `Agenda del ${formatDateLong(date)}`;
  const active = appointments.filter((appointment) => appointment.status !== "cancelled");
  const sheets = staff
    .map((employee) => ({
      employee,
      rows: active
        .filter((appointment) => appointment.staffId === employee.id)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    }))
    .filter((sheet) => sheet.rows.length > 0);

  return createPortal(
    <div className="print-agenda" data-testid="print-agenda" aria-hidden="true">
      {sheets.length === 0 && (
        <section>
          <h1>{businessName}</h1>
          <p>{title}: no hay turnos.</p>
        </section>
      )}

      {sheets.map(({ employee, rows }) => (
        <section key={employee.id} data-testid="print-sheet">
          <h1>{businessName}</h1>
          <h2>
            {title} · {employee.name}
          </h2>

          <table>
            <thead>
              <tr>
                {to && <th>Día</th>}
                <th>Hora</th>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Teléfono</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((appointment) => (
                <tr key={appointment.id}>
                  {to && <td>{formatDateShort(appointment.date)}</td>}
                  <td>{formatTime(appointment.time)}</td>
                  <td>{appointment.customer}</td>
                  <td>{services.find((service) => service.id === appointment.serviceId)?.name ?? ""}</td>
                  <td>{appointment.customerPhone ?? ""}</td>
                  <td>{STATUS_NAMES[appointment.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>,
    document.body,
  );
}
