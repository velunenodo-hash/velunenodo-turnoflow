"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { ExploreReview as Review } from "../../lib/exploreReviews";

// Ajustes del cruce entre reseñas (en un solo lugar):
// cuánto se queda quieta cada una, cuánto dura el cruce y qué tan visible queda la que se va.
export const REVIEW_STILL_MS = 5000;
export const REVIEW_SWAP_MS = 1400;
export const REVIEW_LEAVING_OPACITY = 0.3;
const EVERY_MS = REVIEW_STILL_MS + REVIEW_SWAP_MS;

// Una reseña a la vez sobre la foto. Si hay varias, en el negocio que se está viendo se van turnando:
// la que se va sube un poco y queda translúcida mientras la siguiente entra desde abajo (las dos se ven juntas un momento).
// Tocar o mantener apretado el cartel pausa el ciclo.
export default function ExploreReview({ reviews, active }: { reviews: Review[]; active: boolean }) {
  const [turn, setTurn] = useState({ current: 0, leaving: null as number | null });
  const [touched, setTouched] = useState(false);
  const rotate = active && !touched && reviews.length > 1;

  useEffect(() => {
    if (!rotate) return;
    const timer = window.setInterval(() => setTurn(({ current }) => ({ current: current + 1, leaving: current })), EVERY_MS);
    return () => window.clearInterval(timer);
  }, [rotate]);

  const shown = turn.leaving === null ? [turn.current] : [turn.leaving, turn.current];

  return (
    <div
      className="mb-2 grid items-end [@media(max-height:600px)]:hidden"
      data-paused={touched || undefined}
      style={{ "--review-swap": `${REVIEW_SWAP_MS}ms`, "--review-leaving-opacity": REVIEW_LEAVING_OPACITY } as CSSProperties}
      onPointerDown={() => setTouched(true)}
      onPointerUp={() => setTouched(false)}
      onPointerCancel={() => setTouched(false)}
      onPointerLeave={() => setTouched(false)}
    >
      {shown.map((number) => {
        const review = reviews[number % reviews.length];
        const leaving = number === turn.leaving;
        return (
          <figure
            key={number}
            data-testid={leaving ? "explore-review-leaving" : "explore-review"}
            aria-hidden={leaving || undefined}
            onAnimationEnd={leaving ? () => setTurn((value) => ({ ...value, leaving: null })) : undefined}
            className={`col-start-1 row-start-1 w-fit max-w-[min(18rem,85%)] rounded-2xl bg-black/45 px-3 py-1.5 text-xs backdrop-blur-sm ${leaving ? "explore-review-out pointer-events-none" : number ? "explore-review-in" : ""}`}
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
