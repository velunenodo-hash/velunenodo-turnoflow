"use client";

import type { KeyboardEvent, ReactNode } from "react";

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

// Flechas para moverse por los días del calendario (Tab y Enter funcionan como en cualquier enlace).
export default function CalendarKeys({ children }: { children: ReactNode }) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEPS[event.key];
    const current = Number((event.target as HTMLElement).dataset.day);
    if (!step || !current) return;
    event.preventDefault();
    const links = event.currentTarget;
    // Salta los días que no se pueden elegir
    for (let day = current + step; day >= 1 && day <= 31; day += step) {
      const next = links.querySelector<HTMLElement>(`[data-day="${day}"]`);
      if (next) return next.focus();
    }
  }

  return (
    <div className="grid grid-cols-7" onKeyDown={onKeyDown}>
      {children}
    </div>
  );
}
