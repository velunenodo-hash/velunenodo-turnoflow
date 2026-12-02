"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Appointment } from "../../data/appointments";
import { formatDateLong, formatTime } from "../../lib/format";

const STATUS_NAMES: Record<Appointment["status"], string> = {
  confirmed: "Confirmado",
  pending: "Pendiente",
  cancelled: "Cancelado",
};

const noSubscribe = () => () => {};

type PrintAgendaProps = {
  businessName: string;
  date: string;
  appointments: Appointment[]; // los del día (los cancelados no se imprimen)
  services: { id: number; name: string }[];
  staff: { id: number; name: string }[];
};

/*
  Agenda del día para imprimir: solo hora, cliente, teléfono, servicio y estado, en blanco y negro,
  una hoja por profesional. En pantalla está oculta; al imprimir (ver `.print-agenda` en globals.css)
  es lo único que sale. Va colgada directo del <body> para poder ocultar todo lo demás.
*/
export default function PrintAgenda({ businessName, date, appointments, services, staff }: PrintAgendaProps) {
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!isClient) return null;

  const active = appointments.filter((appointment) => appointment.status !== "cancelled");
  const sheets = staff
    .map((employee) => ({
      employee,
      rows: active
        .filter((appointment) => appointment.staffId === employee.id)
        .sort((a, b) => a.time.localeCompare(b.time)),
    }))
    .filter((sheet) => sheet.rows.length > 0);

  return createPortal(
    <div className="print-agenda" data-testid="print-agenda" aria-hidden="true">
      {sheets.length === 0 && (
        <section>
          <h1>{businessName}</h1>
          <p>Agenda del {formatDateLong(date)}: no hay turnos.</p>
        </section>
      )}

      {sheets.map(({ employee, rows }) => (
        <section key={employee.id} data-testid="print-sheet">
          <h1>{businessName}</h1>
          <h2>
            Agenda del {formatDateLong(date)} · {employee.name}
          </h2>

          <table>
            <thead>
              <tr>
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
