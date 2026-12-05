"use client";

import Link from "next/link";
import { useState } from "react";
import { clearLocation, requestLocation, useLocation } from "../../lib/location";
import { ALL } from "./directory";
import Icon from "./Icon";

export type ExploreFiltersProps = {
  rubros: string[];
  rubro: string;
  search: string;
  freeToday: boolean;
  /** undefined: todavía no hay calificaciones y el atajo no se muestra */
  topRated?: boolean;
  /** Hay algo para limpiar */
  filtering: boolean;
  onRubro: (rubro: string) => void;
  onSearch: (text: string) => void;
  onFreeToday: () => void;
  onTopRated: () => void;
  onClear: () => void;
};

const chip =
  "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-black/50 px-4 text-sm font-semibold [text-shadow:none] aria-pressed:bg-white aria-pressed:text-black";

// La fila de atajos de Explorar (se desliza de costado) y el buscador. Se combinan entre sí.
export default function ExploreFilters({ rubros, rubro, search, freeToday, topRated, filtering, onRubro, onSearch, onFreeToday, onTopRated, onClear }: ExploreFiltersProps) {
  const location = useLocation();
  const near = Boolean(location.coords);
  const [open, setOpen] = useState(search !== "");
  const [text, setText] = useState(search);
  const write = (value: string) => {
    setText(value);
    onSearch(value);
  };
  const closeSearch = () => {
    write("");
    setOpen(false);
  };

  if (open) {
    return (
      <div role="search" className="flex items-center gap-2 px-3">
        <input
          type="search"
          data-testid="explore-search"
          aria-label="Buscar por nombre o servicio"
          placeholder="Nombre o servicio"
          autoFocus
          value={text}
          onChange={(event) => write(event.target.value)}
          onKeyDown={(event) => {
            // Escape cierra solo el buscador, y las flechas mueven el cursor, no las fotos.
            if (event.key === "Escape") {
              event.preventDefault();
              closeSearch();
            }
            if (event.key === "Enter") event.currentTarget.blur();
            event.stopPropagation();
          }}
          className="pointer-events-auto min-h-11 min-w-0 flex-1 rounded-full border border-white/40 bg-black/80 px-4 text-base text-white placeholder:text-white/60"
        />
        {/* "Listo" deja la búsqueda puesta (se ve activa la lupa); Escape la borra. */}
        <button type="button" onClick={() => setOpen(false)} className={`pointer-events-auto ${chip}`}>
          Listo
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Filtros"
      data-testid="explore-filters"
      className="pointer-events-auto flex gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap px-3 [scrollbar-width:none]"
    >
      <button type="button" aria-label="Buscar" aria-pressed={search !== ""} onClick={() => setOpen(true)} className={`${chip} w-11 justify-center px-0!`}>
        <Icon name="search" className="h-5 w-5" />
      </button>
      <Link href="/guardados" className={chip}>
        Guardados
      </Link>
      {filtering && (
        <button type="button" onClick={() => { setText(""); onClear(); }} className={`${chip} underline`}>
          Limpiar
        </button>
      )}
      <button type="button" aria-pressed={freeToday} onClick={onFreeToday} className={chip}>
        Libre hoy
      </button>
      {topRated !== undefined && (
        <button type="button" aria-pressed={topRated} onClick={onTopRated} className={chip}>
          Mejor puntuados
        </button>
      )}
      <button type="button" aria-pressed={near} onClick={() => (near ? clearLocation() : requestLocation())} className={chip}>
        <Icon name="pin" className="h-4 w-4" />
        Cerca tuyo
      </button>
      {rubros.filter((item) => item !== ALL).map((item) => (
        <button key={item} type="button" aria-pressed={rubro === item} onClick={() => onRubro(rubro === item ? ALL : item)} className={chip}>
          {item}
        </button>
      ))}
    </div>
  );
}
