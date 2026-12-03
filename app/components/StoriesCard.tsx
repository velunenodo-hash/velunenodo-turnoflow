"use client";

/* eslint-disable @next/next/no-img-element -- vista previa local y fotos ya achicadas */
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { deleteStory, loadOwnStories, publishStory, shrinkImage } from "../../lib/ownerStories";
import { FREE_ACTIVE_STORIES, MAX_CAPTION, hoursLeft, type Story } from "../../lib/stories";
import { isSupabaseConfigured } from "../../lib/supabase";
import { Spinner } from "./Loading";

type Notice = { ok: boolean; text: string };
type Draft = { photo: Blob; preview: string };

// "Mis historias": una foto con un texto corto que se ve 24 horas en el Explorar y en Guardados.
export default function StoriesCard({ businessId }: { businessId: number }) {
  const id = useId();
  const [stories, setStories] = useState<Story[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(isSupabaseConfigured ? "loading" : "ready");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = () =>
    loadOwnStories(businessId).then(
      (list) => {
        setStories(list);
        setStatus("ready");
      },
      (error) => {
        console.warn("No se pudieron leer las historias:", error);
        setStatus("failed");
      },
    );

  useEffect(() => {
    if (isSupabaseConfigured) void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  useEffect(() => {
    if (draft) return () => URL.revokeObjectURL(draft.preview);
  }, [draft]);

  const discard = () => {
    setDraft(null);
    setCaption("");
    if (fileRef.current) fileRef.current.value = "";
  };

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setNotice(null);
    if (!file) return setDraft(null);
    try {
      const photo = await shrinkImage(file);
      setDraft({ photo, preview: URL.createObjectURL(photo) });
    } catch {
      discard();
      setNotice({ ok: false, text: "No pudimos usar esa foto. Probá con una JPG, PNG o WebP." });
    }
  }

  async function publish() {
    if (!draft) return;
    setBusy(true);
    setNotice(null);
    const failure = await publishStory(businessId, draft.photo, caption);
    if (!failure) {
      discard();
      await reload();
    }
    setBusy(false);
    setNotice(failure ? { ok: false, text: failure } : { ok: true, text: "Historia publicada. Se ve durante 24 horas." });
  }

  async function remove(story: Story) {
    setBusy(true);
    setNotice(null);
    const failure = await deleteStory(story);
    if (!failure) setStories((list) => list.filter((item) => item.id !== story.id));
    setConfirming("");
    setBusy(false);
    setNotice(failure ? { ok: false, text: failure } : { ok: true, text: "Historia borrada." });
  }

  return (
    <section data-testid="stories-card" className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
      <h2 className="panel-title">Mis historias</h2>
      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Una foto con un texto corto que se ve 24 horas. Publicá solo fotos de personas que te dieron permiso.
      </p>

      {!isSupabaseConfigured ? (
        <p className="panel-item mt-4 p-3 text-sm">En modo ejemplo no se pueden subir historias.</p>
      ) : status === "failed" ? (
        <p role="alert" className="panel-item mt-4 p-3 text-sm">
          No pudimos leer tus historias. Probá de nuevo en un rato.
        </p>
      ) : status === "loading" ? (
        <p role="status" className="mt-4 text-sm text-[var(--ui-muted)]">Cargando tus historias...</p>
      ) : (
        <div className="theme-panel mt-4 grid gap-4">
          <p data-testid="stories-count" className="text-sm font-semibold">
            {stories.length} de {FREE_ACTIVE_STORIES} activas
          </p>

          {stories.length > 0 && (
            <ul className="grid gap-3">
              {stories.map((story) => (
                <li key={story.id} data-testid="own-story" className="panel-item flex flex-wrap items-center gap-3 p-3">
                  <img src={story.url} alt="" className="h-16 w-12 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="[overflow-wrap:anywhere]">{story.caption || "Sin texto"}</p>
                    <p className="text-sm text-[var(--ui-muted)]">{hoursLeft(story)}</p>
                  </div>
                  {confirming === story.id ? (
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => remove(story)} className="ui-btn ui-btn-sm ui-btn-primary">
                        Sí, borrar
                      </button>
                      <button type="button" disabled={busy} onClick={() => setConfirming("")} className="ui-btn ui-btn-sm ui-btn-outline">
                        No
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirming(story.id)} className="ui-btn ui-btn-sm ui-btn-outline">
                      Borrar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div>
            <label htmlFor={`${id}-photo`} className="text-sm font-semibold">
              Foto de la historia
            </label>
            <input
              ref={fileRef}
              id={`${id}-photo`}
              data-testid="story-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={pick}
              className="ui-field panel-field mt-2 w-full min-w-0 py-2 text-sm"
            />
          </div>

          {draft && (
            <>
              <img src={draft.preview} alt="Vista previa de tu historia" data-testid="story-preview" className="max-h-72 justify-self-start rounded-xl object-contain" />
              <div>
                <label htmlFor={`${id}-caption`} className="text-sm font-semibold">
                  Texto (opcional, hasta {MAX_CAPTION} letras)
                </label>
                <input
                  id={`${id}-caption`}
                  data-testid="story-text"
                  type="text"
                  maxLength={MAX_CAPTION}
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  className="ui-field panel-field mt-2"
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={publish} disabled={busy} className="ui-btn ui-btn-primary disabled:cursor-wait disabled:opacity-60">
                  {busy && <Spinner />}
                  {busy ? "Publicando..." : "Publicar historia"}
                </button>
                <button type="button" onClick={discard} disabled={busy} className="ui-btn ui-btn-outline">
                  Cancelar
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div aria-live="polite">
        {notice && (
          <p role={notice.ok ? "status" : "alert"} data-testid="stories-notice" className={`panel-item mt-3 p-3 text-sm font-semibold ${notice.ok ? "" : "text-red-300"}`}>
            {notice.text}
          </p>
        )}
      </div>
    </section>
  );
}
