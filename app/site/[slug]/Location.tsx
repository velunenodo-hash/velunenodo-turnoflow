"use client";

import { useId, useState } from "react";
import type { Business } from "../../../data/businesses";
import { directionsUrl } from "../../components/DirectionsLink";

/*
  "Ver ubicación": despliega un mapa en la misma página. El mapa (Google Maps, sin claves) se pide
  recién al abrirlo. Solo se usa con negocios que cargaron su dirección.
*/
export default function Location({ business }: { business: Business }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const place = `${business.address}, ${business.zona ?? business.city}`;

  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="ui-btn ui-btn-on-accent ui-btn-sm">
        {open ? "Ocultar ubicación" : "Ver ubicación"}
      </button>

      <div id={id} data-testid="site-location" hidden={!open} className="w-full basis-full rounded-2xl bg-[var(--biz-surface)] p-3 text-[var(--biz-text)]">
        {open && (
          <>
            <p className="font-semibold break-words">{place}</p>
            <iframe
              title={`Mapa de ${business.name}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(place)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="mt-2 h-56 w-full rounded-xl border-0"
            />
            <a href={directionsUrl(business)} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary mt-3 w-full">
              Abrir en Maps
            </a>
          </>
        )}
      </div>
    </>
  );
}
