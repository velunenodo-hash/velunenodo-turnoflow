"use client";

import { useState, type FormEvent } from "react";
import { CODE_LENGTH, sendCode, verifyCode } from "../../lib/reviews";
import { MAX_EMAIL } from "../../lib/validation";

/* Ingreso sin contraseña: email y después el código que llega por correo. */
export default function ReviewerSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!sent && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Escribí un email válido.");
    if (sent && code.length !== CODE_LENGTH) return setError(`El código tiene ${CODE_LENGTH} números.`);
    setBusy(true);
    const result = sent ? await verifyCode(email, code) : await sendCode(email);
    setBusy(false);
    if (!result.ok) return setError(result.message);
    if (sent) onSignedIn();
    else setSent(true);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4" data-testid="reviewer-signin">
      {sent ? (
        <label className="block">
          <span className="text-sm font-semibold">Código que te llegó a {email.trim()}</span>
          <input
            key="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            // Se puede pegar el código con espacios o guiones: quedan solo los números.
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH));
              setError("");
            }}
            className="ui-field mt-2 tracking-[0.3em]"
          />
          <span className="mt-1 block text-sm text-[var(--ui-muted)]">Son {CODE_LENGTH} números. Vence en una hora.</span>
        </label>
      ) : (
        <label className="block">
          <span className="text-sm font-semibold">Tu email</span>
          <input
            key="email"
            type="email"
            name="email"
            autoComplete="email"
            maxLength={MAX_EMAIL}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
            className="ui-field mt-2"
          />
          <span className="mt-1 block text-sm text-[var(--ui-muted)]">
            Te mandamos un código para entrar, sin contraseña. Tu email no se muestra.
          </span>
        </label>
      )}

      {error && (
        <p role="alert" data-testid="signin-error" className="font-semibold">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="ui-btn ui-btn-primary w-full disabled:opacity-60">
        {busy ? "Un momento..." : sent ? "Entrar" : "Enviarme el código"}
      </button>
      {sent && (
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setCode("");
            setError("");
          }}
          className="ui-btn ui-btn-outline w-full"
        >
          Cambiar el email o pedir otro código
        </button>
      )}
    </form>
  );
}
