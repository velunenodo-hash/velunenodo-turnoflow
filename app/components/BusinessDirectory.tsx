"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Business } from "../../data/businesses";
import BusinessCard, { rubroIcon } from "./BusinessCard";
import BusinessCarousel from "./BusinessCarousel";
import Heart from "./Heart";
import Icon from "./Icon";
import { rememberDirectoryQuery } from "./DirectoryLink";
import { useFavorites } from "../../lib/favorites";
import type { Ratings } from "../../lib/ratings";
import { LOCATION_ASKING, LOCATION_FAILED, clearLocation, formatDistance, requestLocation, useLocation } from "../../lib/location";
import { ALL, ALL_ZONES, SORTS, distancesFrom, filterDirectory, toParam } from "./directory";
import { takeExploreFocus } from "./exploreReturn";

type BusinessDirectoryProps = {
  businesses: Business[];
  /** Los destacados de hoy, en el orden en que se muestran */
  featured: Business[];
  ratings?: Ratings;
};

/*
  El rubro, la zona y el orden viven en la dirección (?rubro=masajes&zona=palermo&orden=nombre):
  así se pueden compartir y siguen ahí al recargar o al volver desde un negocio.
  Esto solo avisa qué dice la dirección. Va aparte, dentro de <Suspense>, para que el servidor siga
  armando la lista completa de negocios.
*/
function UrlQuery({ onChange }: { onChange: (query: string) => void }) {
  const query = useSearchParams().toString();

  useEffect(() => {
    rememberDirectoryQuery(query);
    onChange(query);
  }, [query, onChange]);

  return null;
}

function writeFilters(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);

  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }

  // Next se entera solo de este cambio. Se reemplaza la entrada del historial:
  // "atrás" no recorre filtro por filtro.
  window.history.replaceState(null, "", url);
}

