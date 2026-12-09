"use client";

import Link from "next/link";
import { useState } from "react";
import type { ServiceCategory, StaffMember } from "../../../data/businesses";
import { formatPrice } from "../../../lib/format";

/*
  Servicios del sitio del negocio en filas finas: nombre, duración, precio y "Reservar". El "+" muestra el detalle
  (quién lo hace y la seña). Con varias categorías van en desplegables: la primera abierta, las demás cerradas.
  Con una sola categoría (o un solo servicio) se ven directo, sin desplegables.
*/
export default function ServiceList({ slug, categories, staff }: { slug: string; categories: ServiceCategory[]; staff: StaffMember[] }) {
  const [detailIds, setDetailIds] = useState<number[]>([]);
  const toggleDetail = (id: number) => setDetailIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  const total = categories.reduce((sum, category) => sum + category.services.length, 0);
  const grouped = categories.length > 1 && total > 1;

  const rows = (category: ServiceCategory) => (
    <ul className="divide-y divide-[var(--ui-border)]">
      {category.services.map((service) => {
        const open = detailIds.includes(service.id);
        const who = staff.filter((member) => service.staffIds.includes(member.id)).map((member) => member.name);

        return (
          <li key={service.id} data-testid="service-row" className="py-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => toggleDetail(service.id)}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--biz-accent-soft)] text-base leading-none text-[var(--ui-accent)]">
                  {open ? "−" : "+"}
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-tight [overflow-wrap:anywhere]">{service.name}</span>
                  <span className="block text-sm text-[var(--ui-muted)]">
                    {service.duration} · <span data-testid="service-price" className="font-semibold text-[var(--ui-text)]">{formatPrice(service.price)}</span>
                  </span>
                </span>
              </button>
              <Link href={`/site/${slug}/booking?serviceId=${service.id}`} aria-label={`Reservar ${service.name}`} className="ui-btn ui-btn-primary ui-btn-sm shrink-0">
                Reservar
              </Link>
            </div>
            {open && (
              <p data-testid="service-detail" className="pb-2 pl-8 text-sm text-[var(--ui-muted)]">
                Presencial{service.deposit > 0 && ` · Seña: ${formatPrice(service.deposit)}`}
                {who.length > 0 && ` · Con ${who.join(", ")}`}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );

  if (!grouped) return <div className="ui-card px-3 py-1">{categories.map((category) => <div key={category.id}>{rows(category)}</div>)}</div>;

  return (
    <div className="space-y-2">
      {categories.map((category, index) => (
        <details key={category.id} open={index === 0} data-testid="service-category" className="ui-card group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-[var(--radius-card)] px-4 py-2 [&::-webkit-details-marker]:hidden">
            <h3 className="ui-serif-title text-lg">{category.name}</h3>
            <span className="ml-auto shrink-0 text-sm text-[var(--ui-muted)]">
              {category.services.length} {category.services.length === 1 ? "servicio" : "servicios"}
            </span>
            <span aria-hidden="true" className="text-xl leading-none text-[var(--ui-accent)] transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="px-3 pb-1">{rows(category)}</div>
        </details>
      ))}
    </div>
  );
}
