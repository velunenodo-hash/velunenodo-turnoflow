"use client";

import { useSyncExternalStore } from "react";

// Historias ya vistas: solo en este navegador.
export const SEEN_STORIES_KEY = "tf-historias-vistas";

const NONE: readonly string[] = [];
let current: readonly string[] | null = null;
const listeners = new Set<() => void>();

function snapshot() {
  if (current === null) {
    try {
      const parsed: unknown = JSON.parse(window.localStorage.getItem(SEEN_STORIES_KEY) ?? "[]");
      current = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : NONE;
    } catch {
      current = NONE;
    }
  }
  return current;
}

export function markStorySeen(id: string) {
  const list = snapshot();
  if (list.includes(id)) return;
  current = [...list, id].slice(-300);
  try {
    window.localStorage.setItem(SEEN_STORIES_KEY, JSON.stringify(current));
  } catch {
    // Sin almacenamiento: se queda en memoria.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSeenStories(): readonly string[] {
  return useSyncExternalStore(subscribe, snapshot, () => NONE);
}
