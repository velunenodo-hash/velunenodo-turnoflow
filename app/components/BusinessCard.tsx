import Link from "next/link";
import type { CSSProperties } from "react";
import type { Business } from "../../data/businesses";
import DirectionsLink from "./DirectionsLink";
import { ExampleTag } from "./ExampleNotice";
import FavoriteButton from "./FavoriteButton";
import Icon, { type IconName } from "./Icon";
import { activePromo } from "../../lib/promo";
import { initials } from "../site/[slug]/initials";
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
    <div data-testid="business-card" style={{ "--card-accent": business.accent.main } as CSSProperties} className={`ui-card ui-card-hover relative flex h-full flex-col overflow-hidden ${className}`}>
      <Link
        href={`/site/${business.slug}`}
        // El contorno del foco va por dentro (la tarjeta recorta lo que sobresale) y se repite en una
        // capa de arriba, porque la portada de color lo taparía.
        className={`group relative flex flex-1 rounded-t-[var(--radius-card)] focus-visible:-outline-offset-4! focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:z-10 focus-visible:after:rounded-t-[var(--radius-card)] focus-visible:after:border-[3px] focus-visible:after:border-[var(--ui-focus)] ${compact ? "flex-row md:flex-col" : "flex-col"}`}
      >
        {/* Como la portada del sitio del negocio: franja con su color y logo redondo, sin fotos */}
        <div
          data-testid="business-cover"
          className={`relative flex shrink-0 items-center justify-center text-white ${compact ? "w-20 md:h-24 md:w-full" : "h-24"}`}
          style={{ backgroundImage: `linear-gradient(135deg, ${business.accent.main}, ${business.accent.to})` }}
        >
          <span className={`absolute left-3 top-3 items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-xs font-semibold ${compact ? "hidden md:flex" : "flex"}`}>
            <Icon name={rubroIcon(business.rubro)} className="h-4 w-4" />
            {business.rubro}
          </span>
          {/* Sin logo cargado: las iniciales del negocio, igual que en su sitio */}
          <span
            aria-hidden="true"
            data-testid="card-logo"
            className={`ui-serif-title flex items-center justify-center rounded-full border-4 border-white bg-[color-mix(in_srgb,var(--card-accent)_70%,black)] ${
              compact ? "h-14 w-14 text-2xl md:absolute md:-bottom-8 md:h-16 md:w-16" : "absolute -bottom-8 h-16 w-16 text-2xl"
            }`}
          >
            {initials(business.name)}
          </span>
        </div>

        <div className={`flex min-w-0 flex-1 flex-col ${compact ? "p-4 md:items-center md:px-5 md:pb-3 md:pt-11 md:text-center" : "items-center px-5 pb-3 pt-11 text-center"}`}>
          <div className={`flex flex-wrap items-center gap-2 ${compact ? "justify-between max-md:pr-12 md:justify-center" : "justify-center"}`}>
            <p className="ui-eyebrow text-xs">{business.city}</p>
            {distance && <span data-testid="distance" className="text-xs font-semibold">{distance}</span>}
            {business.example && <ExampleTag className="text-[var(--ui-muted)]" />}
            {featured && <span className="ui-featured">Destacado</span>}
          </div>

          <Heading className={`ui-serif-title mt-2 break-words ${compact ? "text-xl md:text-2xl" : "text-2xl"}`}>{business.name}</Heading>

          {rating && <RatingLine rating={rating} className="mt-1" />}

          <p className={`text-sm leading-6 text-[var(--ui-muted)] ${compact ? "mt-1 md:mb-5 md:mt-2" : "mb-5 mt-2"}`}>
            {business.category}
          </p>

          {promo && (
            <p data-testid="promo" className={`ui-promo mb-4 ${compact ? "max-md:mb-0 max-md:mt-2 max-md:self-start" : ""}`}>
              {promo.text}
            </p>
          )}

          <span
            // En la fila angosta del celular se ve como un link; en el resto, como botón.
            className={`ui-btn ui-btn-sm group-hover:brightness-110 ${
              compact
                ? "mt-2 self-start max-md:min-h-0 max-md:border-0 max-md:p-0 max-md:text-[var(--ui-accent)] md:mt-auto md:w-full md:bg-[color-mix(in_srgb,var(--card-accent)_70%,black)] md:text-white"
                : "mt-auto w-full bg-[color-mix(in_srgb,var(--card-accent)_70%,black)] text-white"
            }`}
          >
            Ver y reservar
          </span>
        </div>
      </Link>

      <FavoriteButton slug={business.slug} name={business.name} className="absolute right-2 top-2 z-20 md:right-3 md:top-3" />

      {/* Discreto: el botón principal de la tarjeta es uno solo */}
      <DirectionsLink
        business={business}
        className="flex min-h-11 items-center justify-center gap-1.5 rounded-b-[var(--radius-card)] text-sm text-[var(--ui-muted)] underline-offset-4 hover:underline focus-visible:-outline-offset-4!"
      />
    </div>
  );
}
