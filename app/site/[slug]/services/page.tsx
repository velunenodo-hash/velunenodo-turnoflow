"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Service = {
  id: number;
  name: string;
  price: number;
  duration: string;
  deposit: number;
};

type ServiceCategory = {
  id: number;
  name: string;
  services: Service[];
};

const categories: ServiceCategory[] = [
  {
    id: 1,
    name: "Uñas",
    services: [
      {
        id: 101,
        name: "Semipermanente",
        price: 14000,
        duration: "1 h",
        deposit: 3000,
      },
      {
        id: 102,
        name: "Kapping de uñas",
        price: 21000,
        duration: "1 h",
        deposit: 3000,
      },
      {
        id: 103,
        name: "Esculpidas N° 1",
        price: 24000,
        duration: "2 h",
        deposit: 3000,
      },
      {
        id: 104,
        name: "Esculpidas N° 2",
        price: 23000,
        duration: "2 h",
        deposit: 3000,
      },
      {
        id: 105,
        name: "Esculpidas N° 3",
        price: 26000,
        duration: "2 h",
        deposit: 3000,
      },
    ],
  },
  {
    id: 2,
    name: "Pestañas",
    services: [
      {
        id: 201,
        name: "Tecnológica 6D",
        price: 27000,
        duration: "1 h 30 min",
        deposit: 3000,
      },
      {
        id: 202,
        name: "Pestañas FOXY",
        price: 28000,
        duration: "1 h 30 min",
        deposit: 3000,
      },
      {
        id: 203,
        name: "Tecnológica 4D",
        price: 25000,
        duration: "1 h 30 min",
        deposit: 3000,
      },
      {
        id: 204,
        name: "Pestañas clásicas",
        price: 22000,
        duration: "2 h",
        deposit: 3000,
      },
      {
        id: 205,
        name: "Pestañas híbridas",
        price: 23000,
        duration: "2 h",
        deposit: 3000,
      },
    ],
  },
  {
    id: 3,
    name: "Cejas y lifting de pestañas",
    services: [
      {
        id: 301,
        name: "Lifting de pestañas + perfilado + laminado",
        price: 33000,
        duration: "1 h 50 min",
        deposit: 3000,
      },
      {
        id: 302,
        name: "Perfilado + laminado + henna",
        price: 22000,
        duration: "1 h",
        deposit: 3000,
      },
      {
        id: 303,
        name: "Lifting de pestañas",
        price: 20000,
        duration: "1 h 5 min",
        deposit: 3000,
      },
      {
        id: 304,
        name: "Perfilado + henna",
        price: 14000,
        duration: "50 min",
        deposit: 3000,
      },
    ],
  },
  {
    id: 4,
    name: "Cosmetología",
    services: [
      {
        id: 401,
        name: "Limpieza profunda con dermaplaning",
        price: 25000,
        duration: "50 min",
        deposit: 3000,
      },
      {
        id: 402,
        name: "Limpieza facial premium",
        price: 28000,
        duration: "1 h",
        deposit: 3000,
      },
      {
        id: 403,
        name: "Hidratación facial",
        price: 22000,
        duration: "45 min",
        deposit: 3000,
      },
    ],
  },
  {
    id: 5,
    name: "Belleza de pies",
    services: [
      {
        id: 501,
        name: "Belleza de pies completa",
        price: 18000,
        duration: "1 h",
        deposit: 3000,
      },
      {
        id: 502,
        name: "Pedicuría + esmaltado",
        price: 21000,
        duration: "1 h 15 min",
        deposit: 3000,
      },
    ],
  },
];

export default function ServicesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [openCategoryId, setOpenCategoryId] = useState<number | null>(1);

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
  }, [searchTerm]);

  function toggleCategory(categoryId: number) {
    setOpenCategoryId((currentCategoryId) =>
      currentCategoryId === categoryId ? null : categoryId
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#1f1f1f]">
      <section className="mx-auto max-w-4xl px-4 py-5 md:px-8 md:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/site/glowesthetic"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm"
            >
            ← Volver
            </Link>

          <div className="text-right">
            <p className="text-sm font-bold">Glow Esthetic</p>
            <p className="text-xs text-[#6d6d6d]">Servicios y reservas</p>
          </div>
        </header>

        <div className="mt-8">
          <p className="text-xs uppercase tracking-[0.25em] text-[#867b6d]">
            Catálogo
          </p>

          <h1 className="mt-2 text-4xl font-bold md:text-6xl">
            Elegí un servicio
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6d6d6d] md:text-base">
            Buscá por nombre o explorá las categorías disponibles.
          </p>
        </div>

        <div className="mt-6">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar servicio..."
            className="w-full rounded-2xl border border-black/5 bg-white px-4 py-4 text-base outline-none shadow-sm placeholder:text-[#9b9b9b]"
          />
        </div>

        <div className="mt-6 space-y-3">
          {filteredCategories.length === 0 ? (
            <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
              <p className="font-semibold">No encontramos servicios</p>

              <p className="mt-2 text-sm text-[#6d6d6d]">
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
                  className="overflow-hidden rounded-3xl bg-[#efe5d5]"
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left"
                  >
                    <span className="text-xl font-bold">{category.name}</span>

                    <span className="text-2xl">{isOpen ? "−" : "+"}</span>
                  </button>

                  {isOpen && (
                    <div className="space-y-3 px-3 pb-3">
                      {category.services.map((service) => (
                        <article
                          key={service.id}
                          className="rounded-2xl bg-white p-4 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <h2 className="text-lg font-bold">
                                {service.name}
                              </h2>

                              <p className="mt-2 text-sm text-[#7a7a7a]">
                                Presencial · {service.duration}
                              </p>

                              <p className="mt-1 text-xs text-[#9a9a9a]">
                                Seña: $
                                {service.deposit.toLocaleString("es-AR")}
                              </p>
                            </div>

                            <p className="shrink-0 text-lg font-bold">
                              ${service.price.toLocaleString("es-AR")}
                            </p>
                          </div>

                          <a
                            href="#"
                            className="mt-4 block rounded-xl bg-[#1f1f1f] px-4 py-3 text-center text-sm font-semibold text-white"
                          >
                            Elegir servicio
                          </a>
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