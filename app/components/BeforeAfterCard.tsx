"use client";

/* eslint-disable @next/next/no-img-element -- miniaturas de fotos ya achicadas */
import { useEffect, useId, useState, type FormEvent } from "react";
import { FREE_PAIRS, MAX_TITLE, deletePair, loadOwnPairs, publishPair, type BeforeAfterPair } from "../../lib/beforeAfter";
import { withTimeout } from "../../lib/storage";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import { Spinner } from "./Loading";

type Notice = { ok: boolean; text: string };

// "Mis trabajos": pares de fotos de antes y después, que se ven en el Explorar y en la página del negocio.
export default function BeforeAfterCard({ businessId }: { businessId: number }) {
  const id = useId();
  const [pairs, setPairs] = useState<BeforeAfterPair[]>([]);
  const [services, setServices] = useState<{ id: number; name: string }[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(isSupabaseConfigured ? "loading" : "ready");
  const [before, setBefore] = useState<File | null>(null);
  const [after, setAfter] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [service, setService] = useState("");
  const [allowed, setAllowed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  // Al cambiar, los campos de archivo vuelven a quedar vacíos.
  const [round, setRound] = useState(0);

  const reload = () =>
    loadOwnPairs(businessId).then(
      (list) => {
        setPairs(list);
        setStatus("ready");
      },
      (error) => {
        console.warn("No se pudieron leer los trabajos:", error);
        setStatus("failed");
      },
    );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void reload();
    // El servicio es opcional: si no se pueden leer, queda sin elegir.
    withTimeout(Promise.resolve(supabase.from("services").select("id, name").eq("business_id", businessId))).then(
      ({ data }) => setServices((data ?? []).map((row) => ({ id: Number(row.id), name: String(row.name) }))),
      () => {},
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const ready = Boolean(before && after && title.trim().length >= 2 && allowed);

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (!ready || !before || !after) {
      setNotice({ ok: false, text: "Faltan datos: las dos fotos, un título y la casilla de permiso." });
      return;
    }
    setBusy(true);
    setNotice(null);
    const failure = await publishPair(businessId, before, after, title, service ? Number(service) : null);
    if (!failure) {
      setBefore(null);
      setAfter(null);
      setTitle("");
      setService("");
      setAllowed(false);
      setRound((value) => value + 1);
      await reload();
    }
    setBusy(false);
    setNotice(failure ? { ok: false, text: failure } : { ok: true, text: "Trabajo publicado." });
  }

  async function remove(pair: BeforeAfterPair) {
    setBusy(true);
    setNotice(null);
    const failure = await deletePair(pair);
    if (!failure) setPairs((list) => list.filter((item) => item.id !== pair.id));
    setConfirming("");
    setBusy(false);
    setNotice(failure ? { ok: false, text: failure } : { ok: true, text: "Trabajo borrado." });
  }

  const photoField = (name: "before" | "after", label: string, set: (file: File | null) => void) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="text-sm font-semibold">{label}</label>
      <input
        key={round}
        id={`${id}-${name}`}
        data-testid={`${name}-file`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => set(event.target.files?.[0] ?? null)}
        className="ui-field panel-field mt-2 w-full min-w-0 py-2 text-sm"
      />
    </div>
  );

  return (
    <section data-testid="before-after-card" className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
      <h2 className="panel-title">Mis trabajos</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Antes y después de un trabajo, para comparar en el Explorar y en tu página. Sacá las dos fotos desde el mismo lugar.
      </p>

      {!isSupabaseConfigured ? (
        <p className="panel-item mt-4 p-3 text-sm">En modo ejemplo no se pueden subir trabajos.</p>
      ) : status === "failed" ? (
        <p role="alert" className="panel-item mt-4 p-3 text-sm">No pudimos leer tus trabajos. Probá de nuevo en un rato.</p>
      ) : status === "loading" ? (
        <p role="status" className="mt-4 text-sm text-[var(--ui-muted)]">Cargando tus trabajos...</p>
      ) : (
        <div className="theme-panel mt-4 grid gap-4">
          <p data-testid="pairs-count" className="text-sm font-semibold">
            {pairs.length} cargados (el plan gratis permite {FREE_PAIRS})
          </p>

          {pairs.length > 0 && (
            <ul className="grid gap-3">
              {pairs.map((pair) => (
                <li key={pair.id} data-testid="own-pair" className="panel-item flex flex-wrap items-center gap-3 p-3">
                  <img src={pair.before} alt="" className="h-16 w-12 rounded-lg object-cover" />
                  <img src={pair.after} alt="" className="h-16 w-12 rounded-lg object-cover" />
                  <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">{pair.title}</p>
                  {confirming === pair.id ? (
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => remove(pair)} className="ui-btn ui-btn-sm ui-btn-primary">Sí, borrar</button>
                      <button type="button" disabled={busy} onClick={() => setConfirming("")} className="ui-btn ui-btn-sm ui-btn-outline">No</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirming(pair.id)} className="ui-btn ui-btn-sm ui-btn-outline">Borrar</button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={publish} className="grid gap-4">
            {photoField("before", "Foto de antes", setBefore)}
            {photoField("after", "Foto de después", setAfter)}
            <div>
              <label htmlFor={`${id}-title`} className="text-sm font-semibold">Título (hasta {MAX_TITLE} letras)</label>
              <input id={`${id}-title`} data-testid="pair-title" type="text" maxLength={MAX_TITLE} value={title} onChange={(event) => setTitle(event.target.value)} className="ui-field panel-field mt-2" />
            </div>
            <div>
              <label htmlFor={`${id}-service`} className="text-sm font-semibold">Servicio (opcional)</label>
              <select id={`${id}-service`} value={service} onChange={(event) => setService(event.target.value)} className="ui-field panel-field mt-2">
                <option value="">Sin elegir</option>
                {services.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={allowed} onChange={(event) => setAllowed(event.target.checked)} className="h-5 w-5 shrink-0" />
              Tengo permiso de la persona para publicar estas fotos
            </label>
            <button type="submit" disabled={busy} className="ui-btn ui-btn-primary disabled:cursor-wait disabled:opacity-60">
              {busy && <Spinner />}
              {busy ? "Publicando..." : "Publicar trabajo"}
            </button>
          </form>
        </div>
      )}

      <div aria-live="polite">
        {notice && (
          <p role={notice.ok ? "status" : "alert"} data-testid="pairs-notice" className={`panel-item mt-3 p-3 text-sm font-semibold ${notice.ok ? "" : "text-red-300"}`}>
            {notice.text}
          </p>
        )}
      </div>
    </section>
  );
}
