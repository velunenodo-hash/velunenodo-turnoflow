"use client";

/* eslint-disable @next/next/no-img-element -- dibujos .svg propios y fotos ya achicadas */
import { useEffect, useState, type FormEvent } from "react";
import { ExampleTag } from "../../components/ExampleNotice";
import ReviewerSignIn from "../../components/ReviewerSignIn";
import { getBusinessBySlug } from "../../../data/businesses";
import { avatarParaCada, colorDeNombre, type Avatar } from "../../../lib/avatares";
import { resenasDeEjemplo } from "../../../lib/demo";
import { businessDbId } from "../../../lib/dbIds";
import { readPref, writePref } from "../../../lib/panelPrefs";
import { fechaDeResena } from "../../../lib/fechaDeResena";
import { formatAverage } from "../../../lib/ratings";
import {
  getBusinessReviews,
  MAX_REASON,
  MIN_REASON,
  reportReview,
  reviewerEmail,
  type BusinessReviews,
  type Review,
} from "../../../lib/reviews";

const STEP = 2;

// "hace 3 días" o "12/11/2026", con la fecha completa al pasar el dedo y para lectores de pantalla.
function ReviewDate({ createdAt }: { createdAt: string }) {
  const { texto, dia, completa } = fechaDeResena(createdAt);
  if (!texto) return null;
  return <time data-testid="review-date" dateTime={dia} title={completa}>{texto}</time>;
}
// Con menos reseñas que esto: versión compacta, sin barras ni orden.
const MIN_FOR_SUMMARY = 3;
const SORTS = [
  { key: "recent", label: "Más recientes" },
  { key: "best", label: "Mejor puntuadas" },
] as const;
const reportedKey = (id: number) => `tf-resena-reportada-${id}`;

const Stars = ({ rating }: { rating: number }) => (
  <p className="text-base leading-none text-[var(--ui-accent)]">
    <span aria-hidden="true">{"★".repeat(rating) + "☆".repeat(5 - rating)}</span>
    <span className="sr-only">{rating} de 5</span>
  </p>
);

const letters = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0] ?? "").join("").toLocaleUpperCase("es-AR");

/*
  Círculo de la persona que opinó. Con foto (`fotoUrl`, todavía no se pide), con avatar ilustrado (reseñas de
  ejemplo) o, si no hay nada, con sus iniciales sobre un color que sale del nombre.
*/
export function ReviewAvatar({ name, fotoUrl, avatar }: { name: string; fotoUrl?: string | null; avatar?: Avatar }) {
  const image = fotoUrl ? { src: fotoUrl, alt: `Foto de ${name}` } : avatar ? { src: avatar.src, alt: avatar.alt } : null;

  return (
    <span
      data-testid="review-avatar"
      data-kind={fotoUrl ? "foto" : avatar ? "avatar" : "iniciales"}
      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold text-white"
      style={{ backgroundColor: colorDeNombre(name) }}
    >
      {image ? <img src={image.src} alt={image.alt} width={40} height={40} loading="lazy" className="h-full w-full object-cover" /> : <span aria-hidden="true">{letters(name)}</span>}
    </span>
  );
}

// "Reportar": pide ingresar con email (si hace falta) y un motivo.
function Report({ review }: { review: Review }) {
  const [step, setStep] = useState<"closed" | "loading" | "signin" | "reason" | "done">("closed");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function open() {
    if (readPref(reportedKey(review.id)) !== null) return setStep("done");
    setStep("loading");
    setStep((await reviewerEmail()) ? "reason" : "signin");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (reason.trim().length < MIN_REASON) return setError(`Contanos el motivo (al menos ${MIN_REASON} letras).`);
    setBusy(true);
    const result = await reportReview(review.id, reason);
    setBusy(false);
    if (!result.ok) return setError(result.message);
    writePref(reportedKey(review.id), "si");
    setStep("done");
  }

  if (step === "done") {
    return (
      <p role="status" className="mt-3 text-sm font-semibold">
        Gracias, recibimos tu reporte. Lo vamos a revisar.
      </p>
    );
  }

  if (step === "closed" || step === "loading") {
    return (
      <button
        type="button"
        onClick={open}
        disabled={step === "loading"}
        aria-label={`Reportar la reseña de ${review.displayName}`}
        className="mt-2 min-h-11 self-start text-sm text-[var(--ui-muted)] underline"
      >
        Reportar
      </button>
    );
  }

  return (
    <div data-testid="review-report" className="mt-3 border-t border-[var(--ui-border)] pt-3">
      {step === "signin" ? (
        <>
          <p className="mb-3 text-sm font-semibold">Para reportar hay que ingresar.</p>
          <ReviewerSignIn onSignedIn={() => setStep("reason")} />
        </>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-sm font-semibold">¿Por qué la reportás?</span>
            <textarea
              rows={3}
              maxLength={MAX_REASON}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
              className="ui-field mt-2"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-semibold">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="ui-btn ui-btn-primary ui-btn-sm w-full disabled:opacity-60">
            {busy ? "Enviando..." : "Enviar reporte"}
          </button>
        </form>
      )}
      <button type="button" onClick={() => setStep("closed")} className="ui-btn ui-btn-outline ui-btn-sm mt-3 w-full">
        Cancelar
      </button>
    </div>
  );
}

