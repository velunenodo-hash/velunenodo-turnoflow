"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { ACCENTS, accentFromKey } from "../../lib/accents";
import { getBusinessBySlug } from "../../data/businesses";
import { TRACKS } from "../../lib/music";
import {
  ACCENT_OPTIONS,
  MAX_ADDRESS,
  MAX_DESCRIPTION,
  accentKeyOf,
  validatePageForm,
  type PageForm,
  type PageFormErrors,
} from "../../lib/editPage";
import {
  getBusinessPageFromSupabase,
  getSaveFailure,
  updateBusinessPageInSupabase,
  withTimeout,
} from "../../lib/storage";
import { Spinner } from "./Loading";
import { logWarning } from "../../lib/log";

type Notice = { ok: boolean; text: string };

// Lo que ven los clientes en la página del negocio: descripción, WhatsApp, dirección y color.
// Se guarda en la base; la página pública lo toma en menos de un minuto.
export default function EditPageCard({ slug, businessId, music }: { slug: string; businessId: number; music?: string }) {
  const [previewOpen, setPreviewOpen] = useState(true);
  const site = getBusinessBySlug(slug);
  const id = useId();
  const [form, setForm] = useState<PageForm>(() => ({
    description: site?.description ?? "",
    whatsapp: site?.whatsapp ?? "",
    address: site?.address ?? "",
    accent: accentKeyOf(site?.accent.main ?? ""),
  }));
  const [loaded, setLoaded] = useState(false);
  const [loadWarning, setLoadWarning] = useState(false);
  const [errors, setErrors] = useState<PageFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  // Lo que ya está guardado manda; lo que falta se completa con los datos de ejemplo.
  useEffect(() => {
    queueMicrotask(async () => {
      try {
        const row = await withTimeout(getBusinessPageFromSupabase(businessId));
        if (row) {
          setForm((current) => ({
            description: row.description?.trim() || current.description,
            whatsapp: row.whatsapp ?? current.whatsapp,
            address: row.address ?? current.address,
            accent: accentFromKey(row.accent) ? (row.accent as PageForm["accent"]) : current.accent,
          }));
        }
      } catch (error) {
        logWarning("No se pudo leer lo guardado de la página", error);
        setLoadWarning(true);
      } finally {
        setLoaded(true);
      }
    });
  }, [businessId]);

  function change(next: Partial<PageForm>) {
    setForm((current) => ({ ...current, ...next }));
    setNotice(null);
  }

  async function save() {
    const found = validatePageForm(form);
    setErrors(found);
    const first = (["description", "whatsapp", "address"] as const).find((field) => found[field]);
    if (first) {
      setNotice({ ok: false, text: "Revisá los datos marcados antes de guardar." });
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }

    setSaving(true);
    setNotice(null);
    const failure = await getSaveFailure(
      updateBusinessPageInSupabase(businessId, {
        description: form.description.trim() || null,
        whatsapp: form.whatsapp.trim(),
        address: form.address.trim(),
        accent: form.accent,
      })
    );
    setSaving(false);
    setNotice(
      failure
        ? { ok: false, text: failure }
        : { ok: true, text: "Se guardó. Tu página va a mostrar los cambios en menos de un minuto." }
    );
  }

  const accent = ACCENTS[form.accent];
  const remaining = MAX_DESCRIPTION - form.description.length;

  return (
    <section data-testid="edit-page-card" className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
      <h2 id="edit-page-title" tabIndex={-1} className="panel-title">
        Editar mi página
      </h2>

      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Cambiá lo que ven tus clientes en tu página. Si dejás un dato vacío, se usa el de ejemplo, salvo el WhatsApp y
        la dirección: vacíos, no se muestran.
      </p>

      {loadWarning && (
        <p data-testid="edit-page-load-warning" role="status" className="panel-item mt-3 p-3 text-sm">
          No pudimos leer lo que tenías guardado: se muestran los datos de ejemplo. Si guardás, se reemplaza lo anterior.
        </p>
      )}

      <div className="theme-panel mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
        {/* Vista previa en vivo: arriba y plegable en el celular, al costado en la compu */}
        <div className="min-w-0 lg:sticky lg:top-4 lg:order-last">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Así se va a ver</h3>
            <button
              type="button"
              aria-expanded={previewOpen}
              aria-controls={`${id}-preview`}
              onClick={() => setPreviewOpen((open) => !open)}
              className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4 lg:hidden"
            >
              {previewOpen ? "Ocultar vista previa" : "Mostrar vista previa"}
            </button>
          </div>
          <div
            id={`${id}-preview`}
            data-testid="edit-page-preview"
            data-accent={accent.main}
            className={`mt-2 min-w-0 rounded-2xl p-5 text-white [overflow-wrap:anywhere] ${previewOpen ? "" : "max-lg:hidden"}`}
            style={{ backgroundImage: `linear-gradient(135deg, ${accent.main}, ${accent.to})` }}
          >
            <p className="text-lg font-bold">{site?.name ?? "Tu negocio"}</p>
            <p className="mt-2 text-sm leading-6">
              {form.description.trim() || site?.description || "Acá va la descripción de tu negocio."}
            </p>
            {form.address.trim() && <p data-testid="preview-address" className="mt-3 text-sm font-semibold">Dirección: {form.address.trim()}</p>}
            {form.whatsapp.trim() && <p data-testid="preview-whatsapp" className="mt-1 text-sm font-semibold">WhatsApp: {form.whatsapp.trim()}</p>}
            {music && (
              <p data-testid="preview-music" className="mt-1 text-sm">
                Música en Explorar: {TRACKS.find((track) => track.id === music)?.label}
              </p>
            )}
            <span
              className="mt-4 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
              style={{ backgroundColor: accent.soft, color: "#0f172a" }}
            >
              Ver horarios y reservar
            </span>
          </div>
        </div>

        <div className="grid min-w-0 gap-4">
        <div>
          <label htmlFor={`${id}-description`} className="text-sm font-semibold">
            Descripción
          </label>
          <textarea
            id={`${id}-description`}
            data-testid="edit-page-description"
            rows={4}
            value={form.description}
            onChange={(event) => change({ description: event.target.value })}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={`${id}-description-help`}
            className="ui-field panel-field mt-2 min-h-28"
          />
          <p
            id={`${id}-description-help`}
            data-testid="edit-page-count"
            className="mt-1 text-sm text-[var(--ui-muted)]"
          >
            {remaining >= 0 ? `Te quedan ${remaining} de ${MAX_DESCRIPTION} letras.` : `Te pasaste por ${-remaining} (máximo ${MAX_DESCRIPTION} letras).`}
          </p>
          {errors.description && (
            <p data-testid="edit-page-description-error" className="mt-1 text-sm font-semibold text-red-300">
              {errors.description}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-whatsapp`} className="text-sm font-semibold">
            WhatsApp
          </label>
          <input
            id={`${id}-whatsapp`}
            data-testid="edit-page-whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={30}
            value={form.whatsapp}
            onChange={(event) => change({ whatsapp: event.target.value })}
            aria-invalid={Boolean(errors.whatsapp)}
            placeholder="11 5555-0000"
            className="ui-field panel-field mt-2"
          />
          {errors.whatsapp && (
            <p data-testid="edit-page-whatsapp-error" className="mt-1 text-sm font-semibold text-red-300">
              {errors.whatsapp}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-address`} className="text-sm font-semibold">
            Dirección
          </label>
          <input
            id={`${id}-address`}
            data-testid="edit-page-address"
            type="text"
            autoComplete="off"
            maxLength={MAX_ADDRESS + 40}
            value={form.address}
            onChange={(event) => change({ address: event.target.value })}
            aria-invalid={Boolean(errors.address)}
            placeholder="Calle y número"
            className="ui-field panel-field mt-2"
          />
          {errors.address && (
            <p data-testid="edit-page-address-error" className="mt-1 text-sm font-semibold text-red-300">
              {errors.address}
            </p>
          )}
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Color de tu página</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {ACCENT_OPTIONS.map((option) => (
              <label
                key={option.key}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm ${
                  form.accent === option.key
                    ? "panel-filter-selected font-semibold"
                    : "border-[var(--ui-border)] text-[var(--ui-muted)]"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-accent`}
                  data-testid={`accent-${option.key}`}
                  value={option.key}
                  checked={form.accent === option.key}
                  onChange={() => change({ accent: option.key })}
                />
                <i
                  aria-hidden="true"
                  className="block h-4 w-4 shrink-0 rounded-full border border-white/40"
                  style={{ backgroundImage: `linear-gradient(135deg, ${ACCENTS[option.key].main}, ${ACCENTS[option.key].to})` }}
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            data-testid="edit-page-save"
            onClick={save}
            disabled={saving || !loaded}
            className="ui-btn ui-btn-primary disabled:cursor-wait disabled:opacity-60"
          >
            {saving && <Spinner />}
            {saving ? "Guardando..." : "Guardar"}
          </button>

          <Link
            href={`/site/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="edit-page-link"
            className="ui-btn ui-btn-outline"
          >
            Ver mi página
          </Link>
        </div>

        <div aria-live="polite">
          {notice && (
            <p
              data-testid={notice.ok ? "edit-page-success" : "edit-page-error"}
              role={notice.ok ? "status" : "alert"}
              className={`panel-item p-3 text-sm font-semibold ${notice.ok ? "" : "text-red-300"}`}
            >
              {notice.text}
            </p>
          )}
        </div>
        </div>
      </div>
    </section>
  );
}
