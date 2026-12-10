"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { getAllServices, type Business } from "../../data/businesses";
import { toggleFavorite, useFavorites } from "../../lib/favorites";
import { LOCATION_ASKING, LOCATION_FAILED, formatDistance, useLocation } from "../../lib/location";
import { formatPrice } from "../../lib/format";
import { vibrate } from "../../lib/vibration";
import { buildWhatsAppLink } from "../../lib/whatsapp";
import { rubroIcon } from "./BusinessCard";
import type { FirstSlot } from "../../lib/openSlots";
import DirectionsLink from "./DirectionsLink";
import ExploreBooking from "./ExploreBooking";
import ExploreMusic from "./ExploreMusic";
import ExplorePhotos, { stepPhotos } from "./ExplorePhotos";
import ExploreReview from "./ExploreReview";
import BeforeAfterViewer from "./BeforeAfterViewer";
import type { BeforeAfterPairs } from "../../lib/beforeAfter";
import ExploreShare from "./ExploreShare";
import ExploreSlot from "./ExploreSlot";
import Heart from "./Heart";
import { ExampleTag } from "./ExampleNotice";
import Icon from "./Icon";
import ExploreStoryRing from "./ExploreStoryRing";
import StoryViewer from "./StoryViewer";
import { initials } from "../site/[slug]/initials";
import { useSeenStories } from "../../lib/seenStories";
import type { Stories } from "../../lib/stories";
import type { ExploreReviews } from "../../lib/exploreReviews";

type ExploreFeedProps = {
  /** Los negocios que se ven en la portada con los filtros activos, en ese orden */
  businesses: Business[];
  /** En cuál empieza (/explorar/<slug>) */
  initialIndex?: number;
  /** Kilómetros a cada negocio, con "Cerca tuyo" */
  distances: Map<string, number>;
  onClose: () => void;
  /** La lupa y el botón de filtros */
  filters: ReactNode;
  /** Cambia con los filtros: se vuelve a empezar desde arriba */
  listKey: string;
  /** Aviso corto mientras se calcula un filtro */
  notice: string;
  onClear: () => void;
  stories?: Stories;
  reviews?: ExploreReviews;
  pairs?: BeforeAfterPairs;
};

const HOLD_MS = 350;

const FOCUSABLE = "a[href], button:not([disabled]), input:not([tabindex='-1']), select";

