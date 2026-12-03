"use client";

import { useMemo, useState } from "react";
import { buildCustomers, normalizeName, type CustomerAppointment } from "../../lib/customers";
import { formatDateShort, formatTime } from "../../lib/format";
import { buildWhatsAppLink } from "../../lib/whatsapp";
import Icon from "./Icon";

type CustomersPanelProps = {
  appointments: CustomerAppointment[];
  services: { id: number; name: string }[];
  businessName: string;
};

const STATUS_LABEL = { confirmed: "Confirmado", pending: "Pendiente", cancelled: "Cancelado" } as const;

/*
  Pestaña "Clientes": quiénes reservaron, cuántas veces, cuándo fue la última y qué piden más.
  Sale de los turnos que ya están cargados; no se guarda nada aparte.
*/
export default function CustomersPanel({ appointments, services, businessName }: CustomersPanelProps) {
  const [search, setSearch] = useState("");
  const customers = useMemo(() => buildCustomers(appointments), [appointments]);

  const term = normalizeName(search);
  const digits = search.replace(/\D/g, "");
  const visible = customers.filter(
    (customer) =>
      !term ||
      normalizeName(customer.name).includes(term) ||
      (digits.length >= 3 && (customer.phone ?? "").replace(/\D/g, "").includes(digits)),
  );

  const serviceName = (id: number | null) => services.find((service) => service.id === id)?.name ?? "Servicio";

  return (
    <div data-testid="customers-panel">
      <div className="panel-card p-4 sm:p-6">
        <h2 className="panel-title">Clientes</h2>

        <p role="status" className="mt-1 text-sm text-[var(--ui-muted)]">
          {customers.length === 1 ? "1 cliente" : `${customers.length} clientes`} con turnos cargados.
        </p>

        <div className="relative mt-4 md:max-w-md">
          <Icon
            name="search"
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--ui-accent)]"
          />
          <input
            type="search"
            aria-label="Buscar clientes"
            maxLength={80}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre o teléfono"
            className="ui-field min-h-12 pl-12"
          />
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="panel-empty mt-4">
          <p className="font-semibold text-[var(--ui-text)]">Todavía no hay clientes</p>
          <p className="mt-1 text-sm">Cuando alguien reserve o cargues un turno, va a aparecer acá.</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="panel-empty mt-4">
          <p className="font-semibold text-[var(--ui-text)]">No encontramos a nadie con ese nombre</p>
          <p className="mt-1 text-sm">Probá con otra parte del nombre o con el teléfono.</p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 lg:grid-cols-2">
          {visible.map((customer) => {
            const whatsapp = customer.phone
              ? buildWhatsAppLink(customer.phone, `Hola ${customer.name}, te escribimos de ${businessName}.`)
              : null;

            return (
              <li key={customer.key} data-testid="customer-row" className="panel-card min-w-0 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-lg font-bold">{customer.name}</h3>
                    <p className="mt-0.5 text-sm text-[var(--ui-muted)]">{customer.phone || "Sin teléfono"}</p>
                  </div>

                  {whatsapp && (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp a ${customer.name}`}
                      className="ui-btn ui-btn-outline ui-btn-sm shrink-0"
                    >
                      <Icon name="chat" className="h-4 w-4" />
                      WhatsApp
                    </a>
                  )}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div>
                    <dt className="text-[var(--ui-muted)]">Visitas</dt>
                    <dd data-testid="customer-visits" className="font-semibold">
                      {customer.visits}
                      {customer.uncounted > 0 && (
                        <span className="font-normal text-[var(--ui-muted)]"> (+{customer.uncounted} sin realizar)</span>
                      )}
                      {customer.cancelled > 0 && (
                        <span className="font-normal text-[var(--ui-muted)]"> ({customer.cancelled} cancelado{customer.cancelled === 1 ? "" : "s"})</span>
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[var(--ui-muted)]">Último turno</dt>
                    <dd className="font-semibold">{formatDateShort(customer.lastDate)}</dd>
                  </div>

                  <div className="col-span-2">
                    <dt className="text-[var(--ui-muted)]">Lo que más pide</dt>
                    <dd className="font-semibold">{customer.topServiceId === null ? "Sin turnos activos" : serviceName(customer.topServiceId)}</dd>
                  </div>
                </dl>

                <details data-testid="customer-history" className="mt-2">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[var(--ui-accent)]">
                    Ver historial ({customer.history.length} {customer.history.length === 1 ? "turno" : "turnos"})
                  </summary>
                  <ul className="space-y-2 text-sm">
                    {customer.history.map((item, index) => (
                      <li key={index} className="flex flex-wrap justify-between gap-x-3 border-t border-white/10 pt-2">
                        <span className="font-semibold">{formatDateShort(item.date)} · {formatTime(item.time)}</span>
                        <span className="text-[var(--ui-muted)]">{serviceName(item.serviceId)} · {STATUS_LABEL[item.status]}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
