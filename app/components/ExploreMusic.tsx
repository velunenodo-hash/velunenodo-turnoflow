"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Música de fondo de Explorar (temas propios en public/audio, ver LEEME.md). La elige cada negocio;
// quien mira solo la activa o la silencia. Empieza apagada: los celulares no dejan sonar nada antes
// de un toque.
const DEFAULT_TRACK = "lofi-suave";
const VOLUME = 0.25;
const FADE_STEPS = 5;
const FADE_STEP_MS = 50;
/** Cuánto se ve el aviso del centro si nadie lo toca */
const PROMPT_MS = 6000;
/** Cuánto dura el desvanecimiento al irse */
const LEAVE_MS = 250;
/** Veces que puede aparecer el aviso en una visita: al entrar y, si no lo tocaron, en el negocio siguiente */
const MAX_PROMPTS = 2;

// Lo que la persona eligió en esta visita (se pierde al recargar). null: todavía no eligió.
let visitChoice: boolean | null = null;
// Cuántas veces se mostró el aviso en esta visita, y en qué negocio fue la última.
let shownCount = 0;
let lastShownOn: string | undefined;

function Speaker({ muted, className }: { muted: boolean; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d={muted ? "m16 9 6 6m0-6-6 6" : "M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"} />
    </svg>
  );
}

type ExploreMusicProps = {
  /** Tema del negocio que se está viendo */
  businessTrack?: string;
  /** Tema del que sigue, para traerlo antes */
  nextTrack?: string;
  /** Qué negocio está en pantalla: el aviso puede volver una vez al pasar al siguiente */
  slideKey?: string;
};

export default function ExploreMusic({ businessTrack = DEFAULT_TRACK, nextTrack, slideKey }: ExploreMusicProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  // "hidden": no está; "shown": en el centro; "leaving": desvaneciéndose
  const [prompt, setPrompt] = useState<"hidden" | "shown" | "leaving">("hidden");
  const promptRef = useRef(prompt);
  useEffect(() => {
    promptRef.current = prompt;
  }, [prompt]);
  const [failed, setFailed] = useState<string[]>([]);
  // Dónde va el aviso: la columna de Explorar (la barra de abajo tiene desenfoque y no deja centrarlo desde ahí).
  const [host, setHost] = useState<HTMLElement | null>(null);

  const current = [businessTrack, DEFAULT_TRACK].find((id) => !failed.includes(id)) ?? null;

  // Solo con el sonido puesto y sin "ahorro de datos": se trae el tema siguiente para que no haya espera.
  const saveData = typeof navigator !== "undefined" && Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
  const upcoming = on && !saveData && nextTrack && nextTrack !== current && !failed.includes(nextTrack) ? nextTrack : null;

  useEffect(() => {
    queueMicrotask(() => {
      setOn(visitChoice === true);
      setHost(audioRef.current?.closest<HTMLElement>("[data-testid=explore-column]") ?? null);
    });
  }, []);

  // Al entrar, y una sola vez más en otro negocio si no lo tocaron. Después de elegir, nunca más.
  useEffect(() => {
    if (visitChoice !== null || shownCount >= MAX_PROMPTS || slideKey === lastShownOn) return;
    queueMicrotask(() => {
      // Si todavía se ve el de antes, no cuenta como otra vez.
      // (y si ya se contó para este negocio, por ejemplo porque el efecto corrió dos veces, tampoco)
      if (visitChoice !== null || promptRef.current !== "hidden" || slideKey === lastShownOn || shownCount >= MAX_PROMPTS) return;
      shownCount += 1;
      lastShownOn = slideKey;
      setPrompt("shown");
    });
  }, [slideKey]);

  const play = useCallback((audio: HTMLAudioElement) => {
    if (document.hidden) return;
    // Si el navegador no deja (sin toque previo) no es un error: queda en silencio.
    audio.play().catch(() => {});
  }, []);

  // El aviso se va con un desvanecimiento (sin animaciones, al instante).
  const dismiss = useCallback(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPrompt((value) => (value === "hidden" ? value : still ? "hidden" : "leaving"));
  }, []);

  const choose = useCallback((value: boolean) => {
    visitChoice = value;
    setOn(value);
    dismiss();
  }, [dismiss]);

  // Si nadie lo toca, se va solo.
  useEffect(() => {
    if (prompt === "hidden") return;
    const timer = window.setTimeout(() => (prompt === "shown" ? dismiss() : setPrompt("hidden")), prompt === "shown" ? PROMPT_MS : LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [prompt, dismiss]);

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

      {/* Aviso al centro, chico y translúcido: tocarlo prende el sonido */}
      {current && prompt !== "hidden" && host &&
        createPortal(
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <button
              type="button"
              data-testid="sound-prompt"
              data-leaving={prompt === "leaving" || undefined}
              onClick={() => choose(true)}
              className={`explore-sound-prompt pointer-events-auto flex w-40 flex-col items-center gap-2 rounded-3xl px-4 py-4 text-center text-sm font-semibold leading-tight text-white ${prompt === "leaving" ? "explore-sound-prompt-out" : "explore-sound-prompt-in"}`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15">
                <Speaker muted className="h-6 w-6" />
              </span>
              Tocá para activar el sonido
            </button>
          </div>,
          host,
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
