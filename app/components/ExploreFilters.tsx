"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { clearLocation, requestLocation, useLocation } from "../../lib/location";
import { setVibration, useVibration } from "../../lib/vibration";
import { ALL } from "./directory";
import Icon from "./Icon";

export type ExploreChoice = { freeToday: boolean; topRated: boolean; rubro: string };

export type ExploreFiltersProps = {
  rubros: string[];
  rubro: string;
  search: string;
  freeToday: boolean;
  /** undefined: todavía no hay calificaciones y el atajo no se muestra */
  topRated?: boolean;
  /** Hay zona elegida en la portada (cuenta como filtro) */
  zone: boolean;
  onSearch: (text: string) => void;
  onApply: (choice: ExploreChoice) => void;
  onClear: () => void;
};

const control = "pointer-events-auto flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-black/55 px-3 text-xs font-semibold backdrop-blur-sm [text-shadow:none]";
const chip = "flex min-h-11 items-center gap-1.5 rounded-full border border-white/30 px-4 text-sm font-semibold aria-pressed:bg-white aria-pressed:text-black";

// Arriba de Explorar: la lupa y un solo botón "Filtros" que abre una hoja desde abajo. Se combinan entre sí.
export default function ExploreFilters({ rubros, rubro, search, freeToday, topRated, zone, onSearch, onApply, onClear }: ExploreFiltersProps) {
  const location = useLocation();
  const near = Boolean(location.coords);
  const vibration = useVibration();
  const [searching, setSearching] = useState(search !== "");
  const [text, setText] = useState(search);
  // Lo que se va eligiendo en la hoja; vale recién con "Aplicar". null: la hoja está cerrada.
  const [draft, setDraft] = useState<(ExploreChoice & { near: boolean }) | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const count = [freeToday, near, Boolean(topRated), rubro !== ALL, zone].filter(Boolean).length;

  const write = (value: string) => {
    setText(value);
    onSearch(value);
  };
  const close = () => {
    setDraft(null);
    openRef.current?.focus();
  };
  const clear = () => {
    setText("");
    setSearching(false);
    onClear();
  };
  const apply = () => {
    if (!draft) return;
    if (draft.near !== near) {
      if (draft.near) requestLocation();
      else clearLocation();
    }
    onApply(draft);
    close();
  };

  const isOpen = draft !== null;
  useEffect(() => {
    if (isOpen) sheetRef.current?.focus();
  }, [isOpen]);

  const onSheetKey = (event: KeyboardEvent) => {
    // Las teclas de la hoja no mueven ni cierran el Explorar de atrás.
    event.stopPropagation();
    if (event.key === "Escape") return close();
    if (event.key !== "Tab") return;
    const items = [...(sheetRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? [])];
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement !== edge && document.activeElement !== sheetRef.current) return;
    event.preventDefault();
    (event.shiftKey ? items[items.length - 1] : items[0])?.focus();
  };

  const option = (name: string, pressed: boolean, onClick: () => void) => (
    <button key={name} type="button" aria-pressed={pressed} onClick={onClick} className={chip}>
      {name}
    </button>
  );

  return (
    <div data-testid="explore-filters" className="ml-auto flex items-center gap-2">
      <button type="button" aria-label="Buscar" aria-pressed={search !== ""} onClick={() => setSearching(true)} className={`${control} aria-pressed:bg-white aria-pressed:text-black`}>
        <Icon name="search" className="h-5 w-5" />
      </button>
      <button
        ref={openRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setDraft({ freeToday, topRated: Boolean(topRated), rubro, near })}
        className={control}
      >
        {count ? `Filtros · ${count}` : "Filtros"}
      </button>
      {(count > 0 || search !== "") && (
        <button type="button" aria-label="Limpiar filtros" onClick={clear} className={control}>
          <span aria-hidden="true">✕</span>
        </button>
      )}

      {searching && (
        <div role="search" className="absolute inset-x-0 top-full mt-2 flex items-center gap-2 px-3">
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
                write("");
                setSearching(false);
              }
              if (event.key === "Enter") event.currentTarget.blur();
              event.stopPropagation();
            }}
            className="pointer-events-auto min-h-11 min-w-0 flex-1 rounded-full border border-white/40 bg-black/80 px-4 text-base text-white placeholder:text-white/60"
          />
          {/* "Listo" deja la búsqueda puesta (se ve activa la lupa); Escape la borra. */}
          <button type="button" onClick={() => setSearching(false)} className={control}>
            Listo
          </button>
        </div>
      )}

      {draft && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-end justify-center bg-black/60 whitespace-normal" onClick={(event) => event.target === event.currentTarget && close()}>
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filtros"
            tabIndex={-1}
            data-testid="explore-filter-sheet"
            onKeyDown={onSheetKey}
            className="max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-neutral-900 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 motion-safe:animate-[ui-sheet_0.25s_ease-out]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Filtros</h2>
              <button type="button" onClick={close} className={control}>
                Cancelar
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {option("Libre hoy", draft.freeToday, () => setDraft({ ...draft, freeToday: !draft.freeToday }))}
              {option("Cerca tuyo", draft.near, () => setDraft({ ...draft, near: !draft.near }))}
              {topRated !== undefined && option("Mejor puntuados", draft.topRated, () => setDraft({ ...draft, topRated: !draft.topRated }))}
            </div>
            <h3 className="mt-4 text-sm font-semibold">Rubro</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {rubros.filter((item) => item !== ALL).map((item) => option(item, draft.rubro === item, () => setDraft({ ...draft, rubro: draft.rubro === item ? ALL : item })))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/20 pt-3">
              {vibration !== null && (
                <button type="button" data-testid="explore-vibration" aria-pressed={vibration} onClick={() => setVibration(!vibration)} className={`${chip} aria-[pressed=false]:line-through`}>
                  Vibración
                </button>
              )}
              <Link href="/guardados" className={chip}>
                Guardados
              </Link>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clear();
                  close();
                }}
                className="ui-btn border border-white/40 text-white"
              >
                Limpiar
              </button>
              <button type="button" onClick={apply} className="ui-btn ui-btn-primary flex-1">
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
