"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { getBusinessBySlug } from "../../../../data/businesses";
import BookingSteps from "../booking/BookingSteps";


export default function ServicesPage() {
    const params = useParams<{ slug: string }>();
    const slug = params.slug;
    const business = getBusinessBySlug(slug);
    const categories = useMemo(() => business?.categories ?? [], [business]);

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
      <main className="min-h-screen bg-[#faf8f4] px-5 py-16 text-center text-[#1f1f1f]">
        <h1 className="text-3xl font-bold">Negocio no encontrado</h1>
        <p className="mt-3 text-[#5c5c5c]">
          No encontramos un negocio con esa dirección.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-[#1f1f1f] px-6 py-3 font-semibold text-white"
        >
          Volver al inicio
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#1f1f1f]">
      <section className="mx-auto max-w-4xl px-4 py-5 md:px-8 md:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link
            href={`/site/${slug}`}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm"
            >
            ← Volver
            </Link>

          <div className="min-w-0 text-right">
            <p className="text-sm font-bold">{business.name}</p>
            <p className="text-xs text-[#5c5c5c]">
              {business.rubro} · {business.city}
            </p>
          </div>
        </header>

        <div className="mt-6">
          <BookingSteps current={1} />
        </div>

        <div className="mt-8">
          <p className="text-xs uppercase tracking-[0.25em] text-[#6f6457]">
            Catálogo
          </p>

          <h1 className="mt-2 text-3xl font-bold sm:text-4xl md:text-6xl">
            Elegí un servicio
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6d6d6d] md:text-base">
            Buscá por nombre o explorá las categorías disponibles.
          </p>
        </div>

        <div className="mt-6">
          <input
            type="search"
            aria-label="Buscar servicio"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar servicio..."
            className="w-full rounded-xl border border-[#d8ccba] bg-white px-4 py-3 text-base shadow-sm placeholder:text-[#6d6d6d]"
          />
        </div>

        <div className="mt-4 space-y-2">
          {filteredCategories.length === 0 ? (
            <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
              <p className="font-semibold">No encontramos servicios</p>

              <p className="mt-2 text-sm text-[#5c5c5c]">
                Probá buscando con otro nombre.
              </p>
            </div>
          ) : (
            filteredCategories.map((category) => {
              const isOpen =
                openCategoryId === category.id || searchTerm.trim().length > 0;

              return (
                <section
                  key={category.id}
                  className="overflow-hidden rounded-2xl bg-[#efe5d5]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleCategory(category.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <h2 className="text-base font-bold">{category.name}</h2>

                    <span className="text-xl">{isOpen ? "−" : "+"}</span>
                  </button>

                  {isOpen && (
                    <div className="space-y-2 px-2 pb-2">
                      {category.services.map((service) => (
                        <article
                          key={service.id}
                          className="rounded-xl bg-white shadow-sm transition hover:shadow-md active:scale-[0.99]"
                        >
                          <Link
                            href={`/site/${slug}/booking?serviceId=${service.id}`}
                            className="flex items-center justify-between gap-3 rounded-xl p-4"
                          >
                            <div className="min-w-0 flex-1">
                              <h3 className="text-base font-bold leading-snug">
                                {service.name}
                              </h3>

                              <p className="mt-1 text-sm font-semibold text-[#3d3d3d]">
                                Duración: {service.duration}
                              </p>

                              <p className="text-sm text-[#5c5c5c]">
                                Presencial • Seña ${service.deposit.toLocaleString("es-AR")}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <p className="text-lg font-bold">
                                ${service.price.toLocaleString("es-AR")}
                              </p>

                              <span aria-hidden="true" className="text-xl text-[#5c5c5c]">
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