/*
  Modo "Explorar": un negocio por pantalla, con la foto de borde a borde, que se desliza hacia arriba o abajo (scroll-snap,
  solo CSS) y, dentro de cada una, sus fotos se deslizan de costado. Se cierra con el botón o con
  Escape. Con "reducir movimiento", las flechas pasan de foto sin animación.
*/
export default function ExploreFeed({ businesses, initialIndex = 0, distances, onClose, filters, listKey, notice, onClear, stories = {}, reviews = {}, pairs = {} }: ExploreFeedProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const [active, setActive] = useState(initialIndex);
  const [shownKey, setShownKey] = useState(listKey);
  if (shownKey !== listKey) {
    setShownKey(listKey);
    setActive(0);
  }
  const lastKey = useRef(listKey);
  useLayoutEffect(() => {
    if (lastKey.current === listKey) return;
    lastKey.current = listKey;
    feedRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [listKey]);

  // Un toquecito al pasar de negocio (no al abrir).
  const felt = useRef(initialIndex);
  useEffect(() => {
    if (felt.current === active) return;
    felt.current = active;
    vibrate();
  }, [active]);

  // Antes de pintar: se salta al negocio del link, sin animación.
  const startRef = useRef(initialIndex);
  useLayoutEffect(() => {
    const feed = feedRef.current;
    if (feed && startRef.current) feed.scrollTop = startRef.current * feed.clientHeight;
  }, []);

  // La hoja de reserva: de qué negocio y, si vino de un horario, cuál.
  const [booking, setBooking] = useState<{ business: Business; preset?: FirstSlot } | null>(null);
  const bookRef = useRef<HTMLButtonElement>(null);
  // Después de reservar se vuelven a consultar los primeros horarios libres.
  const [version, setVersion] = useState(0);
  const closeBooking = () => {
    setBooking(null);
    // Primero se destraba lo de atrás (inert) y recién ahí vuelve el foco.
    requestAnimationFrame(() => bookRef.current?.focus());
  };

  // El visor de historias, de un negocio.
  const [watching, setWatching] = useState<Business | null>(null);
  const seen = useSeenStories();
  // Los trabajos de antes y después, de un negocio.
  const [comparing, setComparing] = useState<Business | null>(null);

  const location = useLocation();

  // Guardar con el corazón: botón de la barra o doble toque sobre la foto.
  const favorites = useFavorites();
  const [burst, setBurst] = useState<{ id: number; saved: boolean } | null>(null);
  const lastTap = useRef({ time: 0, slug: "" });
  const toggleSaved = (slug: string) => {
    vibrate();
    toggleFavorite(slug);
    setBurst((value) => ({ id: (value?.id ?? 0) + 1, saved: !favorites.includes(slug) }));
  };
  // Mantener apretado sobre la foto pausa: se quedan quietas las reseñas y el texto se corre para verla entera.
  const [held, setHeld] = useState(false);
  const hold = useRef({ timer: 0, x: 0, y: 0, done: false });
  const release = () => {
    window.clearTimeout(hold.current.timer);
    setHeld(false);
  };
  const onPress = (event: PointerEvent) => {
    release();
    hold.current.done = false;
    if (event.button !== 0 || (event.target as Element).closest("a, button")) return;
    hold.current.x = event.clientX;
    hold.current.y = event.clientY;
    hold.current.timer = window.setTimeout(() => {
      hold.current.done = true;
      setHeld(true);
    }, HOLD_MS);
  };
  // Si el dedo se mueve, está deslizando: no es una pausa.
  const onMove = (event: PointerEvent) => {
    if (Math.hypot(event.clientX - hold.current.x, event.clientY - hold.current.y) > 10) window.clearTimeout(hold.current.timer);
  };
  useEffect(() => () => window.clearTimeout(hold.current.timer), []);
  const onTap = (event: MouseEvent, slug: string) => {
    // Soltar después de una pausa no cuenta como toque.
    if (hold.current.done) {
      hold.current.done = false;
      return;
    }
    if ((event.target as Element).closest("a, button")) return;
    const double = lastTap.current.slug === slug && event.timeStamp - lastTap.current.time < 350;
    lastTap.current = double ? { time: 0, slug: "" } : { time: event.timeStamp, slug };
    if (double) toggleSaved(slug);
  };
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), 700);
    return () => window.clearTimeout(timer);
  }, [burst]);

  // Al abrir: el foco va al botón de cerrar, la página de atrás no se mueve, y al cerrar todo vuelve.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  // La tarjeta que ocupa casi toda la pantalla es la actual.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root: feed, threshold: 0.6 },
    );
    for (const slide of feed.children) observer.observe(slide);

    return () => observer.disconnect();
  }, [businesses]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }

    const covered = Boolean(booking || watching || comparing);
    const target = event.target as HTMLElement;

    // Flechas arriba y abajo: pasar de negocio.
    if (!covered && (event.key === "ArrowUp" || event.key === "ArrowDown") && !target.closest("input, select, textarea")) {
      const feed = feedRef.current;
      if (!feed || !businesses.length) return;
      event.preventDefault();
      const next = Math.min(businesses.length - 1, Math.max(0, active + (event.key === "ArrowDown" ? 1 : -1)));
      // Si el foco estaba dentro del negocio que se va, pasa a la lista (no queda fuera de la pantalla).
      if (feed.contains(target)) feed.focus({ preventScroll: true });
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      feed.scrollTo({ top: next * feed.clientHeight, behavior: still ? "instant" : "smooth" });
      return;
    }

    // Enter sobre la lista o las fotos abre la página del negocio que se está viendo.
    if (!covered && event.key === "Enter" && current && (target === feedRef.current || target.dataset.testid === "explore-photos")) {
      event.preventDefault();
      router.push(`/site/${current.slug}`);
      return;
    }

    // Flechas de costado: fotos del negocio que se está viendo.
    if (!covered && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      const track = feedRef.current?.children[active]?.querySelector<HTMLElement>("[data-testid=explore-photos]");
      if (track) {
        event.preventDefault();
        stepPhotos(track, event.key === "ArrowRight" ? 1 : -1);
      }
      return;
    }

    // Tab no se escapa a la portada que quedó atrás.
    if (event.key === "Tab") {
      const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => el.getClientRects().length > 0 && !el.closest("[inert]"));
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const current = businesses[active] ?? businesses[0];
  const isDemo = (business: Business) => Boolean(stories[business.slug]?.[0]?.id.startsWith("demo-"));
  const hasExample = (business: Business) => Boolean(business.example || isDemo(business) || reviews[business.slug]?.some((review) => "example" in review && review.example));
  // Se ven bajas, pero el lugar para el dedo es más alto (after).
  const small = "pointer-events-auto relative inline-flex min-h-10 min-w-11 items-center justify-center rounded-full border border-white/30 bg-black/45 px-3 text-xs font-semibold backdrop-blur-sm after:absolute after:inset-x-0 after:-inset-y-0.5";
  const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[color-mix(in_srgb,var(--explore-accent)_75%,transparent)] text-white";

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Explorar negocios"
      data-testid="explore"
      onKeyDown={handleKeyDown}
      className="theme-dark fixed inset-0 z-50 bg-black text-white"
    >
      {/* En compu, a los costados de la columna: la foto del negocio que se está viendo, desenfocada y oscurecida
          (sin foto, su color difuminado) */}
      <div
        aria-hidden="true"
        data-testid="explore-backdrop"
        className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block"
      >
        {current?.gallery[0]?.image ? (
          <div
            key={current.gallery[0].image}
            data-testid="explore-backdrop-photo"
            className="absolute -inset-16 scale-110 bg-cover bg-center opacity-60 blur-2xl motion-safe:animate-[ui-fade_0.5s_ease-out]"
            style={{ backgroundImage: `url("${current.gallery[0].image}")` }}
          />
        ) : (
          <div
            className="absolute inset-0 opacity-50 blur-3xl transition-colors duration-500"
            style={{ backgroundImage: `radial-gradient(circle at 20% 30%, ${current?.accent.main ?? "#000"}, transparent 60%), radial-gradient(circle at 80% 70%, ${current?.accent.to ?? "#000"}, transparent 60%)` }}
          />
        )}
      </div>
      {/* En compu, una columna angosta al centro y fondo oscuro a los costados */}
      <div data-testid="explore-column" inert={Boolean(booking || watching || comparing)} className="explore-tint relative mx-auto h-[100dvh] w-full max-w-[480px] overflow-hidden" style={{ "--explore-accent": current?.accent.main } as CSSProperties}>
        {/* Arriba, discretos sobre la foto: cuántos hay y cómo salir */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[25] flex items-center gap-2 whitespace-nowrap px-3 pt-[calc(0.5rem+env(safe-area-inset-top))]">
          <p
            role="status"
            data-testid="explore-position"
            className="rounded-full bg-black/55 px-3 py-1 text-xs font-semibold backdrop-blur-sm"
          >
            {businesses.length ? active + 1 : 0} de {businesses.length}
          </p>
          {filters}
          <button
            ref={closeRef}
            type="button"
            data-explore-close
            onClick={onClose}
            className="pointer-events-auto flex min-h-11 items-center rounded-full bg-black/55 px-3 text-xs font-semibold backdrop-blur-sm"
          >
            Cerrar
          </button>
        </div>


        {notice && (
          <p role="status" data-testid="explore-notice" className="absolute inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] z-20 rounded-2xl bg-black/80 px-4 py-3 text-sm">
            {notice}
          </p>
        )}

        {businesses.length === 0 && (
          <div data-testid="explore-empty" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-5 text-center">
            <h2 className="text-2xl font-bold">No encontramos nada con esos filtros</h2>
            <p className="text-sm">Probá con otra búsqueda o quitá algún filtro.</p>
            <button type="button" onClick={onClear} className="ui-btn ui-btn-primary">
              Limpiar
            </button>
          </div>
        )}

        {location.status !== "idle" && (
          <p role="status" data-testid="location-note" className="absolute inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] z-20 rounded-2xl bg-black/80 px-4 py-3 text-sm">
            {location.status === "failed" ? LOCATION_FAILED : LOCATION_ASKING}
          </p>
        )}

        {burst && (
          <div key={burst.id} data-testid="heart-burst" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center motion-reduce:hidden">
            <span className="animate-[ui-heart_0.7s_ease-out_forwards] text-white drop-shadow-lg">
              <Heart filled={burst.saved} className="h-28 w-28" />
            </span>
          </div>
        )}
        <p role="status" className="sr-only">
          {burst ? (burst.saved ? "Guardado" : "Quitado de guardados") : ""}
        </p>

        {/* Para lector de pantalla: qué negocio quedó en pantalla */}
        <p aria-live="polite" data-testid="explore-announce" className="sr-only">
          {current ? `${current.name}, ${current.rubro}, ${active + 1} de ${businesses.length}` : ""}
        </p>

        {/* Puntos de posición (decorativos: el número de arriba ya lo dice) */}
        <div aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5">
          {businesses.map((business, index) => (
            <span
              key={business.slug}
              className={`explore-dot block w-1 rounded-full shadow ${index === active ? "h-4 opacity-100" : "h-1.5 opacity-50"}`}
            />
          ))}
        </div>

        <div
          ref={feedRef}
          data-testid="explore-feed"
          tabIndex={0}
          aria-label="Negocios: deslizá o usá las flechas; Enter abre su página"
          role="region"
          className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
        >
          {businesses.map((business, index) => {
            const prices = getAllServices(business).map((service) => service.price);
            const price = prices.length ? Math.min(...prices) : null;
            const whatsapp = business.example ? null : buildWhatsAppLink(
              business.whatsapp ?? "",
              `Hola ${business.name}, vi su página y quiero hacer una consulta.`,
            );

            return (
              <article
                key={business.slug}
                data-index={index}
                data-testid="explore-slide"
                aria-label={business.name}
                onClick={(event) => onTap(event, business.slug)}
                onPointerDown={onPress}
                onPointerMove={onMove}
                onPointerUp={release}
                onPointerCancel={release}
                onPointerLeave={release}
                onContextMenu={(event) => {
                  if (hold.current.done) event.preventDefault();
                }}
                data-paused={held && index === active ? "" : undefined}
                className="group relative h-full touch-manipulation select-none [-webkit-touch-callout:none] snap-start snap-always overflow-hidden"
                style={{ backgroundImage: `linear-gradient(160deg, ${business.accent.main}, ${business.accent.to})`, "--slide-accent": business.accent.main } as CSSProperties}
              >
                <ExplorePhotos items={business.gallery} businessName={business.name} offset={index - active} />

                {/* Degradé oscuro desde abajo: el texto se lee sobre cualquier foto. Deja pasar el dedo. */}
                <div
                  data-testid="explore-info"
                  className="explore-shade group-data-paused:opacity-0 motion-safe:transition-opacity pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-12 [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]"
                >
                  <div className={`motion-safe:transition-transform motion-safe:duration-300 ${index === active ? "" : "motion-safe:translate-y-4"}`}>
                  {reviews[business.slug] && <ExploreReview reviews={reviews[business.slug]} active={index === active && !held && !booking && !watching && !comparing} />}
                  <div className="flex items-center gap-3">
                    {!stories[business.slug] && (
                      <span
                        aria-hidden="true"
                        data-testid="explore-logo"
                        className="ui-serif-title flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[var(--slide-accent)] text-base [text-shadow:none]"
                      >
                        {initials(business.name)}
                      </span>
                    )}
                    {stories[business.slug] && (
                      <button
                        type="button"
                        aria-label={`Ver historias de ${business.name}`}
                        onClick={() => setWatching(business)}
                        className="pointer-events-auto shrink-0 rounded-full"
                      >
                        <ExploreStoryRing business={business} unseen={stories[business.slug].some((story) => !seen.includes(story.id))} />
                      </button>
                    )}
                    <div className="min-w-0">
                      {/* Una sola etiqueta "Ejemplo" por pantalla: acá, junto al nombre */}
                      <div className="flex min-w-0 items-center gap-2">
                        <h2 className="ui-serif-title min-w-0 text-xl leading-tight break-words">{business.name}</h2>
                        {hasExample(business) && <ExampleTag className="shrink-0" />}
                      </div>
                      <p className="flex flex-wrap items-center gap-x-2 text-xs font-semibold">
                        <span className="flex items-center gap-1">
                          <Icon name={rubroIcon(business.rubro)} className="h-4 w-4" />
                          {business.rubro}
                        </span>
                        <span className="flex items-center gap-1">
                          <Icon name="pin" className="h-4 w-4" />
                          {business.zona ?? business.city}
                        </span>
                        {distances.has(business.slug) && <span data-testid="distance">{formatDistance(distances.get(business.slug)!)}</span>}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <ExploreSlot
                      business={business}
                      active={Math.abs(index - active) <= 1}
                      version={version}
                      onPick={(preset) => setBooking({ business, preset })}
                    />
                    {price !== null && (
                      <p data-testid="explore-price" className="text-xs font-bold">
                        Desde {formatPrice(price)}
                      </p>
                    )}
                  </div>

                  <div className="mr-3 mt-2 flex items-center gap-2">
                    <Link href={`/site/${business.slug}`} className={small}>
                      Ver su página
                    </Link>
                    {pairs[business.slug] && (
                      <button type="button" onClick={() => setComparing(business)} className={small}>
                        Antes y después
                      </button>
                    )}
                    {whatsapp && (
                      <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${business.name}`} className={`${small} w-11 px-0!`}>
                        <Icon name="chat" className="h-5 w-5" />
                      </a>
                    )}
                  </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Barra fija de abajo, para el negocio que se está viendo */}
        {current && (
          <div
            data-testid="explore-toolbar"
            className="absolute inset-x-0 bottom-0 explore-bar z-20 flex items-center gap-2 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2.5"
          >
            <button
              ref={bookRef}
              type="button"
              onClick={() => setBooking({ business: current })}
              className="ui-btn ui-btn-sm min-w-0 flex-1 border border-white/60 bg-[var(--explore-accent)] text-white hover:brightness-110"
            >
              Reservar
            </button>
            <DirectionsLink business={current} className={round} compact />
            <button
              type="button"
              data-testid="explore-save"
              aria-pressed={favorites.includes(current.slug)}
              aria-label={`Guardar ${current.name}`}
              onClick={() => toggleSaved(current.slug)}
              className={round}
            >
              <Heart filled={favorites.includes(current.slug)} />
            </button>
            <ExploreShare business={current} className={round} />
            <ExploreMusic businessTrack={current.music} nextTrack={businesses[active + 1]?.music} slideKey={current.slug} />
          </div>
        )}
      </div>

      {comparing && pairs[comparing.slug] && (
        <BeforeAfterViewer businessName={comparing.name} pairs={pairs[comparing.slug]} onClose={() => setComparing(null)} />
      )}

      {watching && stories[watching.slug] && (
        <StoryViewer businessName={isDemo(watching) ? `${watching.name} (Ejemplo)` : watching.name} stories={stories[watching.slug]} onClose={() => setWatching(null)} />
      )}

      {booking && <ExploreBooking business={booking.business} preset={booking.preset} onClose={closeBooking} onBooked={() => {
        vibrate();
        setVersion((value) => value + 1);
      }} />}
    </div>
  );
}
