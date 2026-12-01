"use client";

import { useMemo, useState } from "react";
import type { Business } from "../../data/businesses";
import BusinessCard, { rubroIcon } from "./BusinessCard";
import BusinessCarousel from "./BusinessCarousel";
import Icon from "./Icon";

type BusinessDirectoryProps = {
  businesses: Business[];
  /** Los destacados de hoy, en el orden en que se muestran */
  featured: Business[];
};

const ALL = "Todos";

// Para que "depilacion" encuentre "Depilación"
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function BusinessDirectory({
  businesses,
  featured,
}: BusinessDirectoryProps) {
  const [selectedRubro, setSelectedRubro] = useState(ALL);
  const [searchTerm, setSearchTerm] = useState("");
  // Solo en el celular: ver todo en una lista en lugar del carrusel.
  const [showList, setShowList] = useState(false);

  const featuredSlugs = useMemo(() => new Set(featured.map((item) => item.slug)), [featured]);
  const others = useMemo(
    () => businesses.filter((item) => !featuredSlugs.has(item.slug)),
    [businesses, featuredSlugs],
  );
  // Primero los destacados, después el resto.
  const ordered = useMemo(() => [...featured, ...others], [featured, others]);
  const isFiltering = selectedRubro !== ALL || searchTerm.trim().length > 0;

  const rubros = useMemo(
    () => [ALL, ...Array.from(new Set(businesses.map((item) => item.rubro)))],
    [businesses],
  );

  const visibleBusinesses = useMemo(() => {
    const search = normalize(searchTerm.trim());

    return ordered.filter((item) => {
      const matchesRubro = selectedRubro === ALL || item.rubro === selectedRubro;

      const matchesSearch =
        search.length === 0 ||
        normalize(
          [item.name, item.city, item.rubro, item.category].join(" "),
        ).includes(search);

      return matchesRubro && matchesSearch;
    });
  }, [ordered, selectedRubro, searchTerm]);

  const list = (items: Business[], headingLevel: "h2" | "h3") => (
    <div data-testid="business-list" className="mt-3 grid gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
      {items.map((item) => (
        <BusinessCard
          key={item.slug}
          business={item}
          featured={featuredSlugs.has(item.slug)}
          variant="compact"
          headingLevel={headingLevel}
        />
      ))}
    </div>
  );

  return (
    <section id="negocios" aria-label="Negocios" className="ui-container relative pb-16">
      <div className="relative md:max-w-2xl">
        <Icon
          name="search"
          className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[var(--ui-accent)]"
        />
        <input
          type="search"
          aria-label="Buscar negocios"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Buscar negocio, barrio o servicio"
          className="ui-field min-h-14 pl-13 [box-shadow:var(--shadow-glow)]"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            aria-pressed={selectedRubro === rubro}
            onClick={() => setSelectedRubro(rubro)}
            className="ui-chip"
          >
            <Icon name={rubro === ALL ? "grid" : rubroIcon(rubro)} className="h-4 w-4" />
            {rubro}
          </button>
        ))}
      </div>

      <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-[var(--ui-muted)]">
          {visibleBusinesses.length === 1
            ? "1 negocio"
            : `${visibleBusinesses.length} negocios`}
        </p>

        {!isFiltering && featured.length > 0 && (
          <button
            type="button"
            onClick={() => setShowList((value) => !value)}
            className="ui-btn ui-btn-outline ui-btn-sm md:hidden"
          >
            {showList ? "Ver destacados" : "Ver todos como lista"}
          </button>
        )}
      </div>

      {visibleBusinesses.length === 0 ? (
        <div className="ui-card mt-3 p-8 text-center">
          <p className="text-lg font-semibold">No encontramos negocios</p>

          <p className="mt-2 text-sm text-[var(--ui-muted)]">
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
      ) : isFiltering || showList ? (
        list(visibleBusinesses, "h2")
      ) : (
        <>
          {featured.length > 0 && (
            <div className="mt-2">
              <BusinessCarousel businesses={featured} />
            </div>
          )}

          {others.length > 0 && (
            <section aria-labelledby="todos-los-negocios" className="mt-10">
              <h2 id="todos-los-negocios" className="text-2xl font-bold">
                Todos los negocios
              </h2>
              {list(others, "h3")}
            </section>
          )}
        </>
      )}
    </section>
  );
}
