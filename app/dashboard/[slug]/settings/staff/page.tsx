"use client";

import Link from "next/link";
import { getBusinessBySlug } from "../../../../../data/businesses";
import SettingsShell from "../SettingsShell";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { businessDbId } from "../../../../../lib/dbIds";
import { getExampleDashboardData } from "../../../../../lib/exampleData";
import { formatTime } from "../../../../../lib/format";

import {
  getStaffFromSupabase,
  getSaveFailure,
  updateStaffInSupabase,
  withTimeout,
} from "../../../../../lib/storage";
import { MAX_PERSON_NAME, cleanText, validatePersonName } from "../../../../../lib/validation";
import { ListSkeleton, Spinner } from "../../../../components/Loading";
import { logWarning } from "../../../../../lib/log";

export default function StaffPage() {
  const { slug } = useParams<{ slug: string }>();
  const businessId = businessDbId(slug) ?? 1;
  const [staff, setStaff] = useState(() => getExampleDashboardData(slug).staff);
  const [editingStaffId, setEditingStaffId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  // Motivo por el que no se pudo guardar el horario de un profesional (o por el que no se deja guardar).
  const [saveError, setSaveError] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    queueMicrotask(async () => {
      try {
        const staffFromSupabase = await withTimeout(getStaffFromSupabase(businessId));

        setStaff(staffFromSupabase);
      } catch (error) {
        logWarning("No se pudo cargar el personal", error);
      } finally {
        setIsLoaded(true);
      }
    });
  }, [businessId]);

  return (
    <SettingsShell
      slug={slug}
      backHref={`/dashboard/${slug}/settings`}
      backLabel="Volver a Configuración"
      eyebrow={getBusinessBySlug(slug)?.name}
      title="Personal"
      subtitle="Administrá empleados y horarios."
    >
        {!isLoaded ? (
          <ListSkeleton label="Cargando personal..." />
        ) : staff.length === 0 ? (
          <div className="panel-empty">
            <p className="font-semibold">Todavía no hay personal cargado</p>
            <p className="mt-1 text-sm text-[var(--ui-muted)]">Cuando esté cargado, acá vas a poder cambiar sus horarios.</p>
            <Link
              href={`/dashboard/${slug}`}
              className="ui-btn ui-btn-outline ui-btn-sm mt-4"
            >
              Volver al panel
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {staff.map((employee) => (
              <div
                key={employee.id}
                className="panel-card p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="panel-title">
                      {employee.name}
                    </h2>

                    <p className="mt-1 text-[var(--ui-muted)]">
                      Horario: {formatTime(employee.workingHours.start)} - {formatTime(employee.workingHours.end)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSaveError(null);
                      setEditingStaffId(employee.id);
                    }}
                    id={`editar-employee-${employee.id}`}
                    aria-label={`Editar ${employee.name}`}
                    className="ui-btn ui-btn-outline ui-btn-sm shrink-0"
                  >
                    Editar
                  </button>
                </div>

                {editingStaffId === employee.id && (
                  <div className="mt-6 grid gap-4 md:grid-cols-3">
                    <div>
                      <label htmlFor={`personal-${employee.id}-nombre`} className="text-sm font-semibold text-[var(--ui-muted)]">
                        Nombre
                      </label>

                      <input autoFocus id={`personal-${employee.id}-nombre`}
                        type="text"
                        value={employee.name}
                        maxLength={MAX_PERSON_NAME}
                        onChange={(event) => {
                          const newName = event.target.value;

                          setStaff((currentStaff) =>
                            currentStaff.map((currentEmployee) =>
                              currentEmployee.id === employee.id
                                ? { ...currentEmployee, name: newName }
                                : currentEmployee
                            )
                          );
                        }}
                        className="ui-field panel-field mt-2 w-full"
                      />
                    </div>

                    <div>
                      <label htmlFor={`personal-${employee.id}-inicio`} className="text-sm font-semibold text-[var(--ui-muted)]">
                        Inicio
                      </label>

                      <input id={`personal-${employee.id}-inicio`}
                        type="time"
                        value={employee.workingHours.start}
                        onChange={(event) => {
                          const newStart = event.target.value;

                          setStaff((currentStaff) =>
                            currentStaff.map((currentEmployee) =>
                              currentEmployee.id === employee.id
                                ? {
                                    ...currentEmployee,
                                    workingHours: {
                                      ...currentEmployee.workingHours,
                                      start: newStart,
                                    },
                                  }
                                : currentEmployee
                            )
                          );
                        }}
                        className="ui-field panel-field mt-2 w-full"
                      />
                    </div>

                    <div>
                      <label htmlFor={`personal-${employee.id}-fin`} className="text-sm font-semibold text-[var(--ui-muted)]">
                        Fin
                      </label>

                      <input id={`personal-${employee.id}-fin`}
                        type="time"
                        value={employee.workingHours.end}
                        onChange={(event) => {
                          const newEnd = event.target.value;

                          setStaff((currentStaff) =>
                            currentStaff.map((currentEmployee) =>
                              currentEmployee.id === employee.id
                                ? {
                                    ...currentEmployee,
                                    workingHours: {
                                      ...currentEmployee.workingHours,
                                      end: newEnd,
                                    },
                                  }
                                : currentEmployee
                            )
                          );
                        }}
                        className="ui-field panel-field mt-2 w-full"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={async () => {
                        const { start, end } = employee.workingHours;

                        const nameError = validatePersonName(employee.name, "el nombre");
                        if (nameError) {
                          setSaveError({ id: employee.id, text: nameError });
                          return;
                        }

                        if (!start || !end) {
                          setSaveError({ id: employee.id, text: "Completá la hora de inicio y la de fin." });
                          return;
                        }

                        if (end <= start) {
                          setSaveError({ id: employee.id, text: "La hora de fin tiene que ser posterior a la de inicio." });
                          return;
                        }

                        setSaveError(null);
                        setIsSaving(true);

                        const failure = await getSaveFailure(
                          updateStaffInSupabase(employee.id, cleanText(employee.name), start, end)
                        );

                        setIsSaving(false);

                        if (failure) {
                          setSaveError({ id: employee.id, text: failure });
                          return;
                        }

                        setEditingStaffId(null);
                        document.getElementById(`editar-employee-${employee.id}`)?.focus();
                      }}
                      className="ui-btn ui-btn-primary disabled:cursor-wait disabled:opacity-60 md:col-span-3"
                    >
                      {isSaving && <Spinner />}
                      {isSaving ? "Guardando..." : "Guardar cambios"}
                    </button>

                    {saveError?.id === employee.id && (
                      <p data-testid="staff-save-error" role="alert" className="font-semibold text-red-300 md:col-span-3">
                        {saveError.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
    </SettingsShell>
  );
}