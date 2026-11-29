"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Option = { slug: string; name: string; rubro: string };

export const DEMO_PASSWORD = "demo";

export default function SignInForm({ options, initialSlug }: { options: Option[]; initialSlug: string }) {
  const router = useRouter();
  const [slug, setSlug] = useState(initialSlug);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (password.trim().toLowerCase() !== DEMO_PASSWORD) {
      setError(`Clave incorrecta. En el modo demo la clave es "${DEMO_PASSWORD}".`);
      return;
    }

    router.push(`/dashboard/${slug}`);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <label className="block">
        <span className="text-sm font-semibold">Tu negocio</span>
        <select
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          className="mt-2 w-full rounded-2xl border border-[#e6dccd] bg-white px-4 py-3"
        >
          {options.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.name} · {option.rubro}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-semibold">Clave</span>
        <input
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError("");
          }}
          placeholder="Clave de ejemplo"
          className="mt-2 w-full rounded-2xl border border-[#e6dccd] bg-white px-4 py-3"
        />
      </label>

      <p className="text-sm text-[#6d6d6d]">
        Modo demo: la clave de ejemplo es <strong>{DEMO_PASSWORD}</strong>. Más adelante será un ingreso real con usuario.
      </p>

      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}

      <button type="submit" className="block w-full rounded-2xl bg-[#1f1f1f] px-6 py-4 text-center font-semibold text-white">
        Ingresar al panel
      </button>
    </form>
  );
}
