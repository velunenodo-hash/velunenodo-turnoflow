"use client";

import {
  DEFAULT_REMINDER_TEMPLATE,
  reminderMessage,
  REMINDER_VARIABLES,
  type ReminderDay,
} from "../../lib/whatsapp";

export type ReminderPrefs = { template: string; day: ReminderDay };

const DAYS: { value: ReminderDay; label: string }[] = [
  { value: "mañana", label: "Los de mañana" },
  { value: "hoy", label: "Los de hoy" },
];

// El mensaje del recordatorio y a qué turnos avisar. Se guarda solo, en este navegador.
export default function ReminderSettings({
  prefs,
  onChange,
  example,
}: {
  prefs: ReminderPrefs;
  onChange: (prefs: ReminderPrefs) => void;
  /** Datos de muestra para la vista previa */
  example: { business: string; service: string; date: string };
}) {
  const preview = reminderMessage(
    { customer: "Ana", time: "10:00", status: "confirmed", ...example },
    prefs
  );

  return (
    <section data-testid="reminder-settings" className="panel-card mt-6 p-4 sm:mt-8 sm:p-6">
      <h2 className="panel-title">Mensaje de recordatorio</h2>

      <p className="mt-1 text-sm text-[var(--ui-muted)]">
        Es el texto que se abre en WhatsApp desde “Hoy”. Los cambios se guardan solos, en este navegador.
      </p>

      <fieldset className="theme-panel mt-4">
        <legend className="mb-2 text-sm font-semibold">¿A qué turnos avisar?</legend>

        <div className="grid grid-cols-2 gap-2 sm:flex">
          {DAYS.map((day) => (
            <label
              key={day.value}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-sm ${
                prefs.day === day.value
                  ? "panel-filter-selected font-semibold"
                  : "border-[var(--ui-border)] text-[var(--ui-muted)]"
              }`}
            >
              <input
                type="radio"
                name="reminder-day"
                value={day.value}
                checked={prefs.day === day.value}
                onChange={() => onChange({ ...prefs, day: day.value })}
              />
              {day.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label htmlFor="reminder-template" className="mt-4 block text-sm font-semibold">
        Tu mensaje
      </label>

      <textarea
        id="reminder-template"
        rows={5}
        maxLength={600}
        value={prefs.template}
        onChange={(event) => onChange({ ...prefs, template: event.target.value })}
        aria-describedby="reminder-help"
        className="ui-field panel-field mt-2 min-h-36"
      />

      <p id="reminder-help" className="mt-2 text-sm text-[var(--ui-muted)]">
        Podés usar {REMINDER_VARIABLES.map((name) => `{${name}}`).join(", ")}: se reemplazan con los datos de cada
        turno. Si lo dejás vacío, se usa el mensaje original.
      </p>

      <h3 className="mt-4 text-sm font-semibold">Así se va a ver</h3>

      <p data-testid="reminder-preview" className="panel-item mt-2 whitespace-pre-wrap break-words p-4 text-sm">
        {preview}
      </p>

      {prefs.template !== DEFAULT_REMINDER_TEMPLATE && (
        <div className="theme-panel mt-3 flex flex-col sm:items-start">
          <button
            type="button"
            onClick={() => onChange({ ...prefs, template: DEFAULT_REMINDER_TEMPLATE })}
            className="ui-btn ui-btn-sm ui-btn-outline"
          >
            Volver al mensaje original
          </button>
        </div>
      )}
    </section>
  );
}
