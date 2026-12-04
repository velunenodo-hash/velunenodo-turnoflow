"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Business } from "../../data/businesses";
import { useLocation } from "../../lib/location";
import { clearLocation } from "../../lib/location";
import { firstOpenSlot } from "../../lib/openSlots";
import { ALL, distancesFrom, filterDirectory, toParam } from "./directory";
import ExploreFilters from "./ExploreFilters";
import ExploreFeed from "./ExploreFeed";
import type { Ratings } from "../../lib/ratings";
import { askExploreFocus } from "./exploreReturn";
import type { Stories } from "../../lib/stories";
import type { BeforeAfterPairs } from "../../lib/beforeAfter";
import type { ExploreReviews } from "../../lib/exploreReviews";

// "Mejor puntuados": desde este promedio.
const TOP_AVERAGE = 4;

type ExploreScreenProps = {
  businesses: Business[];
  featured: Business[];
  /** El negocio de /explorar/<slug> */
  startSlug?: string;
  ratings?: Ratings;
  stories?: Stories;
  reviews?: ExploreReviews;
  pairs?: BeforeAfterPairs;
};

// La pantalla de /explorar: los mismos filtros de la portada, leídos de la dirección.
export default function ExploreScreen({ businesses, featured, startSlug, ratings, stories, reviews, pairs }: ExploreScreenProps) {
  const router = useRouter();
  const query = useSearchParams().toString();

  const { coords } = useLocation();
  const distances = useMemo(() => distancesFrom(businesses, coords), [businesses, coords]);

  // Atajos que no van en la dirección: valen mientras está abierto Explorar.
  const [freeToday, setFreeToday] = useState(false);
  const [topRated, setTopRated] = useState(false);
  // Apenas se toca un filtro, el negocio del link deja de tener el lugar asegurado.
  const [touched, setTouched] = useState(false);
  // Los que tienen lugar hoy; null: todavía no se sabe.
  const [free, setFree] = useState<Set<string> | null>(null);

  useEffect(() => {
    if (!freeToday) return;
    let alive = true;
    Promise.all(
      businesses.map((business) => firstOpenSlot(business, 1).then((slot) => (slot ? business.slug : null)).catch(() => null)),
    ).then((slugs) => {
      if (alive) setFree(new Set(slugs.filter((slug) => slug !== null)));
    });
    return () => {
      alive = false;
      setFree(null);
    };
  }, [businesses, freeToday]);

  const hasRatings = Boolean(ratings && Object.keys(ratings).length > 0);
  const { list, rubros, rubro } = useMemo(() => {
    const found = filterDirectory(businesses, featured, query, coords, ratings);
    let list = found.matches;
    // Si el negocio del link quedó fuera de los filtros de la dirección, igual se muestra primero.
    const start = businesses.find((item) => item.slug === startSlug);
    if (!coords && !touched && start && !list.some((item) => item.slug === start.slug)) list = [start, ...list];
    if (freeToday && free) list = list.filter((item) => free.has(item.slug));
    if (topRated) {
      list = list.filter((item) => (ratings?.[item.slug]?.average ?? 0) >= TOP_AVERAGE);
      // Con "Cerca tuyo" manda la distancia.
      if (!coords) list = [...list].sort((a, b) => ratings![b.slug].average - ratings![a.slug].average || ratings![b.slug].total - ratings![a.slug].total);
    }
    return { list, rubros: found.rubros, rubro: found.rubro };
  }, [businesses, featured, query, startSlug, coords, ratings, touched, freeToday, free, topRated]);

  const params = new URLSearchParams(query);
  const search = params.get("q") ?? "";
  // Rubro y búsqueda van en la dirección (como en la portada), sin volver a pedir la página.
  const writeParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const text = next.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${text ? `?${text}` : ""}`);
    setTouched(true);
  };
  const filtering = freeToday || topRated || Boolean(coords) || rubro !== ALL || search !== "" || params.has("zona");
  const clear = () => {
    setFreeToday(false);
    setTopRated(false);
    clearLocation();
    writeParams({ rubro: null, zona: null, q: null });
  };

  const home = query ? `/?${query}` : "/";
  const close = () => {
    askExploreFocus();
    router.push(home);
  };

  return (
    <main className="theme-dark min-h-screen">
      <h1 className="sr-only">Explorar negocios</h1>
      <ExploreFeed
        // Al cambiar los filtros o el orden se vuelve a empezar desde arriba.
        listKey={[coords ? "cerca" : "", freeToday && free ? "libre" : "", topRated ? "mejores" : "", rubro, search].join("|")}
        notice={freeToday && !free ? "Buscando quién tiene lugar hoy…" : ""}
        onClear={clear}
        filters={
          <ExploreFilters
            rubros={rubros}
            rubro={rubro}
            search={search}
            freeToday={freeToday}
            topRated={hasRatings ? topRated : undefined}
            filtering={filtering}
            onRubro={(value) => writeParams({ rubro: value === ALL ? null : toParam(value) })}
            onSearch={(value) => writeParams({ q: value || null })}
            onFreeToday={() => {
              setFreeToday(!freeToday);
              setTouched(true);
            }}
            onTopRated={() => {
              setTopRated(!topRated);
              setTouched(true);
            }}
            onClear={clear}
          />
        }
        businesses={list}
        distances={distances}
        stories={stories}
        reviews={reviews}
        pairs={pairs}
        initialIndex={coords || touched ? 0 : Math.max(0, list.findIndex((item) => item.slug === startSlug))}
        onClose={close}
      />
    </main>
  );
}
