"use client";

import { useState, useSyncExternalStore } from "react";
import { readPref, writePref } from "../../lib/panelPrefs";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

const DISMISSED_KEY = "tf-install-hint";

// El navegador avisa una sola vez que se puede instalar, a veces antes de que el aviso esté en pantalla:
// se guarda apenas llega.
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();

function setInstallEvent(event: InstallEvent | null) {
  installEvent = event;
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setInstallEvent(event as InstallEvent);
  });
  window.addEventListener("appinstalled", () => setInstallEvent(null));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Aviso discreto: solo aparece donde el navegador permite instalar, y se puede cerrar para siempre.
export default function InstallHint({ className = "" }: { className?: string }) {
  const event = useSyncExternalStore(subscribe, () => installEvent, () => null);
  const [dismissed, setDismissed] = useState(false);

  if (!event || dismissed || readPref(DISMISSED_KEY) === "no") return null;

  async function install(current: InstallEvent) {
    // El aviso del navegador sirve una sola vez.
    setInstallEvent(null);
    await current.prompt().catch(() => {});
  }

  return (
    <div data-testid="install-hint" className={`ui-card flex flex-wrap items-center gap-3 px-4 py-3 print:hidden ${className}`}>
      <p className="min-w-40 flex-1 text-sm">
        <strong>Instalá la app</strong> y entrá desde la pantalla de inicio.
      </p>
      <button type="button" onClick={() => void install(event)} className="ui-btn ui-btn-primary ui-btn-sm">
        Instalar
      </button>
      <button
        type="button"
        onClick={() => {
          writePref(DISMISSED_KEY, "no");
          setDismissed(true);
        }}
        className="ui-btn ui-btn-outline ui-btn-sm"
      >
        Ahora no
      </button>
    </div>
  );
}
