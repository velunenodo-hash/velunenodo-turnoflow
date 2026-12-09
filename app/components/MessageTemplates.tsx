"use client";

import { DEFAULT_CANCELLATION_TEMPLATE, DEFAULT_CONFIRMATION_TEMPLATE, DEFAULT_RESCHEDULE_TEMPLATE, templateMessage } from "../../lib/whatsapp";

export type MessagePrefs = { confirmation: string; reschedule: string; cancellation: string };

const FIELDS: { key: keyof MessagePrefs; label: string; original: string }[] = [
  { key: "confirmation", label: "Mensaje de confirmación", original: DEFAULT_CONFIRMATION_TEMPLATE },
  { key: "reschedule", label: "Mensaje de cambio de horario", original: DEFAULT_RESCHEDULE_TEMPLATE },
  { key: "cancellation", label: "Mensaje de cancelación", original: DEFAULT_CANCELLATION_TEMPLATE },
];

// Los otros mensajes de WhatsApp (confirmación, cambio y cancelación). Como el recordatorio, se guardan solos en este navegador.
export default function MessageTemplates({
  prefs,
  onChange,
  example,
}: {
  prefs: MessagePrefs;
  onChange: (prefs: MessagePrefs) => void;
  example: { business: string; service: string; date: string };
}) {
  return (
    <section data-testid="message-templates" className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
      <h2 className="panel-title">Confirmación, cambios y cancelación</h2>

      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Podés usar {"{nombre}, {servicio}, {fecha}, {hora} y {negocio}"}. Se guardan en este navegador.
      </p>

      {FIELDS.map((field) => (
        <div key={field.key} className="mt-4">
          <label htmlFor={`template-${field.key}`} className="block text-sm font-semibold">
            {field.label}
          </label>

          <textarea
            id={`template-${field.key}`}
            rows={6}
            maxLength={600}
            value={prefs[field.key]}
            onChange={(event) => onChange({ ...prefs, [field.key]: event.target.value })}
            className="ui-field panel-field mt-2 min-h-36"
          />

          <p className="panel-item mt-2 whitespace-pre-wrap break-words p-4 text-sm">
            {templateMessage({ customer: "Ana", time: "10:00", ...example }, prefs[field.key], field.original)}
          </p>

          {prefs[field.key] !== field.original && (
            <button
              type="button"
              onClick={() => onChange({ ...prefs, [field.key]: field.original })}
              className="ui-btn ui-btn-sm ui-btn-outline mt-2"
            >
              Restaurar original
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
