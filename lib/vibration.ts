"use client";

// Vibración corta del Explorar. Solo donde el navegador la permite, y se puede apagar (queda en este dispositivo).
import { useSyncExternalStore } from "react";

const KEY = "vn-vibracion";
const listeners = new Set<() => void>();
let choice: boolean | null = null;

function enabled() {
  if (choice === null) {
    try {
      choice = localStorage.getItem(KEY) !== "no";
    } catch {
      choice = true;
    }
  }
  return choice;
}

export function setVibration(value: boolean) {
  choice = value;
  try {
    localStorage.setItem(KEY, value ? "si" : "no");
  } catch {
    // sin almacenamiento vale solo para esta visita
  }
  listeners.forEach((listener) => listener());
}

export function vibrate() {
  // Sin un toque previo el navegador la bloquea y deja un error en la consola.
  if (!enabled() || typeof navigator.vibrate !== "function" || navigator.userActivation?.hasBeenActive === false) return;
  try {
    navigator.vibrate(12);
  } catch {
    // nunca es un error para la persona
  }
}

/** null: este dispositivo no puede vibrar */
export function useVibration(): boolean | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (typeof navigator.vibrate === "function" ? enabled() : null),
    () => null,
  );
}
