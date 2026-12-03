"use client";

import { useEffect } from "react";

// Registra public/sw.js solo en la versión publicada: en desarrollo guardaría archivos viejos.
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Si no se puede registrar, la página funciona igual (solo no hay aviso sin conexión).
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
