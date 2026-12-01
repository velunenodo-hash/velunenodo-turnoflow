"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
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

const ALL_ZONES = "Todas las zonas";

// En el celular cada grupo de filtros es una sola fila que se desliza; en compu, se acomodan.
const CHIP_ROW =
  "-mx-[var(--space-gutter)] flex gap-2 overflow-x-auto overscroll-x-contain scroll-px-[var(--space-gutter)] px-[var(--space-gutter)] py-1.5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0";
const CHIP = "ui-chip shrink-0 whitespace-nowrap";

// Para que "depilacion" encuentre "Depilación"
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Los filtros se guardan en la dirección (?zona=...): se pueden compartir y sobreviven al recargar.
function setFilters(changes: Record<string, string | null>) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

// La portada se arma de antemano, sin saber qué filtros trae la dirección: hasta que el
// navegador los lee, se muestra todo.
export default function BusinessDirectory(props: BusinessDirectoryProps) {
  return (
    <Suspense fallback={<Directory {...props} query="" />}>
      <DirectoryFromUrl {...props} />
    </Suspense>
  );
}

function DirectoryFromUrl(props: BusinessDirectoryProps) {
  return <Directory {...props} query={useSearchParams().toString()} />;
}

function Directory({
  businesses,
  featured,
  query,
}: BusinessDirectoryProps & { query: string }) {
  const params = new URLSearchParams(query);
  const selectedZone = params.get("zona") ?? "";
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
  const isFiltering =
    selectedRubro !== ALL || selectedZone !== "" || searchTerm.trim().length > 0;

  const rubros = useMemo(
    () => [ALL, ...Array.from(new Set(businesses.map((item) => item.rubro)))],
    [businesses],
  );

  const zones = useMemo(
    () => Array.from(new Set(businesses.flatMap((item) => item.zona ?? []))),
    [businesses],
  );

  const visibleBusinesses = useMemo(() => {
    const search = normalize(searchTerm.trim());

    return ordered.filter((item) => {
      const matchesRubro = selectedRubro === ALL || item.rubro === selectedRubro;

      // Sin distinguir mayúsculas ni tildes, para links escritos a mano (?zona=nunez)
      const matchesZone =
        selectedZone === "" || normalize(item.zona ?? "") === normalize(selectedZone);

      const matchesSearch =
        search.length === 0 ||
        normalize(
          [item.name, item.city, item.zona, item.rubro, item.category].join(" "),
        ).includes(search);

      return matchesRubro && matchesZone && matchesSearch;
    });
  }, [ordered, selectedRubro, selectedZone, searchTerm]);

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

      <div role="group" aria-label="Filtrar por rubro" data-chip-row className={`mt-4 ${CHIP_ROW}`}>
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            aria-pressed={selectedRubro === rubro}
            onClick={() => setSelectedRubro(rubro)}
            className={CHIP}
          >
            <Icon name={rubro === ALL ? "grid" : rubroIcon(rubro)} className="h-4 w-4" />
            {rubro}
          </button>
        ))}
      </div>

      {zones.length > 0 && (
        <div role="group" aria-label="Filtrar por zona" data-chip-row className={`mt-1 ${CHIP_ROW}`}>
          {[ALL_ZONES, ...zones].map((zone) => {
            const value = zone === ALL_ZONES ? "" : zone;

            return (
              <button
                key={zone}
                type="button"
                aria-pressed={normalize(selectedZone) === normalize(value)}
                onClick={() => setFilters({ zona: value })}
                className={CHIP}
              >
                <Icon name="pin" className="h-4 w-4" />
                {zone}
              </button>
            );
          })}
        </div>
      )}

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
            Probá con otra búsqueda, otro rubro u otra zona.
          </p>

          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSelectedRubro(ALL);
              setFilters({ zona: null });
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
