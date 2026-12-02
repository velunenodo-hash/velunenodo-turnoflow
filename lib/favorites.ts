"use client";

import { useSyncExternalStore } from "react";

// Negocios favoritos: se guardan solo en este navegador (localStorage), sin base de datos.
// Si el almacenamiento está bloqueado (modo privado, por ejemplo) no se rompe nada: los favoritos
// valen mientras la pestaña siga abierta.
export const FAVORITES_KEY = "tf-favoritos";

const NONE: readonly string[] = [];
let current: readonly string[] | null = null;
const listeners = new Set<() => void>();

function load(): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 200) : NONE;
  } catch {
    return NONE;
  }
}

function snapshot() {
  if (current === null) current = load();
  return current;
}

function emit(next: readonly string[]) {
  current = next;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // Sin almacenamiento: se queda en memoria.
  }
  listeners.forEach((listener) => listener());
}

export function toggleFavorite(slug: string) {
  const list = snapshot();
  emit(list.includes(slug) ? list.filter((item) => item !== slug) : [...list, slug]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Otra pestaña cambió los favoritos
  const onStorage = (event: StorageEvent) => {
    if (event.key === FAVORITES_KEY) {
      current = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Lista de favoritos (en el servidor y en la primera pintura, vacía). */
export function useFavorites(): readonly string[] {
  return useSyncExternalStore(subscribe, snapshot, () => NONE);
}
