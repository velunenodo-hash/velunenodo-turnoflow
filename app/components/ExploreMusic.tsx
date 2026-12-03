"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Música de fondo de Explorar (temas propios en public/audio, ver LEEME.md). La elige cada negocio;
// quien mira solo la activa o la silencia. Empieza apagada: los celulares no dejan sonar nada antes
// de un toque.
const DEFAULT_TRACK = "lofi-suave";
const VOLUME = 0.25;
const FADE_STEPS = 5;
const FADE_STEP_MS = 50;
/** Cuánto se ve el aviso grande si nadie toca */
const PROMPT_MS = 4000;

// Lo que la persona eligió en esta visita (se pierde al recargar). null: todavía no eligió.
let visitChoice: boolean | null = null;

function Speaker({ muted, className }: { muted: boolean; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d={muted ? "m16 9 6 6m0-6-6 6" : "M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"} />
    </svg>
  );
}

/** `businessTrack`: tema del negocio que se está viendo; `nextTrack`: el del que sigue, para traerlo antes */
export default function ExploreMusic({ businessTrack = DEFAULT_TRACK, nextTrack }: { businessTrack?: string; nextTrack?: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);

  const current = [businessTrack, DEFAULT_TRACK].find((id) => !failed.includes(id)) ?? null;

  // Solo con el sonido puesto y sin "ahorro de datos": se trae el tema siguiente para que no haya espera.
  const saveData = typeof navigator !== "undefined" && Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
  const upcoming = on && !saveData && nextTrack && nextTrack !== current && !failed.includes(nextTrack) ? nextTrack : null;

  useEffect(() => {
    queueMicrotask(() => {
      setOn(visitChoice === true);
      setPrompt(visitChoice === null);
    });
  }, []);

  const play = useCallback((audio: HTMLAudioElement) => {
    if (document.hidden) return;
    // Si el navegador no deja (sin toque previo) no es un error: queda en silencio.
    audio.play().catch(() => {});
  }, []);

  const choose = useCallback((value: boolean) => {
    visitChoice = value;
    setOn(value);
    setPrompt(false);
  }, []);

  // Mientras está el aviso grande: cualquier toque en la pantalla activa el sonido (menos "Cerrar" y
  // el botón de sonido, que tienen lo suyo). Si nadie toca, el aviso se va solo.
  useEffect(() => {
    if (!prompt) return;
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest?.("[data-explore-close], [data-testid=music-toggle], [data-testid=explore-sheet]")) return;
      choose(true);
    };
    const dialog = document.querySelector<HTMLElement>("[data-testid=explore]");
    dialog?.addEventListener("click", onClick);
    const timer = window.setTimeout(() => setPrompt(false), PROMPT_MS);
    return () => {
      dialog?.removeEventListener("click", onClick);
      window.clearTimeout(timer);
    };
  }, [prompt, choose]);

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
      else if (visitChoice) play(audio);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio?.pause();
    };
  }, [play]);

  // Un archivo que falta o no se puede leer: se prueba el tema común y, si tampoco está, no hay botón.
  const onError = () => {
    const id = audioRef.current?.getAttribute("src")?.match(/\/audio\/(.+)\.mp3$/)?.[1];
    if (id) setFailed((list) => (list.includes(id) ? list : [...list, id]));
  };

  return (
    <>
      <audio ref={audioRef} data-testid="explore-audio" loop preload="none" onError={onError} />
      {upcoming && <audio data-testid="explore-audio-next" src={`/audio/${upcoming}.mp3`} preload="auto" />}

      {current && prompt && (
        <button
          type="button"
          data-testid="sound-prompt"
          className="fixed left-1/2 top-[42%] z-30 flex w-64 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-3xl bg-black/70 px-6 py-8 text-base font-semibold text-white motion-safe:animate-[ui-fade_0.3s_ease-out]"
        >
          <Speaker muted className="h-16 w-16" />
          Tocá para activar el sonido
        </button>
      )}

      {current && (
        <button
          type="button"
          data-testid="music-toggle"
          aria-label={on ? "Silenciar" : "Activar sonido"}
          title={on ? "Silenciar" : "Activar sonido"}
          onClick={() => choose(!on)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/15 text-white"
        >
          <Speaker muted={!on} className="h-6 w-6" />
        </button>
      )}
    </>
  );
}
