"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

export type SiteTab = { key: string; label: string; content: ReactNode };

/*
  Pestañas de "Más información": se ve una sola a la vez. La activa queda en la dirección (?tab=resenas) para
  poder compartirla. Se lee en el navegador (la página se guarda 30 s y no depende de la consulta).
*/
export default function SiteTabs({ tabs }: { tabs: SiteTab[] }) {
  const base = useId();
  const [chosen, setChosen] = useState<string>();
  // La pestaña de la dirección se lee en el navegador (en el servidor no hay consulta: arranca la primera).
  const search = useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => "",
  );
  const wanted = new URLSearchParams(search).get("tab");
  const active = chosen ?? (tabs.some((tab) => tab.key === wanted) ? wanted : tabs[0]?.key);

  if (tabs.length === 0) return null;

  function choose(key: string) {
    setChosen(key);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", key);
      window.history.replaceState(null, "", url);
    } catch {
      // Sin historial: la pestaña igual cambia.
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.key === active);
    const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    choose(tab.key);
    document.getElementById(`${base}-tab-${tab.key}`)?.focus();
  }

  return (
    <div data-testid="site-tabs">
      <div role="tablist" aria-label="Más información" onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto border-b border-[var(--ui-border)]">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            id={`${base}-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={active === tab.key}
            aria-controls={`${base}-panel-${tab.key}`}
            tabIndex={active === tab.key ? 0 : -1}
            onClick={() => choose(tab.key)}
            className={`min-h-11 shrink-0 border-b-2 px-3 text-[15px] font-semibold ${
              active === tab.key ? "border-[var(--ui-accent)] text-[var(--ui-accent)]" : "border-transparent text-[var(--ui-muted)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.key} id={`${base}-panel-${tab.key}`} role="tabpanel" aria-labelledby={`${base}-tab-${tab.key}`} hidden={active !== tab.key} className="pt-4">
          {tab.content}
        </div>
      ))}
    </div>
  );
}
