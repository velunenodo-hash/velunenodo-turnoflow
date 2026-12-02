"use client";

import { toggleFavorite, useFavorites } from "../../lib/favorites";

type FavoriteButtonProps = { slug: string; name: string; className?: string };

/* Corazón para guardar un negocio como favorito en este navegador. */
export default function FavoriteButton({ slug, name, className = "" }: FavoriteButtonProps) {
  const active = useFavorites().includes(slug);

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Favorito: ${name}`}
      title={active ? "Quitar de favoritos" : "Guardar en favoritos"}
      data-testid="favorite-button"
      onClick={() => toggleFavorite(slug)}
      className={`flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)] ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <path d="M12 20.5s-8-4.9-8-11A4.5 4.5 0 0112 7a4.5 4.5 0 018 2.5c0 6.1-8 11-8 11z" />
      </svg>
    </button>
  );
}
