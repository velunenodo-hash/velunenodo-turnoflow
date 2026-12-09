"use client";

import { useSyncExternalStore } from "react";
import { currentTheme, setTheme, subscribeTheme } from "../../lib/theme";

// Botón de ícono (sin texto) para pasar de claro a oscuro. En el servidor no se sabe cuál está puesto: arranca como claro.
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "light" as const);
  const dark = theme === "dark";

  return (
    <div className="ui-container flex justify-end pt-1">
      <button
        type="button"
        data-testid="theme-toggle"
        aria-label="Modo oscuro"
        aria-pressed={dark}
        onClick={() => setTheme(dark ? "light" : "dark")}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
      >
        {/* Solo el ícono: sol cuando está claro, luna cuando está oscuro. El estado lo anuncia aria-pressed. */}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {dark ? (
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
