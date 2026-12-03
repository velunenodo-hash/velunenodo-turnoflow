"use client";

import { useSyncExternalStore } from "react";
import { currentTheme, setTheme, subscribeTheme } from "../../lib/theme";

// Botón para pasar de claro a oscuro. En el servidor no se sabe cuál está puesto: arranca como claro.
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "light" as const);
  const dark = theme === "dark";

  return (
    <div className="ui-container flex justify-end pt-1">
      <button
        type="button"
        data-testid="theme-toggle"
        aria-pressed={dark}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--ui-muted)]"
      >
        <span aria-hidden="true">{dark ? "☾" : "☀"}</span>
        Modo oscuro: {dark ? "sí" : "no"}
      </button>
    </div>
  );
}
