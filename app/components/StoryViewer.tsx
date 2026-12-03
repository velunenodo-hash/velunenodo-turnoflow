"use client";

/* eslint-disable @next/next/no-img-element -- fotos subidas por los negocios, ya achicadas */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { markStorySeen, useSeenStories } from "../../lib/seenStories";
import type { Story } from "../../lib/stories";

export const STORY_MS = 5000;

type StoryViewerProps = {
  businessName: string;
  stories: Story[];
  onClose: () => void;
};

// Historias a pantalla completa: toque a los lados para pasar, mantener apretado para pausar y
// deslizar hacia abajo para cerrar. También con teclado: flechas y Escape.
export default function StoryViewer({ businessName, stories, onClose }: StoryViewerProps) {
  const seen = useSeenStories();
  // Empieza en la primera sin ver.
  const [index, setIndex] = useState(() => Math.max(0, stories.findIndex((story) => !seen.includes(story.id))));
  const [paused, setPaused] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const press = useRef({ y: 0, time: 0 });
  const elapsed = useRef({ index: -1, ms: 0 });
  const story = stories[index];

  const step = (direction: 1 | -1) => {
    const next = Math.max(0, index + direction);
    if (next >= stories.length) onClose();
    else setIndex(next);
  };

  useEffect(() => {
    if (story) markStorySeen(story.id);
  }, [story]);

  // El avance se corta al pausar y después sigue por donde iba.
  useEffect(() => {
    if (elapsed.current.index !== index) elapsed.current = { index, ms: 0 };
    if (paused) return;
    const started = Date.now();
    const timer = window.setTimeout(() => step(1), Math.max(0, STORY_MS - elapsed.current.ms));
    return () => {
      window.clearTimeout(timer);
      elapsed.current.ms += Date.now() - started;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      requestAnimationFrame(() => previous?.focus());
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === "Escape") onClose();
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
    // El único control con foco es "Cerrar": Tab no sale del visor.
    if (event.key === "Tab") event.preventDefault();
  };

  const onPointerDown = (event: PointerEvent) => {
    press.current = { y: event.clientY, time: event.timeStamp };
    event.currentTarget.setPointerCapture(event.pointerId);
    setPaused(true);
  };
  const onPointerUp = (event: PointerEvent) => {
    setPaused(false);
    if (event.clientY - press.current.y > 80) return onClose();
    // Si estuvo apretando para mirar, no avanza.
    if (event.timeStamp - press.current.time > 350) return;
    const box = event.currentTarget.getBoundingClientRect();
    step(event.clientX - box.left < box.width / 3 ? -1 : 1);
  };

  if (!story) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Historias de ${businessName}`}
      data-testid="story-viewer"
      data-paused={paused}
      onKeyDown={onKeyDown}
      onClick={(event) => event.stopPropagation()}
      className="theme-dark fixed inset-0 z-[70] bg-black text-white"
    >
      <div className="relative mx-auto h-[100dvh] w-full max-w-[480px] select-none overflow-hidden">
        <div
          data-testid="story-stage"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setPaused(false)}
          onContextMenu={(event) => event.preventDefault()}
          className="absolute inset-0 touch-none"
        >
          <img src={story.url} alt={story.caption || `Historia de ${businessName}`} draggable={false} className="pointer-events-none h-full w-full object-contain" />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[calc(0.5rem+env(safe-area-inset-top))]">
          <div aria-hidden="true" className="flex gap-1">
            {stories.map((item, position) => (
              <span key={item.id} data-testid="story-bar" className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  key={position === index ? "actual" : "quieta"}
                  className={`block h-full origin-left bg-white ${position > index ? "scale-x-0" : ""} ${position === index ? "motion-safe:animate-[story-progress_linear_forwards]" : ""}`}
                  style={position === index ? { animationDuration: `${STORY_MS}ms`, animationPlayState: paused ? "paused" : "running" } : undefined}
                />
              </span>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p role="status" className="min-w-0 truncate text-sm font-semibold">
              {businessName} · {index + 1} de {stories.length}
            </p>
            <button ref={closeRef} type="button" onClick={onClose} className="pointer-events-auto flex min-h-11 items-center rounded-full bg-black/60 px-4 text-sm font-semibold">
              Cerrar
            </button>
          </div>
        </div>

        {story.caption && (
          <p data-testid="story-caption" className="pointer-events-none absolute inset-x-3 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] rounded-2xl bg-black/70 px-4 py-3 text-center [overflow-wrap:anywhere]">
            {story.caption}
          </p>
        )}
      </div>
    </div>
  );
}
