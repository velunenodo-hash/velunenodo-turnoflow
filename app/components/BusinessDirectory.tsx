"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Business } from "../../data/businesses";

type BusinessDirectoryProps = {
  businesses: Business[];
};

const ALL = "Todos";

// Para que "depilacion" encuentre "Depilación"
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function BusinessDirectory({
  businesses,
}: BusinessDirectoryProps) {
  const [selectedRubro, setSelectedRubro] = useState(ALL);
  const [searchTerm, setSearchTerm] = useState("");

  const rubros = useMemo(
    () => [ALL, ...Array.from(new Set(businesses.map((item) => item.rubro)))],
    [businesses],
  );

  const visibleBusinesses = useMemo(() => {
    const search = normalize(searchTerm.trim());

    return businesses.filter((item) => {
      const matchesRubro = selectedRubro === ALL || item.rubro === selectedRubro;

      const matchesSearch =
        search.length === 0 ||
        normalize(
          [item.name, item.city, item.rubro, item.category].join(" "),
        ).includes(search);

      return matchesRubro && matchesSearch;
    });
  }, [businesses, selectedRubro, searchTerm]);

  return (
    <section id="negocios" className="mx-auto w-full max-w-6xl px-5 py-4 md:px-10">
      <input
        type="search"
        aria-label="Buscar negocios"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        placeholder="Buscar por nombre, barrio o servicio..."
        className="ui-field"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            aria-pressed={selectedRubro === rubro}
            onClick={() => setSelectedRubro(rubro)}
            className="ui-chip"
          >
            {rubro}
          </button>
        ))}
      </div>

      <p role="status" className="mt-4 text-sm text-[#5c5c5c]">
        {visibleBusinesses.length === 1
          ? "1 negocio"
          : `${visibleBusinesses.length} negocios`}
      </p>

      {visibleBusinesses.length === 0 ? (
        <div className="ui-card mt-3 p-8 text-center">
          <p className="text-lg font-semibold">No encontramos negocios</p>

          <p className="mt-2 text-sm text-[#5c5c5c]">
            Probá con otra búsqueda o con otro rubro.
          </p>

          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedRubro(ALL);
            }}
            className="ui-btn ui-btn-primary mt-5 text-sm"
          >
            Ver todos los negocios
          </button>
        </div>
      ) : (
        <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleBusinesses.map((item) => (
            <Link
              key={item.slug}
              href={`/site/${item.slug}`}
              className="ui-card ui-card-hover group flex h-full flex-col"
            >
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-t-3xl">
                <Image
                  src={item.heroImage}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />

                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold">
                  {item.rubro}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#6f6457]">
                  {item.city}
                </p>

                <h2 className="mt-1 text-2xl font-bold">{item.name}</h2>

                <p className="mt-2 text-sm leading-6 text-[#5c5c5c]">{item.category}</p>

                <p className="mt-auto pt-4 text-sm font-semibold">Ver y reservar →</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
