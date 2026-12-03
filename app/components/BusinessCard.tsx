import Link from "next/link";
import type { Business } from "../../data/businesses";
import DirectionsLink from "./DirectionsLink";
import { ExampleTag } from "./ExampleNotice";
import FavoriteButton from "./FavoriteButton";
import Icon, { type IconName } from "./Icon";
import { activePromo } from "../../lib/promo";
import RatingLine from "./RatingLine";
import type { Rating } from "../../lib/ratings";

// Ícono de cada rubro; si aparece uno nuevo sin ícono propio, usa el genérico.
const RUBRO_ICONS: Record<string, IconName> = {
  "Estética": "sparkles",
  "Manicura y pedicura": "polish",
  "Masajes": "leaf",
  "Depilación": "feather",
  "Spa": "drop",
};
export const rubroIcon = (rubro: string): IconName => RUBRO_ICONS[rubro] ?? "sparkles";

type BusinessCardProps = {
  business: Business;
  /** Muestra la etiqueta "Destacado" */
  featured: boolean;
  /** "full": tarjeta grande. "compact": en el celular, fila angosta para comparar (en compu, grande). */
  variant?: "full" | "compact";
  headingLevel?: "h2" | "h3";
  className?: string;
  /** "a 1,2 km", con el orden "Cerca tuyo" */
  distance?: string;
  /** Promedio de reseñas; sin él (menos de 3) no se muestra nada */
  rating?: Rating;
};

export default function BusinessCard({
  business,
  featured,
  variant = "full",
  headingLevel: Heading = "h2",
  className = "",
  distance,
  rating,
}: BusinessCardProps) {
  const compact = variant === "compact";

  const promo = activePromo(business.promo);
  return (
    // Dos links separados (el negocio y el mapa): un link no puede ir dentro de otro.
    <div data-testid="business-card" className={`ui-card ui-card-hover relative flex h-full flex-col overflow-hidden ${className}`}>
      <Link
        href={`/site/${business.slug}`}
        // El contorno del foco va por dentro (la tarjeta recorta lo que sobresale) y se repite en una
        // capa de arriba, porque la portada de color lo taparía.
        className={`group relative flex flex-1 rounded-t-[var(--radius-card)] focus-visible:-outline-offset-4! focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:z-10 focus-visible:after:rounded-t-[var(--radius-card)] focus-visible:after:border-[3px] focus-visible:after:border-[var(--ui-focus)] ${compact ? "flex-row md:flex-col" : "flex-col"}`}
      >
        {/* Portada dibujada con el color propio del negocio, sin fotos */}
        <div
          data-testid="business-cover"
          className={`relative flex shrink-0 items-center justify-center overflow-hidden text-white ${compact ? "w-20 md:h-40 md:w-full" : "h-36 sm:h-40"}`}
          style={{ backgroundImage: `linear-gradient(135deg, ${business.accent.main}, ${business.accent.to})` }}
        >
          <span aria-hidden="true" className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
          <span aria-hidden="true" className="absolute -bottom-14 -left-6 h-32 w-32 rounded-full border border-white/20" />
          <span aria-hidden="true" className={`relative font-serif leading-none ${compact ? "text-4xl md:text-7xl" : "text-7xl"}`}>
            {business.name.charAt(0)}
          </span>
          <span className={`absolute bottom-3 right-3 h-11 w-11 items-center justify-center rounded-2xl bg-black/25 ${compact ? "hidden md:flex" : "flex"}`}>
            <Icon name={rubroIcon(business.rubro)} />
          </span>
          <span className={`absolute left-3 top-3 rounded-full bg-black/35 px-3 py-1 text-xs font-semibold ${compact ? "hidden md:inline" : ""}`}>
            {business.rubro}
          </span>
        </div>

        <div className={`flex min-w-0 flex-1 flex-col ${compact ? "p-4 md:p-5" : "p-5"}`}>
          <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? "max-md:pr-12" : ""}`}>
            <p className="ui-eyebrow text-xs">{business.city}</p>
            {distance && <span data-testid="distance" className="text-xs font-semibold">{distance}</span>}
            {business.example && <ExampleTag className="text-[var(--ui-muted)]" />}
            {featured && <span className="ui-featured">Destacado</span>}
          </div>

          <Heading className={`mt-2 font-bold ${compact ? "text-lg md:text-2xl" : "text-2xl"}`}>{business.name}</Heading>

          {rating && <RatingLine rating={rating} className="mt-1" />}

          <p className={`text-sm leading-6 text-[var(--ui-muted)] ${compact ? "mt-1 md:mb-5 md:mt-2" : "mb-5 mt-2"}`}>
            {business.category}
          </p>

          {promo && (
            <p data-testid="promo" className={`ui-promo mb-4 self-start ${compact ? "max-md:mb-0 max-md:mt-2" : ""}`}>
              {promo.text}
            </p>
          )}

          <span
            // En la fila angosta del celular se ve como un link; en el resto, como botón.
            className={`ui-btn ui-btn-outline ui-btn-sm group-hover:bg-[var(--ui-surface-hover)] ${
              compact
                ? "mt-2 self-start max-md:min-h-0 max-md:border-0 max-md:p-0 max-md:text-[var(--ui-accent)] md:mt-auto md:w-full"
                : "mt-auto w-full"
            }`}
          >
            Ver y reservar
          </span>
        </div>
      </Link>

      <FavoriteButton slug={business.slug} name={business.name} className="absolute right-2 top-2 z-20 md:right-3 md:top-3" />

      <DirectionsLink
        business={business}
        className="flex min-h-11 items-center justify-center gap-2 rounded-b-[var(--radius-card)] border-t border-[var(--ui-border)] text-sm font-semibold hover:bg-[var(--ui-surface-hover)] focus-visible:-outline-offset-4!"
      />
    </div>
  );
}
