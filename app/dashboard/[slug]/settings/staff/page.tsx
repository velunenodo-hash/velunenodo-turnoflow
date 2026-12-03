"use client";

import Link from "next/link";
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
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-5xl">
        <Link
          href={`/dashboard/${slug}/settings`}
          className="text-sm text-emerald-300"
        >
          ← Volver a configuración
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold">
            Personal
          </h1>

          <p className="mt-2 text-slate-400">
            Administrá empleados y horarios.
          </p>
        </div>

        {!isLoaded ? (
          <ListSkeleton label="Cargando personal..." className="mt-8" />
        ) : staff.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-white/25 p-6 text-center">
            <p className="font-semibold">Todavía no hay personal cargado</p>
            <p className="mt-1 text-sm text-slate-300">Cuando esté cargado, acá vas a poder cambiar sus horarios.</p>
            <Link
              href={`/dashboard/${slug}`}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-white/25 px-5 text-sm font-semibold"
            >
              Volver al panel
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {staff.map((employee) => (
              <div
                key={employee.id}
                className="rounded-2xl bg-slate-900 p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold">
                      {employee.name}
                    </h2>

                    <p className="mt-2 text-slate-400">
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
                    className="min-h-11 rounded-xl bg-sky-400/10 px-4 py-2 text-sm text-sky-300"
                  >
                    Editar
                  </button>
                </div>

                {editingStaffId === employee.id && (
                  <div className="mt-6 grid gap-4 md:grid-cols-3">
                    <div>
                      <label htmlFor={`personal-${employee.id}-nombre`} className="text-sm text-slate-300">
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
                        className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                      />
                    </div>

                    <div>
                      <label htmlFor={`personal-${employee.id}-inicio`} className="text-sm text-slate-300">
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
                        className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                      />
                    </div>

                    <div>
                      <label htmlFor={`personal-${employee.id}-fin`} className="text-sm text-slate-300">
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
                        className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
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
                      className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60 md:col-span-3"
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
      </section>
    </main>
  );
}