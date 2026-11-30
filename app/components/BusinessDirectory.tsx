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
        className="w-full rounded-xl border border-[#d8ccba] bg-white px-4 py-3 text-base shadow-sm placeholder:text-[#6d6d6d]"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            aria-pressed={selectedRubro === rubro}
            onClick={() => setSelectedRubro(rubro)}
            className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              selectedRubro === rubro
                ? "border-[#1f1f1f] bg-[#1f1f1f] text-white"
                : "border-[#d8ccba] bg-white text-[#1f1f1f] hover:bg-[#f0e7da]"
            }`}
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
        <div className="mt-3 rounded-3xl bg-white p-8 text-center shadow-sm">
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
            className="mt-5 rounded-2xl bg-[#1f1f1f] px-6 py-3 text-sm font-semibold text-white"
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
              className="group flex h-full flex-col rounded-3xl bg-white shadow-sm transition hover:shadow-md"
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
