"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Música de fondo de Explorar (temas propios en public/audio, ver LEEME.md). Apagada hasta que la
// persona la activa: los celulares no dejan sonar nada antes de un toque.
const TRACKS = [
  { id: "lofi-suave", label: "Suave" },
  { id: "bossa-nova", label: "Bossa" },
  { id: "deep-house", label: "Movido" },
  { id: "ambiental", label: "Ambiental" },
  { id: "pop-acustico", label: "Alegre" },
  { id: "funk-suave", label: "Funk" },
];
const DEFAULT_TRACK = "lofi-suave";
const STORAGE_KEY = "tf-musica";
const VOLUME = 0.25;
const FADE_STEPS = 5;
const FADE_STEP_MS = 50;

// Dura lo que dura la visita (se pierde al recargar).
let visitMusicOn = false;

function readChoice(): string | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return TRACKS.some((track) => track.id === value) ? value : null;
  } catch {
    return null;
  }
}

/** `businessTrack`: tema propio del negocio que se está viendo */
export default function ExploreMusic({ businessTrack }: { businessTrack?: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [failed, setFailed] = useState<string[]>([]);

  const available = TRACKS.filter((track) => !failed.includes(track.id));
  const usable = (id: string | null | undefined) => (id && available.some((track) => track.id === id) ? id : null);
  const current = usable(chosen) ?? usable(businessTrack) ?? usable(DEFAULT_TRACK) ?? available[0]?.id ?? null;

  useEffect(() => {
    queueMicrotask(() => {
      setChosen(readChoice());
      setOn(visitMusicOn);
    });
  }, []);

  const play = useCallback((audio: HTMLAudioElement) => {
    if (document.hidden) return;
    // Si el navegador no deja (sin toque previo) no es un error: queda en silencio.
    audio.play().catch(() => {});
  }, []);

  // Pone el tema que corresponde, bajando y subiendo el volumen en medio segundo.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!on || !current) {
      audio.pause();
      return;
    }

    const src = `/audio/${current}.mp3`;
    let step = 0;
    let fadingOut = audio.getAttribute("src") !== src && !audio.paused;
    const start = () => {
      if (audio.getAttribute("src") !== src) audio.src = src;
      audio.volume = 0;
      play(audio);
    };
    if (!fadingOut) start();

    const timer = window.setInterval(() => {
      step += 1;
      const ratio = Math.min(step / FADE_STEPS, 1);
      if (fadingOut) {
        audio.volume = VOLUME * (1 - ratio);
        if (ratio === 1) {
          fadingOut = false;
          step = 0;
          start();
        }
      } else {
        audio.volume = VOLUME * ratio;
        if (ratio === 1) window.clearInterval(timer);
      }
    }, FADE_STEP_MS);

    return () => window.clearInterval(timer);
  }, [on, current, play]);

  // Con la pestaña en segundo plano se pausa; al cerrar Explorar se corta.
  useEffect(() => {
    const audio = audioRef.current;
    const onVisibility = () => {
      if (!audio) return;
      if (document.hidden) audio.pause();
      else if (visitMusicOn) play(audio);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio?.pause();
    };
  }, [play]);

  const toggle = () => {
    visitMusicOn = !on;
    setOn(!on);
    setOpen(!on);
  };

  const choose = (id: string) => {
    setChosen(id);
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Sin almacenamiento, la elección dura mientras Explorar esté abierto
    }
  };

  // Un archivo que falta o no se puede leer: ese tema desaparece, sin avisos de error.
  const onError = () => {
    const id = audioRef.current?.getAttribute("src")?.match(/\/audio\/(.+)\.mp3$/)?.[1];
    if (id) setFailed((list) => (list.includes(id) ? list : [...list, id]));
  };

  return (
    <>
      <audio ref={audioRef} data-testid="explore-audio" loop preload="none" onError={onError} />

      {available.length > 0 && (
        <div className="pointer-events-auto relative flex gap-2">
          <button
            type="button"
            data-testid="music-toggle"
            onClick={toggle}
            className="flex min-h-11 items-center rounded-full bg-black/60 px-4 text-sm font-semibold text-white"
          >
            {on ? "Silenciar" : "Activar música"}
          </button>

          {on && (
            <button
              type="button"
              aria-expanded={open}
              aria-label="Elegir tema"
              onClick={() => setOpen((value) => !value)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-lg text-white"
            >
              <span aria-hidden="true">♪</span>
            </button>
          )}

          {on && open && (
            <div
              role="group"
              aria-label="Temas"
              className="absolute right-0 top-13 grid w-56 grid-cols-2 gap-2 rounded-2xl bg-black/85 p-3"
            >
              {available.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  aria-pressed={track.id === current}
                  onClick={() => choose(track.id)}
                  className="min-h-11 rounded-xl border border-white/40 text-sm font-semibold text-white aria-pressed:bg-white aria-pressed:text-[#1f1f1f]"
                >
                  {track.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
