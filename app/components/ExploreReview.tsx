"use client";

import { useEffect, useState } from "react";
import type { ExploreReview as BaseReview } from "../../lib/exploreReviews";
import { ExampleTag } from "./ExampleNotice";

const EVERY_MS = 5000;

type Review = BaseReview & { example?: boolean };

// Una reseña a la vez sobre la foto; si hay varias, en el negocio que se está viendo se van turnando.
export default function ExploreReview({ reviews, active }: { reviews: Review[]; active: boolean }) {
  const [turn, setTurn] = useState(0);
  const rotate = active && reviews.length > 1;

  useEffect(() => {
    // Con "reducir movimiento" no se turnan solas.
    if (!rotate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setTurn((value) => value + 1), EVERY_MS);
    return () => window.clearInterval(timer);
  }, [rotate]);

  const review = reviews[turn % reviews.length];

  return (
    <figure
      // La clave cambia con cada reseña: así vuelve a entrar con el fundido.
      key={review.id}
      data-testid="explore-review"
      className="mb-3 w-fit max-w-[min(18rem,85%)] rounded-2xl bg-black/60 px-3 py-2 text-sm motion-safe:animate-[ui-fade_0.6s_ease-out] [@media(max-height:600px)]:hidden"
    >
      <p>
        <span aria-hidden="true" className="tracking-wide text-amber-300">
          {"★".repeat(review.rating)}
        </span>
        <span className="sr-only">{review.rating} de 5 estrellas</span>
        <span className="ml-2 font-semibold">{review.name}</span>
        {review.example && <ExampleTag className="ml-2" />}
      </p>
      <blockquote className="break-words">{review.text}</blockquote>
    </figure>
  );
}