// Cuántas reseñas hay de cada puntaje, de 5 a 1.
function Bars({ reviews }: { reviews: Review[] }) {
  return (
    <ul data-testid="reviews-bars" aria-label="Reseñas por cantidad de estrellas" className="w-full max-w-sm space-y-1">
      {[5, 4, 3, 2, 1].map((stars) => {
        const count = reviews.filter((review) => review.rating === stars).length;
        return (
          <li key={stars} className="flex items-center gap-3 text-sm">
            <span className="w-8 shrink-0">
              <span aria-hidden="true">{stars} ★</span>
              <span className="sr-only">{stars} estrellas:</span>
            </span>
            <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--ui-border)]">
              <span className="block h-full rounded-full bg-[var(--ui-accent)]" style={{ width: `${(count / reviews.length) * 100}%` }} />
            </span>
            <span className="w-6 shrink-0 text-right text-[var(--ui-muted)]">{count}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* Opiniones del negocio. Si la base no responde, la sección no aparece. */
export default function Reviews({ slug }: { slug: string }) {
  const [data, setData] = useState<BusinessReviews | null>(null);
  const [limit, setLimit] = useState(STEP);
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("recent");

  useEffect(() => {
    let alive = true;
    const id = businessDbId(slug);
    if (id !== undefined) getBusinessReviews(id).then((result) => alive && setData(result));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (!data) return null;
  // Sin ninguna reseña real, un negocio de muestra enseña las ficticias (no se mezclan).
  const business = getBusinessBySlug(slug);
  const examples = data.reviews.length === 0 && !data.rating && business ? resenasDeEjemplo(business) : [];
  const demo = examples.length > 0;
  const reviews = demo ? examples : data.reviews;
  const rating = demo
    ? { average: examples.reduce((sum, review) => sum + review.rating, 0) / examples.length, total: examples.length }
    : data.rating;
  const full = reviews.length >= MIN_FOR_SUMMARY;
  // La lista ya llega de la más nueva a la más vieja: el orden por puntaje respeta eso en los empates.
  const sorted = sort === "best" ? [...reviews].sort((a, b) => b.rating - a.rating) : reviews;
  const shown = sorted.slice(0, limit);
  // Reseñas de ejemplo: un avatar ilustrado distinto para cada una (siempre el mismo para el mismo nombre).
  const avatars = demo ? avatarParaCada(reviews.map((review) => review.displayName)) : [];
  const avatarOf = (review: Review) => avatars[reviews.indexOf(review)];

  return (
    <section aria-labelledby="opiniones" data-testid="reviews">
      <h2 id="opiniones" className="sr-only">
        Reseñas
      </h2>

      {rating ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-10">
          <p data-testid="reviews-average" className="shrink-0">
            <span aria-hidden="true" className="ui-serif-title block text-5xl">
              {formatAverage(rating.average)}
            </span>
            <span aria-hidden="true" data-testid="reviews-stars" className="block text-xl text-[var(--ui-accent)]">
              {"★".repeat(Math.round(rating.average)) + "☆".repeat(5 - Math.round(rating.average))}
            </span>
            <span className="sr-only">{formatAverage(rating.average)} de 5 · </span>
            <span className="block font-semibold">
              {rating.total} reseñas{demo && " de ejemplo"}
            </span>
          </p>
          {full && (
            <div className="w-full max-w-sm">
              <Bars reviews={reviews} />
              {rating.total > reviews.length && (
                <p className="mt-2 text-sm text-[var(--ui-muted)]">Barras y orden según las últimas {reviews.length} reseñas.</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="text-[var(--ui-muted)]">{reviews.length ? "Primeras opiniones" : "Todavía sin reseñas"}</p>
      )}

      {full && (
        <div role="group" aria-label="Ordenar reseñas" className="mt-4 flex flex-wrap gap-2">
          {SORTS.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={sort === option.key}
              onClick={() => {
                setSort(option.key);
                setLimit(STEP);
              }}
              className={`ui-btn ui-btn-sm ${sort === option.key ? "ui-btn-primary" : "ui-btn-outline"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 && (
        <ul className="mt-4 grid gap-3">
          {shown.map((review) => (
            <li key={review.id} data-testid="review" className="ui-card flex min-w-0 flex-col break-words p-4">
              {demo && <ExampleTag className="mb-2 self-start" />}
              <div className="flex items-center gap-3">
                <ReviewAvatar name={review.displayName} fotoUrl={review.fotoUrl} avatar={avatarOf(review)} />
                <div className="min-w-0">
                  <p className="font-bold">{review.displayName}</p>
                  <Stars rating={review.rating} />
                </div>
              </div>
              <p className="mt-1 text-sm text-[var(--ui-muted)]">
                <ReviewDate createdAt={review.createdAt} />
                {review.serviceName && ` · ${review.serviceName}`}
              </p>
              {review.comment && <p className="mt-3 leading-7">{review.comment}</p>}
              {review.reply && (
                <div data-testid="review-reply" className="mt-3 rounded-2xl bg-[var(--biz-accent-soft)] p-4">
                  <p className="text-sm font-bold">Respuesta del negocio</p>
                  <p className="mt-1 text-sm leading-6">{review.reply}</p>
                </div>
              )}
              {!demo && <Report review={review} />}
            </li>
          ))}
        </ul>
      )}

      {reviews.length > limit && (
        <button type="button" onClick={() => setLimit(limit + STEP)} className="ui-btn ui-btn-outline mt-6 w-full sm:w-auto">
          Ver más
        </button>
      )}
    </section>
  );
}
