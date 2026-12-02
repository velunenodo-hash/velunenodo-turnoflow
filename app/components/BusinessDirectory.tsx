"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Business } from "../../data/businesses";
import BusinessCard, { rubroIcon } from "./BusinessCard";
import BusinessCarousel from "./BusinessCarousel";
import ExploreFeed from "./ExploreFeed";
import Icon from "./Icon";
import { rememberDirectoryQuery } from "./DirectoryLink";
import { useFavorites } from "../../lib/favorites";

type BusinessDirectoryProps = {
  businesses: Business[];
  /** Los destacados de hoy, en el orden en que se muestran */
  featured: Business[];
};

const ALL = "Todos";
const ALL_ZONES = "Todas las zonas";

const SORTS = [
  { value: "destacados", label: "Destacados" },
  { value: "nombre", label: "Nombre (A a Z)" },
  { value: "nuevos", label: "Más nuevos" },
] as const;

type Sort = (typeof SORTS)[number]["value"];

// Para que "depilacion" encuentre "Depilación"
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Cómo se escribe un rubro o una zona en la dirección: "Manicura y pedicura" → "manicura-y-pedicura"
const toParam = (value: string) => normalize(value).replace(/[^a-z0-9]+/g, "-");

const zoneOf = (business: Business) => business.zona ?? business.city;

// La opción que pide la dirección; si no existe (o no pide ninguna), la de "todos".
const fromParam = (param: string | null, options: string[]) =>
  (param && options.slice(1).find((option) => toParam(option) === toParam(param))) || options[0];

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
}: BusinessDirectoryProps) {
  const [query, setQuery] = useState("");
  const params = new URLSearchParams(query);
  const orden = params.get("orden");
  const sort: Sort = orden === "nombre" || orden === "nuevos" ? orden : "destacados";
  const [searchTerm, setSearchTerm] = useState("");
  // Lo último que escribió esta persona: sirve para no pisar el campo con la dirección que ella misma armó.
  const typedRef = useRef("");
  const urlSearch = params.get("q") ?? "";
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
  // Modo "Explorar": una tarjeta grande por pantalla, con los filtros de ahora.
  const [exploring, setExploring] = useState(false);

  const favoriteSlugs = useFavorites();
  const featuredSlugs = useMemo(() => new Set(featured.map((item) => item.slug)), [featured]);
  const others = useMemo(
    () => businesses.filter((item) => !featuredSlugs.has(item.slug)),
    [businesses, featuredSlugs],
  );
  // Primero los destacados, después el resto.
  const ordered = useMemo(() => [...featured, ...others], [featured, others]);
  const rubros = useMemo(
    () => [ALL, ...Array.from(new Set(businesses.map((item) => item.rubro)))],
    [businesses],
  );
  const zones = useMemo(
    () => [ALL_ZONES, ...Array.from(new Set(businesses.map(zoneOf)))],
    [businesses],
  );
  // Un rubro o una zona que no existen en la dirección se ignoran: se ven todos.
  const selectedRubro = fromParam(params.get("rubro"), rubros);
  const selectedZone = fromParam(params.get("zona"), zones);
  const isFiltering =
    selectedRubro !== ALL || selectedZone !== ALL_ZONES || searchTerm.trim().length > 0;
  // Ordenando por nombre o por antigüedad se ve la lista: el carrusel tiene el orden de los destacados.
  const showAsList = isFiltering || sort !== "destacados";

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

  const visibleBusinesses = useMemo(() => {
    const search = normalize(searchTerm.trim());

    const matches = ordered.filter((item) => {
      const matchesRubro = selectedRubro === ALL || item.rubro === selectedRubro;

      const matchesZone = selectedZone === ALL_ZONES || zoneOf(item) === selectedZone;

      const matchesSearch =
        search.length === 0 ||
        normalize(
          [
            item.name,
            item.city,
            zoneOf(item),
            item.rubro,
            item.category,
            ...item.categories.flatMap((group) => group.services.map((service) => service.name)),
          ].join(" "),
        ).includes(search);

      return matchesRubro && matchesZone && matchesSearch;
    });

    if (sort === "nombre") return matches.sort((a, b) => a.name.localeCompare(b.name, "es"));
    // "Más nuevos": los de ejemplo no tienen fecha de alta; el último de la lista de datos es el más nuevo.
    if (sort === "nuevos") {
      const position = (item: Business) => businesses.findIndex((other) => other.slug === item.slug);
      return matches.sort((a, b) => position(b) - position(a));
    }
    return matches;
  }, [ordered, businesses, selectedRubro, selectedZone, searchTerm, sort]);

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
          <p role="status" className="text-sm text-[var(--ui-muted)]">
            {visibleBusinesses.length === 1
              ? "1 negocio"
              : `${visibleBusinesses.length} negocios`}
          </p>

          <label className="flex items-center gap-2 text-sm text-[var(--ui-muted)]">
            <span>Orden</span>
            <select
              value={sort}
              onChange={(event) => writeFilters({ orden: event.target.value === "destacados" ? null : event.target.value })}
              className="ui-field min-h-11 w-auto py-2 text-sm"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex gap-2 md:contents">
          {visibleBusinesses.length > 0 && (
            <button
              type="button"
              data-testid="explore-open"
              onClick={() => setExploring(true)}
              className="ui-btn ui-btn-primary ui-btn-sm max-md:flex-1"
            >
              <Icon name="sparkles" className="h-4 w-4" />
              Explorar
            </button>
          )}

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
              <BusinessCarousel businesses={featured} />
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

      {exploring && visibleBusinesses.length > 0 && (
        <ExploreFeed businesses={visibleBusinesses} onClose={() => setExploring(false)} />
      )}
    </section>
  );
}
