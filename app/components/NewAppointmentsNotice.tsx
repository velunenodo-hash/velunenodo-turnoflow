"use client";

import { useEffect, useRef, useState } from "react";
import type { Appointment } from "../../data/appointments";
import { newSoundKey, readPref, writePref } from "../../lib/panelPrefs";
import { getAppointmentsFromSupabase, withTimeout } from "../../lib/storage";

const EVERY_MS = 45_000;

// Un "bip" corto hecho en el momento (sin archivos). Si el navegador no lo permite, no pasa nada.
function beep() {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    volume.gain.value = 0.08;
    tone.connect(volume).connect(audio.destination);
    tone.frequency.value = 880;
    tone.onended = () => void audio.close();
    tone.start();
    tone.stop(audio.currentTime + 0.25);
  } catch {}
}

// Mientras el panel está abierto y a la vista, mira cada tanto si entró un turno.
export default function NewAppointmentsNotice({
  slug,
  businessId,
  known,
  onNew,
  onShow,
}: {
  slug: string;
  businessId: number;
  known: Appointment[]; // los que el panel ya tiene
  onNew: (appointments: Appointment[]) => void;
  onShow: (appointment: Appointment) => void;
}) {
  const [arrived, setArrived] = useState<Appointment[]>([]);
  const [sound, setSound] = useState(() => readPref(newSoundKey(slug)) === "1");
  const latest = useRef({ known, onNew, sound });
  const seen = useRef(new Set(known.map((item) => item.id)));

  useEffect(() => {
    latest.current = { known, onNew, sound };
    // Lo que ya pasó por el panel (aunque después se elimine) no vuelve a contar como nuevo.
    known.forEach((item) => seen.current.add(item.id));
  });

  useEffect(() => {
    let busy = false;
    let stopped = false;

    async function look() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const rows = await withTimeout(getAppointmentsFromSupabase(businessId));
        const fresh = rows.filter((item) => !seen.current.has(item.id));
        if (stopped || fresh.length === 0) return;

        fresh.forEach((item) => seen.current.add(item.id));
        latest.current.onNew(fresh);
        setArrived((list) => [...list, ...fresh]);
        if (latest.current.sound) beep();
      } catch {
        // Sin conexión: se vuelve a probar en la próxima vuelta.
      } finally {
        busy = false;
      }
    }

    const timer = setInterval(look, EVERY_MS);
    document.addEventListener("visibilitychange", look);

    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [businessId]);

  // El contador en el título de la pestaña.
  useEffect(() => {
    if (arrived.length === 0) return;
    const title = document.title;
    document.title = `(${arrived.length}) ${title}`;
    return () => {
      document.title = title;
    };
  }, [arrived.length]);

  return (
    <>
      <div role="status" className="fixed inset-x-3 bottom-24 z-40 print:hidden sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96">
        {arrived.length > 0 && (
          <div data-testid="new-appointments" className="panel-card ui-appear flex flex-wrap items-center gap-2 p-3">
            <p className="mr-auto font-semibold">
              {arrived.length === 1 ? "Entró 1 turno nuevo" : `Entraron ${arrived.length} turnos nuevos`}
            </p>
            <button
              type="button"
              onClick={() => {
                onShow(arrived[0]);
                setArrived([]);
              }}
              className="ui-btn ui-btn-sm ui-btn-primary"
            >
              Ver
            </button>
            <button type="button" onClick={() => setArrived([])} className="ui-btn ui-btn-sm ui-btn-outline">
              Cerrar
            </button>
          </div>
        )}
      </div>

      <label className="mt-4 flex print:hidden min-h-11 items-center justify-end gap-2 text-sm text-[var(--ui-muted)]">
        <input
          type="checkbox"
          checked={sound}
          onChange={(event) => {
            setSound(event.target.checked);
            writePref(newSoundKey(slug), event.target.checked ? "1" : null);
            if (event.target.checked) beep();
          }}
          className="h-5 w-5"
        />
        Sonido al entrar un turno
      </label>
    </>
  );
}
