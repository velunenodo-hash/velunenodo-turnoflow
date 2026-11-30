"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Business } from "../../data/businesses";
import Icon, { type IconName } from "./Icon";

type BusinessDirectoryProps = {
  businesses: Business[];
};

const ALL = "Todos";

// Ícono de cada rubro; si aparece uno nuevo sin ícono propio, usa el genérico.
const RUBRO_ICONS: Record<string, IconName> = {
  [ALL]: "grid",
  "Estética": "sparkles",
  "Manicura y pedicura": "polish",
  "Masajes": "leaf",
  "Depilación": "feather",
  "Spa": "drop",
};
const rubroIcon = (rubro: string): IconName => RUBRO_ICONS[rubro] ?? "sparkles";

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
            <Icon name={rubroIcon(rubro)} className="h-4 w-4" />
            {rubro}
          </button>
        ))}
      </div>

      <p role="status" className="mt-6 text-sm text-[var(--ui-muted)]">
        {visibleBusinesses.length === 1
          ? "1 negocio"
          : `${visibleBusinesses.length} negocios`}
      </p>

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
      ) : (
        <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleBusinesses.map((item) => (
            <Link
              key={item.slug}
              href={`/site/${item.slug}`}
              className="ui-card ui-card-hover group flex h-full flex-col overflow-hidden"
            >
              {/* Portada dibujada con el color propio del negocio, sin fotos */}
              <div
                data-testid="business-cover"
                className="relative flex h-36 shrink-0 items-center justify-center overflow-hidden text-white sm:h-40"
                style={{ backgroundImage: `linear-gradient(135deg, ${item.accent.main}, ${item.accent.to})` }}
              >
                <span aria-hidden="true" className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
                <span aria-hidden="true" className="absolute -bottom-14 -left-6 h-32 w-32 rounded-full border border-white/20" />
                <span aria-hidden="true" className="relative font-serif text-7xl leading-none">
                  {item.name.charAt(0)}
                </span>
                <span className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-black/25">
                  <Icon name={rubroIcon(item.rubro)} />
                </span>
                <span className="absolute left-3 top-3 rounded-full bg-black/35 px-3 py-1 text-xs font-semibold">
                  {item.rubro}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="ui-eyebrow text-xs">{item.city}</p>

                <h2 className="mt-2 text-2xl font-bold">{item.name}</h2>

                <p className="mb-5 mt-2 text-sm leading-6 text-[var(--ui-muted)]">{item.category}</p>

                <span className="ui-btn ui-btn-outline ui-btn-sm mt-auto w-full group-hover:bg-[var(--ui-surface-hover)]">
                  Ver y reservar
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
