"use client";

import { useEffect, useState } from "react";
import type { ExploreReview as Review } from "../../lib/exploreReviews";

const EVERY_MS = 5500;

// Una reseña a la vez sobre la foto. Si hay varias, en el negocio que se está viendo se van turnando:
// la que se va sube y se desvanece mientras la siguiente entra desde abajo (las dos en el mismo lugar).
export default function ExploreReview({ reviews, active }: { reviews: Review[]; active: boolean }) {
  const [turn, setTurn] = useState({ current: 0, leaving: null as number | null });
  const rotate = active && reviews.length > 1;

  useEffect(() => {
    if (!rotate) return;
    const timer = window.setInterval(() => setTurn(({ current }) => ({ current: current + 1, leaving: current })), EVERY_MS);
    return () => window.clearInterval(timer);
  }, [rotate]);

  const shown = turn.leaving === null ? [turn.current] : [turn.leaving, turn.current];

  return (
    <div className="mb-2 grid items-end [@media(max-height:600px)]:hidden">
      {shown.map((number) => {
        const review = reviews[number % reviews.length];
        const leaving = number === turn.leaving;
        return (
          <figure
            key={number}
            data-testid={leaving ? "explore-review-leaving" : "explore-review"}
            aria-hidden={leaving || undefined}
            onAnimationEnd={leaving ? () => setTurn((value) => ({ ...value, leaving: null })) : undefined}
            className={`col-start-1 row-start-1 w-fit max-w-[min(18rem,85%)] rounded-2xl bg-black/45 px-3 py-1.5 text-xs backdrop-blur-sm ${leaving ? "explore-review-out" : number ? "explore-review-in" : ""}`}
          >
            <p>
              <span aria-hidden="true" className="tracking-wide text-amber-300">
                {"★".repeat(review.rating)}
              </span>
              <span className="sr-only">{review.rating} de 5 estrellas</span>
              <span className="ml-2 font-semibold">{review.name}</span>
            </p>
            <blockquote className="break-words">{review.text}</blockquote>
          </figure>
        );
      })}
    </div>
  );
}
