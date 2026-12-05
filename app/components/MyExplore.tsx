"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_TRACK, isTrack, TRACKS } from "../../lib/music";
import { getBusinessMusicFromSupabase, getSaveFailure, updateBusinessMusicInSupabase, withTimeout } from "../../lib/storage";

/* Sección "Mi Explorar": el dueño elige la música que suena cuando miran su negocio en el Explorar. */
type MyExploreProps = { businessId: number; fallback?: string; onSelect?: (track: string) => void };

export default function MyExplore({ businessId, fallback, onSelect }: MyExploreProps) {
  const [state, setState] = useState<"loading" | "failed" | "ready">("loading");
  const [saved, setSaved] = useState<string | null>(null);
  const [selected, setSelected] = useState(fallback ?? DEFAULT_TRACK);
  const [playing, setPlaying] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const audio = useRef<HTMLAudioElement>(null);

  const load = useCallback(() => {
    withTimeout(getBusinessMusicFromSupabase(businessId)).then(
      (music) => {
        if (isTrack(music)) {
          setSelected(music);
          setSaved(music);
          onSelect?.(music);
        }
        setState("ready");
      },
      () => setState("failed")
    );
  }, [businessId, onSelect]);

  useEffect(load, [load]);

  function listen(id: string) {
    const player = audio.current;
    if (!player) return;
    if (playing === id) {
      player.pause();
      setPlaying(null);
      return;
    }
    player.src = `/audio/${id}.mp3`;
    setPlaying(id);
    player.play().catch(() => setPlaying(null));
  }

  async function save() {
    setBusy(true);
    setNotice(null);
    const failure = await getSaveFailure(updateBusinessMusicInSupabase(businessId, selected));
    setBusy(false);
    if (failure) {
      setNotice({ ok: false, text: "No pudimos guardar la música. Probá de nuevo en un rato; el resto del panel funciona igual." });
      return;
    }
    setSaved(selected);
    setNotice({ ok: true, text: "Listo: tu música quedó guardada." });
  }

  return (
    <section data-testid="my-explore" aria-labelledby="my-explore-title" className="panel-card mt-6 min-w-0 p-4 sm:mt-8 sm:p-6">
      <h2 id="my-explore-title" className="panel-title">Mi Explorar</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">La música que suena cuando miran tu negocio. Empieza apagada: la activa quien mira.</p>

      <audio ref={audio} data-testid="my-explore-audio" preload="none" onEnded={() => setPlaying(null)} />

      {state === "loading" ? (
        <p role="status" className="mt-4 text-sm text-[var(--ui-muted)]">Cargando...</p>
      ) : state === "failed" ? (
        <div className="panel-empty mt-4">
          <p className="font-semibold text-[var(--ui-text)]">Ahora no se puede elegir la música</p>
          <button type="button" onClick={() => { setState("loading"); load(); }} className="ui-btn ui-btn-sm ui-btn-outline mt-4">
            Reintentar
          </button>
        </div>
      ) : (
        <div className="theme-panel">
          <fieldset className="mt-4 grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">Tema de tu Explorar</legend>
            {TRACKS.map((track) => (
              <div key={track.id} className="panel-item flex items-center justify-between gap-3 p-3">
                <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 font-semibold">
                  <input
                    type="radio"
                    name="explore-music"
                    value={track.id}
                    checked={selected === track.id}
                    onChange={() => {
                      setSelected(track.id);
                      onSelect?.(track.id);
                      setNotice(null);
                    }}
                    className="h-5 w-5"
                  />
                  {track.label}
                </label>
                <button
                  type="button"
                  onClick={() => listen(track.id)}
                  aria-label={`${playing === track.id ? "Parar" : "Escuchar"} ${track.label}`}
                  className="ui-btn ui-btn-sm ui-btn-outline"
                >
                  {playing === track.id ? "Parar" : "Escuchar"}
                </button>
              </div>
            ))}
          </fieldset>

          <button
            type="button"
            onClick={save}
            disabled={busy || selected === saved}
            className="ui-btn ui-btn-sm ui-btn-primary mt-4 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Guardando..." : "Guardar música"}
          </button>
        </div>
      )}

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={`mt-3 text-sm font-semibold ${notice.ok ? "text-emerald-300" : "text-red-300"}`}>
          {notice.text}
        </p>
      )}
    </section>
  );
}
