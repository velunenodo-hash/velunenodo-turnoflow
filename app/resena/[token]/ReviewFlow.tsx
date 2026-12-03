"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import ReviewerSignIn from "../../components/ReviewerSignIn";
import { bookingMemoryKey, readPref, writePref } from "../../../lib/panelPrefs";
import { createReview, MAX_COMMENT, reviewerEmail, shortName, type CreateReviewResult } from "../../../lib/reviews";

type Step = "loading" | "signin" | "form" | "ok" | "already" | "expired" | "not-allowed";

const RESULTS: Record<"ok" | "already" | "expired" | "not-allowed", { title: string; text: string }> = {
  ok: { title: "¡Gracias por tu reseña!", text: "Ya está publicada en la página del negocio." },
  already: { title: "Ya enviaste tu reseña", text: "Cada turno admite una sola reseña." },
  expired: { title: "El link venció", text: "El link para reseñar dura 30 días desde el turno." },
  "not-allowed": {
    title: "Este turno no se puede reseñar",
    text: "Puede que el turno todavía no haya pasado, que se haya cancelado, que el link tenga más de 30 días o que esté mal copiado.",
  },
};

// Nombre con el que reservó en este navegador, si pidió recordarlo.
function rememberedName(): string {
  try {
    const data = JSON.parse(readPref(bookingMemoryKey) ?? "null");
    return typeof data?.customer === "string" ? shortName(data.customer) : "";
  } catch {
    return "";
  }
}

export default function ReviewFlow({ token }: { token: string }) {
  const sentKey = `tf-resena-enviada-${token}`;
  const [step, setStep] = useState<Step>("loading");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const done = readPref(sentKey) !== null;
      const email = done ? null : await reviewerEmail();
      if (!alive) return;
      setName(rememberedName());
      setStep(done ? "already" : email ? "form" : "signin");
    })();
    return () => {
      alive = false;
    };
  }, [sentKey]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!rating) return setError("Elegí de 1 a 5 estrellas.");
    setSaving(true);
    const result: CreateReviewResult = await createReview(token, rating, comment);
    setSaving(false);
    if (result.status === "error") return setError(result.message);
    if (result.status === "session") return setStep("signin");
    if (result.status === "ok" || result.status === "already") writePref(sentKey, "si");
    setStep(result.status);
  }

  if (step === "loading") return <p className="mt-8 text-[var(--ui-muted)]">Cargando...</p>;

  if (step === "signin") {
    return (
      <div className="ui-card mt-8 p-6">
        <ReviewerSignIn onSignedIn={() => setStep("form")} />
      </div>
    );
  }

  if (step !== "form") {
    return (
      <div role="status" data-testid="review-result" className="ui-card mt-8 p-6">
        <h2 className="text-2xl font-bold">{RESULTS[step].title}</h2>
        <p className="mt-2 text-[var(--ui-muted)]">{RESULTS[step].text}</p>
        <Link href="/" className="ui-btn ui-btn-outline mt-5">
          Ver negocios
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="ui-card mt-8 space-y-5 p-6" data-testid="review-form">
      <fieldset>
        <legend className="text-sm font-semibold">Tu calificación</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => {
                  setRating(value);
                  setError("");
                }}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <span
                aria-hidden="true"
                className="flex h-12 w-12 items-center justify-center rounded-xl text-4xl leading-none peer-focus-visible:outline peer-focus-visible:outline-2"
              >
                {value <= rating ? "★" : "☆"}
              </span>
              <span className="sr-only">{value === 1 ? "1 estrella" : `${value} estrellas`}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="text-sm font-semibold">Comentario (opcional)</span>
        <textarea
          name="comment"
          rows={4}
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className="ui-field mt-2"
        />
        <span className="mt-1 block text-sm text-[var(--ui-muted)]">
          {comment.length} de {MAX_COMMENT}
        </span>
      </label>

      <p data-testid="review-name" className="text-sm text-[var(--ui-muted)]">
        {name
          ? `Tu reseña se publica con el nombre con el que reservaste, así: ${name}`
          : "Tu reseña se publica con tu nombre y la inicial del apellido con los que reservaste (por ejemplo, Camila P.)."}
      </p>

      {error && (
        <p role="alert" data-testid="review-error" className="font-semibold">
          {error}
        </p>
      )}

      <button type="submit" disabled={saving} className="ui-btn ui-btn-primary w-full disabled:opacity-60">
        {saving ? "Publicando..." : "Publicar reseña"}
      </button>
    </form>
  );
}
