import { formatAverage, type Rating } from "../../lib/ratings";

/* "★ 4,5 · 12 reseñas"; el lector de pantalla escucha "4,5 de 5". */
export default function RatingLine({ rating, className = "" }: { rating: Rating; className?: string }) {
  return (
    <p data-testid="rating-line" className={`flex items-center gap-1.5 text-sm font-semibold ${className}`}>
      <span aria-hidden="true">★ {formatAverage(rating.average)}</span>
      <span className="sr-only">{formatAverage(rating.average)} de 5,</span>
      <span className="font-normal text-[var(--ui-muted)]">
        <span aria-hidden="true">· </span>
        {rating.total} reseñas
      </span>
    </p>
  );
}
