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

// Corazones de las fotos de la galería: por ahora quedan solo en este navegador.
export const LIKES_KEY = "tf-me-gusta";
let likes: readonly string[] | null = null;
const likeListeners = new Set<() => void>();

function likeSnapshot(): readonly string[] {
  if (likes === null) {
    try {
      const parsed: unknown = JSON.parse(window.localStorage.getItem(LIKES_KEY) ?? "[]");
      likes = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 500) : NONE;
    } catch {
      likes = NONE;
    }
  }
  return likes;
}

export function toggleLike(id: string) {
  const list = likeSnapshot();
  likes = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  try {
    window.localStorage.setItem(LIKES_KEY, JSON.stringify(likes));
  } catch {
    // Sin almacenamiento: se queda en memoria.
  }
  likeListeners.forEach((listener) => listener());
}

export function useLikes(): readonly string[] {
  return useSyncExternalStore(
    (listener) => {
      likeListeners.add(listener);
      return () => likeListeners.delete(listener);
    },
    likeSnapshot,
    () => NONE,
  );
}
