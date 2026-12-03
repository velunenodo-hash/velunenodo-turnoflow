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

// Los negocios guardados con el corazón. Hoy viven en el navegador (lib/favorites.ts); para pasarlos
// a la cuenta del cliente alcanza con cambiar de dónde salen esos slugs.
export default function SavedList({ businesses }: { businesses: Business[] }) {
  const saved = useFavorites().flatMap((slug) => businesses.filter((item) => item.slug === slug));
  const [booking, setBooking] = useState<{ business: Business; preset?: FirstSlot } | null>(null);
  const [version, setVersion] = useState(0);
  const opener = useRef<HTMLElement | null>(null);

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
      <div inert={Boolean(booking)}>
        <section aria-labelledby="historias" data-testid="saved-stories" className="mt-6">
          <h2 id="historias" className="text-xl font-bold">
            Historias de tus guardados
          </h2>
          <p className="ui-card mt-3 p-4 text-sm text-[var(--ui-muted)]">Acá vas a ver lo nuevo de los negocios que guardaste</p>
        </section>

        <section aria-labelledby="lista-guardados" className="mt-8">
          <h2 id="lista-guardados" className="text-xl font-bold">
            Negocios guardados
          </h2>

          {saved.length === 0 ? (
            <div className="ui-card mt-3 p-6 text-center">
              <p>Todavía no guardaste ningún negocio. Tocá el corazón en los que te gusten.</p>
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

      {booking && (
        <ExploreBooking business={booking.business} preset={booking.preset} onClose={close} onBooked={() => setVersion((value) => value + 1)} />
      )}
    </>
  );
}
