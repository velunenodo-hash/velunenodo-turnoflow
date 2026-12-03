"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signInOwner } from "../../lib/auth";
import { MAX_EMAIL, MAX_PASSWORD } from "../../lib/validation";

export default function SignInForm({ initialSlug }: { initialSlug?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Completá tu email y tu clave.");
      return;
    }

    setLoading(true);
    const result = await signInOwner(email, password);

    if (!result.ok) {
      setError(result.message);
      setLoading(false);
      return;
    }

    // Si venía de un negocio puntual y es suyo, va a ese; si no, al primero que tenga.
    const slug = initialSlug && result.slugs.includes(initialSlug) ? initialSlug : result.slugs[0];
    router.push(`/dashboard/${slug}`);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <label className="block">
        <span className="text-sm font-semibold">Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          maxLength={MAX_EMAIL}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
          }}
          className="mt-2 w-full rounded-2xl border border-[var(--neutral-field-border)] bg-white px-4 py-3"
        />
      </label>

      <label className="block">
        <span className="text-sm font-semibold">Clave</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          maxLength={MAX_PASSWORD}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError("");
          }}
          className="mt-2 w-full rounded-2xl border border-[var(--neutral-field-border)] bg-white px-4 py-3"
        />
      </label>

      {error && <p data-testid="signin-error" className="text-sm font-semibold text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="block w-full rounded-2xl bg-[var(--biz-text)] px-6 py-4 text-center font-semibold text-[var(--biz-bg)] disabled:opacity-60"
      >
        {loading ? "Ingresando..." : "Ingresar al panel"}
      </button>
    </form>
  );
}
