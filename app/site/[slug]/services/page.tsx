"use client";

import Link from "next/link";
import Breadcrumbs from "../../../components/Breadcrumbs";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { getBusinessBySlug } from "../../../../data/businesses";
import { formatPrice } from "../../../../lib/format";
import BookingSteps from "../booking/BookingSteps";


export default function ServicesPage() {
    const params = useParams<{ slug: string }>();
    const slug = params.slug;
    const business = getBusinessBySlug(slug);
    const categories = useMemo(() => business?.categories ?? [], [business]);
    // El buscador solo hace falta cuando la lista es larga.
    const totalServices = categories.reduce((sum, category) => sum + category.services.length, 0);
    const showSearch = totalServices > 8;

    const [searchTerm, setSearchTerm] = useState("");
    const [openCategoryId, setOpenCategoryId] = useState<number | null>(
      business?.categories[0]?.id ?? null
    );

    const filteredCategories = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    if (!normalizedSearch) {
      return categories;
    }

    return categories
      .map((category) => {
        const matchingServices = category.services.filter((service) =>
          service.name.toLowerCase().includes(normalizedSearch)
        );

        const categoryMatches = category.name
          .toLowerCase()
          .includes(normalizedSearch);

        if (categoryMatches) {
          return category;
        }

        return {
          ...category,
          services: matchingServices,
        };
      })
      .filter((category) => category.services.length > 0);
  }, [searchTerm, categories]);

  function toggleCategory(categoryId: number) {
    setOpenCategoryId((currentCategoryId) =>
      currentCategoryId === categoryId ? null : categoryId
    );
  }

  if (!business) {
    return (
      <main className="min-h-screen px-5 py-16 text-center">
        <h1 className="ui-serif-title text-3xl">Negocio no encontrado</h1>
        <p className="mt-3 text-[var(--ui-muted)]">
          No encontramos un negocio con esa dirección.
        </p>
        <Link
          href="/"
          className="ui-btn ui-btn-primary mt-6"
        >
          Volver al inicio
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <section className="mx-auto max-w-4xl px-4 py-5 md:px-8 md:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link
            href={`/site/${slug}`}
            className="ui-btn ui-btn-outline ui-btn-sm bg-white"
            >
            ← Volver
            </Link>

          <div className="min-w-0 text-right">
            <p className="ui-serif-title text-lg">{business.name}</p>
            <p className="text-xs text-[var(--ui-muted)]">
              {business.rubro} · {business.city}
            </p>
          </div>
        </header>

        <div className="mt-4">
          <Breadcrumbs items={[{ label: business.name, href: `/site/${slug}` }, { label: "Servicios" }]} />
        </div>

        <div className="mt-6">
          <BookingSteps current={1} />
        </div>

        <div className="mt-8">
          <p className="ui-accent-eyebrow">
            Catálogo
          </p>

          <h1 className="ui-serif-title mt-2 text-4xl md:text-6xl">
            Elegí un servicio
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--ui-muted)] md:text-base">
            {showSearch ? "Buscá por nombre o explorá las categorías disponibles." : "Explorá las categorías y tocá el servicio que quieras reservar."}
          </p>
        </div>

        {showSearch && (
        <div className="mt-6">
          <input
            type="search"
            aria-label="Buscar servicio"
            maxLength={80}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar servicio..."
            className="ui-field"
          />
        </div>
        )}

        <div className="mt-4 space-y-2">
          {filteredCategories.length === 0 ? (
            <div className="ui-card p-6 text-center">
              <p className="font-semibold">No encontramos servicios</p>

              <p className="mt-2 text-sm text-[var(--ui-muted)]">
                Probá buscando con otro nombre.
              </p>

              <button type="button" onClick={() => setSearchTerm("")} className="ui-btn ui-btn-outline ui-btn-sm mt-4">
                Ver todos los servicios
              </button>
            </div>
          ) : (
            filteredCategories.map((category) => {
              const isOpen =
                openCategoryId === category.id || searchTerm.trim().length > 0;

              return (
                <section
                  key={category.id}
                  className="overflow-hidden rounded-3xl bg-[var(--biz-accent-soft)]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleCategory(category.id)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-3xl px-5 py-3.5 text-left"
                  >
                    <h2 className="ui-serif-title text-xl">{category.name}</h2>

                    <span aria-hidden="true" className="text-2xl text-[var(--ui-accent)]">{isOpen ? "−" : "+"}</span>
                  </button>

                  {isOpen && (
                    <div className="space-y-2 px-2 pb-2">
                      {category.services.map((service) => (
                        <article
                          key={service.id}
                          className="rounded-2xl bg-white shadow-sm transition hover:shadow-md active:scale-[0.99]"
                        >
                          <Link
                            href={`/site/${slug}/booking?serviceId=${service.id}`}
                            className="flex items-center justify-between gap-3 rounded-2xl p-4"
                          >
                            <div className="min-w-0 flex-1">
                              <h3 className="text-base font-bold leading-snug">
                                {service.name}
                              </h3>

                              <p className="ui-accent-chip mt-2">
                                Duración: {service.duration}
                              </p>

                              <p className="mt-2 text-sm text-[var(--ui-muted)]">
                                Presencial • Seña {formatPrice(service.deposit)}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <p data-testid="service-price" className="min-w-20 text-right text-lg font-bold tabular-nums text-[var(--ui-accent)]">
                                {formatPrice(service.price)}
                              </p>

                              <span aria-hidden="true" className="text-xl text-[var(--ui-accent)]">
                                ›
                              </span>
                            </div>
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
