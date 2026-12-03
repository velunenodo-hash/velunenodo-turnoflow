"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { getAllServices, getBusinessBySlug } from "../../data/businesses";
import { qrPath } from "../../lib/qr";

const noSubscribe = () => () => {};

function QrCode({ link, label }: { link: string; label: string }) {
  const { size, path } = qrPath(link);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} data-link={link} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

// El código QR del link del negocio (o de un servicio o persona puntual) y su cartel A5 para imprimir.
export default function QrPoster({ slug, businessName, link }: { slug: string; businessName: string; link: string }) {
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [serviceId, setServiceId] = useState("");
  const [staffId, setStaffId] = useState("");
  const business = getBusinessBySlug(slug);
  if (!business || !isClient) return null;

  const services = getAllServices(business);
  const service = services.find((item) => String(item.id) === serviceId);
  const staff = business.staff.filter((item) => !service || service.staffIds?.includes(item.id));
  const person = staff.find((item) => String(item.id) === staffId);

  const params = new URLSearchParams();
  if (service) params.set("servicio", String(service.id));
  if (person) params.set("profesional", String(person.id));
  const target = params.size > 0 ? `${link}/booking?${params}` : link;
  const detail = [service?.name, person && `con ${person.name}`].filter(Boolean).join(" ");
  const label = `Código QR para reservar en ${businessName}`;

  return (
    <div data-testid="qr-poster" className="panel-item mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
      <div className="mx-auto w-48 shrink-0 overflow-hidden rounded-xl sm:mx-0">
        <QrCode link={target} label={label} />
      </div>

      <div className="theme-panel flex min-w-0 flex-1 flex-col gap-3">
        <h3 className="font-semibold">Mi código QR</h3>

        <label className="text-sm font-semibold">
          Servicio
          <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} className="ui-field mt-1 w-full">
            <option value="">Todos (mi página)</option>
            {services.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-semibold">
          Profesional
          <select value={person ? staffId : ""} onChange={(event) => setStaffId(event.target.value)} className="ui-field mt-1 w-full">
            <option value="">Cualquiera</option>
            {staff.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <p data-testid="qr-link" className="select-all break-all text-sm text-[var(--ui-muted)]">{target}</p>

        <button type="button" onClick={() => printPoster()} className="ui-btn ui-btn-sm ui-btn-outline">
          Imprimir cartel
        </button>
      </div>

      {createPortal(
        <div className="print-poster" data-testid="print-poster" aria-hidden="true">
          <h1>{businessName}</h1>
          <p>Reservá tu turno escaneando</p>
          {detail && <p>{detail}</p>}
          <QrCode link={target} label={label} />
          <small>{target}</small>
        </div>,
        document.body,
      )}
    </div>
  );
}

// Marca el <body> mientras se imprime, para que salga el cartel y no la agenda del día.
function printPoster() {
  document.body.dataset.print = "poster";
  window.addEventListener("afterprint", () => delete document.body.dataset.print, { once: true });
  window.print();
}
