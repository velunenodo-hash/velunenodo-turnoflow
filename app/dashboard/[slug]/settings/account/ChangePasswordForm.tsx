"use client";

import { useState, type FormEvent } from "react";
import { changeOwnerPassword, MIN_PASSWORD_LENGTH } from "../../../../../lib/auth";
import { isSupabaseConfigured } from "../../../../../lib/supabase";
import { Spinner } from "../../../../components/Loading";

const INPUT = "ui-field panel-field mt-2 w-full";

export default function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  // En modo ejemplo (sin Supabase) no hay cuentas.
  if (!isSupabaseConfigured) {
    return (
      <p data-testid="password-unavailable" className="panel-card border-amber-300/40 bg-amber-300/10 p-4 text-amber-200">
        Modo ejemplo: sin base de datos no hay cuentas, así que no se puede cambiar la clave.
      </p>
    );
  }

  const fieldProps = (name: string) =>
    error && errorField === name ? { "aria-invalid": true, "aria-describedby": "password-error" } : {};

  function edit(setValue: (value: string) => void, value: string) {
    setValue(value);
    setError("");
    setDone(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // Muestra el aviso y lleva el foco al campo que hay que corregir.
    const fail = (message: string, field: string) => {
      setError(message);
      setErrorField(field);
      form.querySelector<HTMLInputElement>(`input[name="${field}"]`)?.focus();
    };
    setError("");
    setDone(false);

    if (!current) {
      fail("Escribí tu clave actual.", "current-password");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      fail(`La clave tiene que tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`, "new-password");
      return;
    }
    if (password !== repeat) {
      fail("Las dos claves no coinciden.", "repeat-password");
      return;
    }

    setSaving(true);
    const result = await changeOwnerPassword(current, password);
    setSaving(false);

    if (!result.ok) {
      fail(result.message, /actual/i.test(result.message) ? "current-password" : "new-password");
      return;
    }

    setCurrent("");
    setPassword("");
    setRepeat("");
    setDone(true);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="panel-card space-y-4 p-5 sm:p-6">
      <label className="block">
        <span className="text-sm font-semibold">Clave actual</span>
        <input
          type="password"
          name="current-password"
          {...fieldProps("current-password")}
          autoComplete="current-password"
          value={current}
          onChange={(event) => edit(setCurrent, event.target.value)}
          className={INPUT}
        />
      </label>

      <label className="block">
        <span className="text-sm font-semibold">Nueva clave</span>
        <input
          type="password"
          name="new-password"
          {...fieldProps("new-password")}
          autoComplete="new-password"
          value={password}
          onChange={(event) => edit(setPassword, event.target.value)}
          className={INPUT}
        />
        <span className="mt-1 block text-sm text-[var(--ui-muted)]">Mínimo {MIN_PASSWORD_LENGTH} caracteres.</span>
      </label>

      <label className="block">
        <span className="text-sm font-semibold">Repetir clave</span>
        <input
          type="password"
          name="repeat-password"
          {...fieldProps("repeat-password")}
          autoComplete="new-password"
          value={repeat}
          onChange={(event) => edit(setRepeat, event.target.value)}
          className={INPUT}
        />
      </label>

      {error && <p role="alert" id="password-error" data-testid="password-error" className="text-sm font-semibold text-red-400">{error}</p>}
      {done && (
        <p role="status" data-testid="password-success" className="text-sm font-semibold text-[var(--ui-text)]">
          ✔ Listo: tu clave se cambió. Usá la nueva la próxima vez que ingreses.
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="ui-btn ui-btn-primary w-full disabled:cursor-wait disabled:opacity-60"
      >
        {saving && <Spinner />}
        {saving ? "Guardando..." : "Cambiar clave"}
      </button>
    </form>
  );
}