export default function BusinessDirectory({
  businesses,
  featured,
  ratings = {},
}: BusinessDirectoryProps) {
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  // Lo último que escribió esta persona: sirve para no pisar el campo con la dirección que ella misma armó.
  const typedRef = useRef("");
  const urlSearch = new URLSearchParams(query).get("q") ?? "";
  useEffect(() => {
    if (urlSearch !== typedRef.current) {
      typedRef.current = urlSearch;
      setSearchTerm(urlSearch);
    }
  }, [urlSearch]);
  const changeSearch = (value: string) => {
    typedRef.current = value.trim();
    setSearchTerm(value);
    writeFilters({ q: value.trim() || null });
  };
  // Solo en el celular: ver todo en una lista en lugar del carrusel.
  const [showList, setShowList] = useState(false);
  // Al volver de Explorar con "Cerrar", el foco vuelve al botón que lo abrió.
  const exploreRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (takeExploreFocus()) exploreRef.current?.focus();
  }, []);

  const location = useLocation();
  const near = Boolean(location.coords);
  const distances = useMemo(() => distancesFrom(businesses, location.coords), [businesses, location.coords]);
  const favoriteSlugs = useFavorites();
  const featuredSlugs = useMemo(() => new Set(featured.map((item) => item.slug)), [featured]);
  const others = useMemo(
    () => businesses.filter((item) => !featuredSlugs.has(item.slug)),
    [businesses, featuredSlugs],
  );
  // La búsqueda se toma del campo (se ve al instante, antes de que llegue la dirección).
  const directoryQuery = useMemo(() => {
    const next = new URLSearchParams(query);
    if (searchTerm.trim()) next.set("q", searchTerm.trim());
    else next.delete("q");
    return next.toString();
  }, [query, searchTerm]);
  const {
    matches: visibleBusinesses,
    sort,
    rubros,
    zones,
    rubro: selectedRubro,
    zone: selectedZone,
  } = useMemo(
    () => filterDirectory(businesses, featured, directoryQuery, location.coords, ratings),
    [businesses, featured, directoryQuery, location.coords, ratings],
  );
  const isFiltering =
    selectedRubro !== ALL || selectedZone !== ALL_ZONES || searchTerm.trim().length > 0;
  // Ordenando por nombre o por antigüedad se ve la lista: el carrusel tiene el orden de los destacados.
  const showAsList = isFiltering || sort !== "destacados" || near;

  const selectRubro = (rubro: string) => writeFilters({ rubro: rubro === ALL ? null : toParam(rubro) });
  const selectZone = (zone: string) => writeFilters({ zona: zone === ALL_ZONES ? null : toParam(zone) });

  // En el celular las zonas van en una fila que se desliza: la elegida queda a la vista.
  const zoneRowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = zoneRowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && chip) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, [selectedZone]);

  const rubroRowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = rubroRowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && chip) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, [selectedRubro]);

  const favoriteBusinesses = useMemo(
    () => favoriteSlugs.flatMap((slug) => businesses.filter((item) => item.slug === slug)),
    [favoriteSlugs, businesses],
  );

  const list = (items: Business[], headingLevel: "h2" | "h3") => (
    <div data-testid="business-list" className="mt-3 grid gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
      {items.map((item) => (
        <BusinessCard
          key={item.slug}
          business={item}
          featured={featuredSlugs.has(item.slug)}
          variant="compact"
          headingLevel={headingLevel}
          rating={ratings[item.slug]}
          distance={distances.has(item.slug) ? formatDistance(distances.get(item.slug)!) : undefined}
        />
      ))}
    </div>
  );

  return (
    <section id="negocios" aria-label="Negocios" className="ui-container relative pb-16">
      <Suspense fallback={null}>
        <UrlQuery onChange={setQuery} />
      </Suspense>

      <div className="ui-enter relative md:max-w-2xl" style={{ "--enter-delay": "0.3s" } as CSSProperties}>
        <Icon
          name="search"
          className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[var(--ui-accent)]"
        />
        <input
          type="search"
          aria-label="Buscar negocios"
          maxLength={80}
          value={searchTerm}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder="Buscar negocio, barrio o servicio"
          className="ui-field min-h-14 pl-13 [box-shadow:var(--shadow-glow)]"
        />
      </div>

      <div
        ref={rubroRowRef}
        role="group"
        aria-label="Rubro"
        data-testid="rubro-chips"
        className="ui-enter chip-fade -mx-[var(--space-gutter)] mt-3 flex gap-2 overflow-x-auto px-[var(--space-gutter)] py-1 md:mx-0 md:mt-5 md:flex-wrap md:overflow-visible md:px-0 md:[mask-image:none]"
        style={{ "--enter-delay": "0.42s" } as CSSProperties}
      >
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            aria-pressed={selectedRubro === rubro}
            onClick={() => selectRubro(rubro)}
            className="ui-chip shrink-0"
          >
            <Icon name={rubro === ALL ? "grid" : rubroIcon(rubro)} className="h-4 w-4" />
            {rubro}
          </button>
        ))}
      </div>

      <div
        ref={zoneRowRef}
        role="group"
        aria-label="Zona"
        data-testid="zone-chips"
        style={{ "--enter-delay": "0.5s" } as CSSProperties}
        className="ui-enter chip-fade relative -mx-[var(--space-gutter)] mt-1 flex gap-2 overflow-x-auto px-[var(--space-gutter)] py-1 md:mx-0 md:mt-2 md:flex-wrap md:overflow-visible md:px-0 md:[mask-image:none]"
      >
        {zones.map((zone) => (
          <button
            key={zone}
            type="button"
            aria-pressed={selectedZone === zone}
            onClick={() => selectZone(zone)}
            className="ui-chip shrink-0"
          >
            <Icon name="pin" className="h-4 w-4" />
            {zone}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-2 md:mt-4 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex min-h-11 items-center justify-between gap-2 md:contents">
          <p role="status" data-testid="business-count" className="shrink-0 whitespace-nowrap text-sm text-[var(--ui-muted)]">
            {visibleBusinesses.length === 1
              ? "1 negocio"
              : `${visibleBusinesses.length} negocios`}
          </p>

          <label className="flex min-w-0 items-center gap-2 text-sm text-[var(--ui-muted)]">
            <span className="shrink-0">Orden</span>
            <select
              value={near ? "cerca" : sort}
              onChange={(event) => {
                const value = event.target.value;
                // La ubicación se pide recién acá; si falla, queda el orden de antes.
                if (value === "cerca") return requestLocation();
                clearLocation();
                writeFilters({ orden: value === "destacados" ? null : value });
              }}
              className="ui-field min-h-11 w-auto min-w-0 max-w-[12rem] py-2 text-sm"
            >
              {SORTS.map((option) => {
                const off = option.value === "calificados" && Object.keys(ratings).length === 0;
                return (
                  <option key={option.value} value={option.value} disabled={off}>
                    {off ? `${option.label} · Disponible cuando haya reseñas` : option.label}
                  </option>
                );
              })}
              <option value="cerca">Cerca tuyo</option>
            </select>
          </label>
        </div>

        <div className="flex gap-2 md:contents">
          {visibleBusinesses.length > 0 && (
            <Link
              ref={exploreRef}
              href={directoryQuery ? `/explorar?${directoryQuery}` : "/explorar"}
              data-testid="explore-open"
              className="ui-btn ui-btn-primary ui-btn-sm max-md:flex-1"
            >
              <Icon name="sparkles" className="h-4 w-4" />
              Explorar
            </Link>
          )}

          <Link href="/guardados" title="Guardados" className="ui-btn ui-btn-outline ui-btn-sm shrink-0">
            <Heart filled={false} className="h-5 w-5" />
            <span className="max-md:sr-only">Guardados</span>
          </Link>

          {!showAsList && featured.length > 0 && (
            <button
              type="button"
              onClick={() => setShowList((value) => !value)}
              className="ui-btn ui-btn-outline ui-btn-sm max-md:flex-1 md:hidden"
            >
              {showList ? "Ver destacados" : "Ver todos como lista"}
            </button>
          )}
        </div>
      </div>

      {(near || location.status !== "idle") && (
        <p role="status" data-testid="location-note" className="ui-card mt-3 px-4 py-3 text-sm">
          {location.status === "failed" ? LOCATION_FAILED : LOCATION_ASKING}
        </p>
      )}

      {!isFiltering && favoriteBusinesses.length > 0 && (
        <section aria-labelledby="tus-favoritos" data-testid="favorites-section" className="mt-6">
          <h2 id="tus-favoritos" className="text-2xl font-bold">
            Tus favoritos
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {favoriteBusinesses.map((item) => (
              <BusinessCard
                key={item.slug}
                business={item}
                rating={ratings[item.slug]}
                featured={featuredSlugs.has(item.slug)}
                variant="compact"
                headingLevel="h3"
              />
            ))}
          </div>
        </section>
      )}

      {visibleBusinesses.length === 0 ? (
        <div className="ui-card mt-3 p-8 text-center">
          <p className="text-lg font-semibold">No encontramos negocios</p>

          <p className="mt-2 text-sm text-[var(--ui-muted)]">
            Probá con otra búsqueda, otro rubro u otra zona, o tocá «Limpiar».
          </p>

          <button
            type="button"
            onClick={() => {
              typedRef.current = "";
              setSearchTerm("");
              writeFilters({ rubro: null, zona: null, q: null });
            }}
            className="ui-btn ui-btn-primary mt-5 text-sm"
          >
            Limpiar
          </button>
        </div>
      ) : showAsList || showList ? (
        list(visibleBusinesses, "h2")
      ) : (
        <>
          {featured.length > 0 && (
            <div className="mt-2">
              <BusinessCarousel businesses={featured} ratings={ratings} />
            </div>
          )}

          {others.length > 0 && (
            <section aria-labelledby="mas-negocios" className="mt-10">
              <h2 id="mas-negocios" className="text-2xl font-bold">
                {featured.length > 0 ? "Más negocios" : "Todos los negocios"}
              </h2>
              {list(others, "h3")}
            </section>
          )}
        </>
      )}
    </section>
  );
}
