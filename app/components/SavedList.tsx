"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Business } from "../../data/businesses";
import { toggleFavorite, useFavorites } from "../../lib/favorites";
import type { FirstSlot } from "../../lib/openSlots";
import ExploreBooking from "./ExploreBooking";
import { ExampleTag } from "./ExampleNotice";
import FirstSlotButton from "./FirstSlotButton";
import Heart from "./Heart";
import StoryRing from "./StoryRing";
import StoryViewer from "./StoryViewer";
import { useSeenStories } from "../../lib/seenStories";
import type { Stories } from "../../lib/stories";

// Los negocios guardados con el corazón. Hoy viven en el navegador (lib/favorites.ts); para pasarlos
// a la cuenta del cliente alcanza con cambiar de dónde salen esos slugs.
export default function SavedList({ businesses, stories = {} }: { businesses: Business[]; stories?: Stories }) {
  const saved = useFavorites().flatMap((slug) => businesses.filter((item) => item.slug === slug));
  const [booking, setBooking] = useState<{ business: Business; preset?: FirstSlot } | null>(null);
  const [version, setVersion] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  const [watching, setWatching] = useState<Business | null>(null);
  const seen = useSeenStories();
  const unseen = (business: Business) => stories[business.slug].some((story) => !seen.includes(story.id));
  // Primero los que tienen algo sin ver.
  const withStories = saved.filter((item) => stories[item.slug]).sort((a, b) => Number(unseen(b)) - Number(unseen(a)));

  const open = (business: Business, preset?: FirstSlot) => {
    opener.current = document.activeElement as HTMLElement | null;
    setBooking({ business, preset });
  };
  const close = () => {
    setBooking(null);
    requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <>
      <div inert={Boolean(booking || watching)}>
        <section aria-labelledby="historias" data-testid="saved-stories" className="mt-6">
          <h2 id="historias" className="text-xl font-bold">
            Historias de tus guardados
          </h2>
          {withStories.length === 0 ? (
            <p className="ui-card mt-3 p-4 text-sm text-[var(--ui-muted)]">Acá vas a ver lo nuevo de los negocios que guardaste</p>
          ) : (
            <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {withStories.map((business) => (
                <li key={business.slug} className="shrink-0">
                  <button
                    type="button"
                    aria-label={`Ver historias de ${business.name}${unseen(business) ? " (sin ver)" : ""}`}
                    onClick={() => setWatching(business)}
                    className="flex w-20 flex-col items-center gap-1 rounded-xl p-1"
                  >
                    <StoryRing business={business} unseen={unseen(business)} />
                    <span className="w-full text-center text-xs leading-tight [overflow-wrap:anywhere]">{business.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="lista-guardados" className="mt-8">
          <h2 id="lista-guardados" className="text-xl font-bold">
            Negocios guardados
          </h2>

          {saved.length === 0 ? (
            <div className="ui-card mt-3 p-6 text-center">
              <p className="text-lg font-bold">Acá van tus lugares preferidos</p>
              <p className="mt-2">Todavía no guardaste ningún negocio. Tocá el corazón en los que te gusten.</p>
              <Link href="/explorar" className="ui-btn ui-btn-primary mt-4">
                Explorar negocios
              </Link>
            </div>
          ) : (
            <ul className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {saved.map((business) => (
                <li key={business.slug} data-testid="saved-business" className="ui-card flex flex-col overflow-hidden">
                  <div className="relative h-40" style={{ backgroundImage: `linear-gradient(135deg, ${business.accent.main}, ${business.accent.to})` }}>
                    <Image src={business.heroImage} alt="" fill sizes="(max-width: 767px) 100vw, 380px" className="object-cover" />
                    <button
                      type="button"
                      aria-label={`Quitar de guardados: ${business.name}`}
                      onClick={() => toggleFavorite(business.slug)}
                      className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white"
                    >
                      <Heart filled />
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h3 className="text-lg font-bold">
                      <Link href={`/site/${business.slug}`} className="inline-flex min-h-11 items-center">
                        {business.name}
                      </Link>
                    </h3>
                    <p className="text-sm text-[var(--ui-muted)]">
                      {business.rubro} · {business.zona ?? business.city}
                    </p>
                    {business.example && <ExampleTag className="text-[var(--ui-muted)]" />}
                    <FirstSlotButton business={business} active version={version} onPick={(preset) => open(business, preset)} className="w-fit" />
                    <button type="button" onClick={() => open(business)} className="ui-btn ui-btn-primary ui-btn-sm mt-auto w-full">
                      Reservar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {watching && <StoryViewer businessName={watching.name} stories={stories[watching.slug]} onClose={() => setWatching(null)} />}

      {booking && (
        <ExploreBooking business={booking.business} preset={booking.preset} onClose={close} onBooked={() => setVersion((value) => value + 1)} />
      )}
    </>
  );
}
