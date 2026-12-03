"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Business } from "../../data/businesses";
import { useLocation } from "../../lib/location";
import { distancesFrom, filterDirectory } from "./directory";
import ExploreFeed from "./ExploreFeed";
import type { Ratings } from "../../lib/ratings";
import { askExploreFocus } from "./exploreReturn";
import type { Stories } from "../../lib/stories";
import type { BeforeAfterPairs } from "../../lib/beforeAfter";
import type { ExploreReviews } from "../../lib/exploreReviews";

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

  const list = useMemo(() => {
    const { matches } = filterDirectory(businesses, featured, query, coords, ratings);
    // Con "Cerca tuyo" manda la distancia.
    if (coords) return matches;
    // Si el negocio del link quedó fuera de los filtros, igual se muestra primero.
    const start = businesses.find((item) => item.slug === startSlug);
    return start && !matches.some((item) => item.slug === start.slug) ? [start, ...matches] : matches;
  }, [businesses, featured, query, startSlug, coords, ratings]);

  const home = query ? `/?${query}` : "/";
  const close = () => {
    askExploreFocus();
    router.push(home);
  };

  if (list.length === 0) {
    return (
      <main className="theme-dark flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
        <h1 className="text-2xl font-bold">No encontramos negocios</h1>
        <Link href="/" className="ui-btn ui-btn-primary">
          Volver a la portada
        </Link>
      </main>
    );
  }

  return (
    <main className="theme-dark min-h-screen">
      <h1 className="sr-only">Explorar negocios</h1>
      <ExploreFeed
        // Al cambiar el orden se vuelve a empezar desde arriba.
        key={coords ? "cerca" : "normal"}
        businesses={list}
        distances={distances}
        stories={stories}
        reviews={reviews}
        pairs={pairs}
        initialIndex={coords ? 0 : Math.max(0, list.findIndex((item) => item.slug === startSlug))}
        onClose={close}
      />
    </main>
  );
}
