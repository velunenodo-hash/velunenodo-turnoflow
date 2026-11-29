"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Business } from "../../data/businesses";

type BusinessDirectoryProps = {
  businesses: Business[];
};

const ALL = "Todos";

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
    const search = searchTerm.trim().toLowerCase();

    return businesses.filter((item) => {
      const matchesRubro = selectedRubro === ALL || item.rubro === selectedRubro;

      const matchesSearch =
        search.length === 0 ||
        [item.name, item.city, item.rubro, item.category]
          .join(" ")
          .toLowerCase()
          .includes(search);

      return matchesRubro && matchesSearch;
    });
  }, [businesses, selectedRubro, searchTerm]);

  return (
    <section id="negocios" className="mx-auto max-w-6xl px-5 py-6 md:px-10">
      <input
        type="text"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        placeholder="Buscar por nombre, barrio o servicio..."
        className="w-full rounded-xl border border-black/5 bg-white px-4 py-3 text-sm shadow-sm outline-none placeholder:text-[#9b9b9b]"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            onClick={() => setSelectedRubro(rubro)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              selectedRubro === rubro
                ? "bg-[#1f1f1f] text-white"
                : "bg-white text-[#1f1f1f] shadow-sm hover:bg-[#f0e7da]"
            }`}
          >
            {rubro}
          </button>
        ))}
      </div>

      {visibleBusinesses.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-8 text-center shadow-sm">
          <p className="font-semibold">No encontramos negocios</p>

          <p className="mt-2 text-sm text-[#6d6d6d]">
            Probá con otra búsqueda o con otro rubro.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleBusinesses.map((item) => (
            <Link
              key={item.slug}
              href={`/site/${item.slug}`}
              className="group overflow-hidden rounded-[1.75rem] bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <Image
                  src={item.heroImage}
                  alt={item.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />

                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold backdrop-blur">
                  {item.rubro}
                </span>
              </div>

              <div className="p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[#867b6d]">
                  {item.city}
                </p>

                <h3 className="mt-1 text-2xl font-bold">{item.name}</h3>

                <p className="mt-2 text-sm text-[#6d6d6d]">{item.category}</p>

                <p className="mt-4 text-sm font-semibold">Ver y reservar →</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
