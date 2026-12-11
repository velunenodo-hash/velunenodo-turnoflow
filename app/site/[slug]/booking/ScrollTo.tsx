"use client";

import { useEffect } from "react";

// Lleva suavemente la pantalla hasta `target` cuando cambia `when` (la fecha o el horario elegido),
// para que lo siguiente quede a la vista sin buscarlo. Con "reducir movimiento", sin animación.
export default function ScrollTo({ target, when }: { target: string; when: string }) {
  useEffect(() => {
    const element = document.getElementById(target);
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [target, when]);

  return null;
}
