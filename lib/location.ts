"use client";

// "Cerca tuyo": la ubicación se pide solo cuando la persona elige ese orden, queda en memoria
// mientras la página está abierta y no se manda a ningún servidor.
import { useSyncExternalStore } from "react";

export type Coords = { lat: number; lng: number };
export type LocationState = { coords: Coords | null; status: "idle" | "asking" | "failed" };

const IDLE: LocationState = { coords: null, status: "idle" };
let state = IDLE;
let request = 0;
const listeners = new Set<() => void>();

function set(next: LocationState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function requestLocation() {
  const id = ++request;
  if (!navigator.geolocation) return set({ coords: null, status: "failed" });
  set({ coords: null, status: "asking" });
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (id === request) set({ coords: { lat: coords.latitude, lng: coords.longitude }, status: "idle" });
    },
    () => {
      if (id === request) set({ coords: null, status: "failed" });
    },
    { timeout: 10000, maximumAge: 300000 },
  );
}

export function clearLocation() {
  request += 1;
  set(IDLE);
}

export function useLocation(): LocationState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => IDLE,
  );
}

/** Distancia en línea recta, en kilómetros. */
export function distanceKm(a: Coords, b: Coords) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** "a 350 m" o "a 1,2 km" */
export function formatDistance(km: number) {
  return km < 1 ? `a ${Math.max(50, Math.round(km * 20) * 50)} m` : `a ${km.toFixed(1).replace(".", ",")} km`;
}

export const LOCATION_ASKING = "Para ordenar por cercanía usamos tu ubicación solo en este dispositivo: no se guarda en ningún servidor.";
export const LOCATION_FAILED = "No pudimos usar tu ubicación, así que dejamos el orden de antes.";
