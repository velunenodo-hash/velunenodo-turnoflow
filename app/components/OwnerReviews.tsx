"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getOwnerReviews,
  MAX_REASON,
  MAX_REPLY,
  MIN_REASON,
  replyToReview,
  reportReviewAsOwner,
  type Review,
} from "../../lib/reviews";
import { fechaDeResena } from "../../lib/fechaDeResena";

/*
  Sección "Reseñas" del panel (docs/resenas.md): el negocio lee, responde y reporta.
  A propósito no hay forma de borrar, editar ni ocultar una reseña.
*/
export default function OwnerReviews({ businessId, examples }: { businessId: number; examples?: Review[] }) {
  // undefined: cargando. null: no se pudieron leer.
  const [reviews, setReviews] = useState<Review[] | null | undefined>(examples);
  const [onlyPending, setOnlyPending] = useState(false);

  // Con reseñas de ejemplo no se consulta ni se guarda nada.
  const isExample = examples !== undefined;
  const load = useCallback(() => {
    if (isExample) return;
    void getOwnerReviews(businessId).then(setReviews);
  }, [businessId, isExample]);

  useEffect(load, [load]);

  const pending = reviews?.filter((review) => !review.reply).length ?? 0;
  const visible = reviews?.filter((review) => !onlyPending || !review.reply) ?? [];

  return (
    <section data-testid="owner-reviews" aria-labelledby="owner-reviews-title" className="panel-card mt-6 min-w-0 p-4 sm:mt-8 sm:p-6">
      <h2 id="owner-reviews-title" className="panel-title">Reseñas</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Podés responder y reportar. No se pueden borrar ni editar, y no se piden a cambio de nada.
        {isExample && " Estas son de ejemplo: lo que escribas no se guarda."}
      </p>

      {reviews === undefined ? (
        <p role="status" className="mt-4 text-sm text-[var(--ui-muted)]">Cargando reseñas...</p>
      ) : reviews === null ? (
        <div className="panel-empty mt-4">
          <p className="font-semibold text-[var(--ui-text)]">No pudimos leer las reseñas</p>
          <button type="button" onClick={() => { setReviews(undefined); load(); }} className="ui-btn ui-btn-sm ui-btn-outline mt-4">
            Reintentar
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="panel-empty mt-4">
          <p className="font-semibold text-[var(--ui-text)]">Todavía no tenés reseñas</p>
          <p className="mt-1 text-sm">Después de un turno podés mandar el link desde la pestaña “Hoy”.</p>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Filtrar reseñas" className="theme-panel mt-4 flex flex-wrap gap-2">
            {[
              { value: false, label: `Todas (${reviews.length})` },
              { value: true, label: `Sin responder (${pending})` },
            ].map((filter) => (
              <button
                key={filter.label}
                type="button"
                aria-pressed={onlyPending === filter.value}
                onClick={() => setOnlyPending(filter.value)}
                className={`min-h-11 rounded-full border px-4 py-2 text-sm ${
                  onlyPending === filter.value ? "panel-filter-selected font-semibold" : "border-[var(--ui-border)] text-[var(--ui-muted)]"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="panel-empty mt-4">Respondiste todas las reseñas.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((review) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  isExample={isExample}
                  onReplied={(reply) => setReviews((list) => list?.map((item) => (item.id === review.id ? { ...item, reply } : item)))}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function ReviewItem({ review, isExample, onReplied }: { review: Review; isExample: boolean; onReplied: (reply: string) => void }) {
  const [form, setForm] = useState<"reply" | "report" | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const isReply = form === "reply";
  const max = isReply ? MAX_REPLY : MAX_REASON;
  const valid = text.trim().length >= (isReply ? 1 : MIN_REASON);

  function open(next: "reply" | "report") {
    setForm(form === next ? null : next);
    setText(next === "reply" ? review.reply ?? "" : "");
    setError("");
    setDone("");
  }

  async function send() {
    setError("");
    if (isExample) {
      if (isReply) onReplied(text.trim());
      setDone("Es un ejemplo: no se guarda ni se publica.");
      setForm(null);
      return;
    }
    setBusy(true);
    const result = isReply ? await replyToReview(review.id, text) : await reportReviewAsOwner(review.id, text);
    setBusy(false);
    if (!result.ok) return setError(result.message);
    if (isReply) onReplied(text.trim());
    setDone(isReply ? "Respuesta publicada." : "Reporte enviado. Lo revisa la plataforma.");
    setForm(null);
  }

  return (
    <li data-testid="owner-review" className="panel-item min-w-0 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="min-w-0 break-words font-semibold">{review.displayName}</p>
        <p className="text-sm text-[var(--ui-muted)]">
          <time data-testid="review-date" dateTime={fechaDeResena(review.createdAt).dia} title={fechaDeResena(review.createdAt).completa}>
            {fechaDeResena(review.createdAt).texto}
          </time>
        </p>
      </div>
      <p aria-label={`${review.rating} de 5 estrellas`} role="img" className="text-lg text-amber-300">
        {"★".repeat(review.rating)}
        <span className="text-[var(--ui-muted)]">{"☆".repeat(5 - review.rating)}</span>
      </p>
      {review.serviceName && <p className="text-sm text-[var(--ui-muted)]">{review.serviceName}</p>}
      {review.comment && <p className="mt-1 break-words">{review.comment}</p>}
      {review.reply && (
        <p className="mt-2 break-words border-l-2 border-[var(--ui-border-strong)] pl-3 text-sm">
          <span className="font-semibold">Tu respuesta:</span> {review.reply}
        </p>
      )}

      <div className="theme-panel mt-3 flex flex-wrap gap-2">
        <button type="button" aria-expanded={form === "reply"} onClick={() => open("reply")} className="ui-btn ui-btn-sm panel-btn-accent">
          {review.reply ? "Cambiar respuesta" : "Responder"}
        </button>
        <button type="button" aria-expanded={form === "report"} onClick={() => open("report")} className="ui-btn ui-btn-sm ui-btn-outline">
          Reportar
        </button>
      </div>

      {form && (
        <div className="mt-3">
          <label className="block text-sm font-semibold">
            {isReply ? "Tu respuesta (la ve cualquiera)" : "Motivo del reporte"}
            <textarea
              value={text}
              maxLength={max}
              rows={3}
              onChange={(event) => setText(event.target.value)}
              className="ui-field panel-field mt-1"
            />
          </label>
          <p className="mt-1 text-xs text-[var(--ui-muted)]">{text.length} de {max}</p>
          {isReply && valid && (
            <p data-testid="reply-preview" className="mt-2 break-words rounded-xl bg-black/25 p-3 text-sm">
              <span className="block font-semibold">Así se va a ver:</span>
              {text.trim()}
            </p>
          )}
          <button
            type="button"
            onClick={send}
            disabled={busy || !valid}
            className="ui-btn ui-btn-sm ui-btn-primary mt-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Enviando..." : isReply ? "Publicar respuesta" : "Enviar reporte"}
          </button>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error}</p>}
      {done && <p role="status" className="mt-2 text-sm text-emerald-300">{done}</p>}
    </li>
  );
}
