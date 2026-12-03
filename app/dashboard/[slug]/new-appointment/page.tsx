"use client";

import Link from "next/link";
import { MAX_PERSON_NAME, cleanText, validatePersonName } from "../../../../lib/validation";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Appointment } from "../../../../data/appointments";
import { getBusinessBySlug } from "../../../../data/businesses";
import { toLocalISODate } from "../../../../lib/dates";
import { formatDateLong, formatPrice, formatTime } from "../../../../lib/format";
import { businessDbId } from "../../../../lib/dbIds";
import { getExampleDashboardData } from "../../../../lib/exampleData";
import { staffForService } from "../../../../lib/staffServices";
import { Spinner } from "../../../components/Loading";

import {
  createAppointmentInSupabase,
  getAppointmentsFromSupabase,
  getServicesFromSupabase,
  getStaffFromSupabase,
  withTimeout,
} from "../../../../lib/storage";
import { logWarning } from "../../../../lib/log";

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}`;
}

export default function NewAppointment() {
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();
  const site = getBusinessBySlug(slug);
  const businessId = businessDbId(slug) ?? 1;
  const [example] = useState(() => getExampleDashboardData(slug));

  const [clientName, setClientName] = useState("");
  const [services, setServices] = useState(example.services);
  const [staff, setStaff] = useState(example.staff);
  const [currentAppointments, setCurrentAppointments] = useState<Appointment[]>(
    example.appointments
  );
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(
    null
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(
    null
  );
  useEffect(() => {
    queueMicrotask(async () => {
      try {
        const [loadedAppointments, loadedServices, loadedStaff] =
          await withTimeout(
            Promise.all([
              getAppointmentsFromSupabase(businessId),
              getServicesFromSupabase(businessId),
              getStaffFromSupabase(businessId),
            ])
          );

        setCurrentAppointments(loadedAppointments);
        setServices(loadedServices);
        setStaff(loadedStaff);
      } catch (error) {
        logWarning("No se pudieron cargar los datos", error);
      }
    });
  }, [businessId]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => toLocalISODate());
  const [error, setError] = useState("");
  // Campo al que se refiere el aviso ("" si es un problema al guardar).
  const [errorField, setErrorField] = useState("");
  const fieldProps = (id: string) =>
    error && errorField === id ? { "aria-invalid": true, "aria-describedby": "turno-error" } : {};

  function fail(message: string, fieldId: string) {
    setError(message);
    setErrorField(fieldId);
    document.getElementById(fieldId)?.focus();
  }
  const [showSummary, setShowSummary] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const availableEmployees = staffForService(staff, selectedServiceId);

  const selectedService = services.find(
    (service) => service.id === selectedServiceId
  );

  const selectedEmployee = staff.find(
    (employee) => employee.id === selectedEmployeeId
  );

  const employeeAppointments = selectedEmployeeId
  ? currentAppointments.filter(
      (appointment) =>
        appointment.staffId === selectedEmployeeId &&
        appointment.date === selectedDate &&
        appointment.status !== "cancelled"
    )
  : [];

  const occupiedBlocks = employeeAppointments.map((appointment) => {
    const service = services.find(
      (service) => service.id === appointment.serviceId
    );

    const start = timeToMinutes(appointment.time);
    const end = start + (service?.duration ?? 0);

    return {
      start,
      end,
      label: `${formatTime(appointment.time)} - ${minutesToTime(end)}`,
    };
  });

  const availableTimes =
    selectedEmployee && selectedService
      ? (() => {
          const workStart = timeToMinutes(selectedEmployee.workingHours.start);
          const workEnd = timeToMinutes(selectedEmployee.workingHours.end);
          const duration = selectedService.duration;

          const result: string[] = [];
          let current = workStart;

          while (current + duration <= workEnd) {
            const candidateStart = current;
            const candidateEnd = current + duration;

            const hasConflict = occupiedBlocks.some((block) => {
              return candidateStart < block.end && candidateEnd > block.start;
            });

            if (!hasConflict) {
              result.push(minutesToTime(candidateStart));
              current = candidateEnd;
            } else {
              const conflictingBlock = occupiedBlocks.find((block) => {
                return candidateStart < block.end && candidateEnd > block.start;
              });

              current = conflictingBlock ? conflictingBlock.end : current + 30;
            }
          }

          return result;
        })()
      : [];

  async function handleCreateAppointment() {
    setError("");
    setErrorField("");
    setShowSummary(false);
    setSavedMessage("");

    const nameError = validatePersonName(clientName, "el nombre del cliente");
    if (nameError) {
      fail(nameError.replace(/^Escribí/, "Ingresá"), "turno-cliente");
      return;
    }

    if (!selectedService) {
      fail("Seleccioná un servicio.", "turno-servicio");
      return;
    }

    if (!selectedEmployee) {
      fail("Seleccioná una persona del equipo.", "turno-personal");
      return;
    }

    if (!selectedTime) {
      fail("Seleccioná un horario disponible.", "turno-horarios");
      return;
    }

    const newAppointment: Appointment = {
      id: 0, // lo asigna la base

      customer: cleanText(clientName),
      serviceId: selectedService.id,
      staffId: selectedEmployee.id,
      date: selectedDate,
      time: selectedTime,
      status: "confirmed",
    };

    setIsSaving(true);

    let saveError: { message: string } | null;

    try {
      ({ error: saveError } = await withTimeout(
        createAppointmentInSupabase(newAppointment, businessId)
      ));
    } catch {
      setIsSaving(false);
      setError("El servidor no respondió a tiempo. Mirá en el panel si el turno quedó guardado antes de probar otra vez.");
      return;
    }

    if (saveError) {
      setIsSaving(false);
      setError(
        saveError.message === "Supabase no está configurado"
          ? "No hay conexión con el sistema: este panel está en modo ejemplo y no guarda turnos."
          : "No se pudo guardar el turno. Probá de nuevo."
      );
      return;
    }

    router.push(`/dashboard/${slug}`);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-3xl">
        <Link href={`/dashboard/${slug}`} className="text-sm text-emerald-300">
          ← Volver al dashboard
        </Link>

        <div className="mt-6 rounded-2xl bg-slate-900 p-6">
          <p className="text-sm text-emerald-300">{site?.name}</p>

          <h1 className="mt-2 text-3xl font-bold">Nuevo turno</h1>

          <p className="mt-2 text-slate-400">
            Cargá los datos básicos del cliente, servicio, personal y horario.
          </p>

          <form className="mt-8 space-y-6">
            <div>
              <label htmlFor="turno-cliente" className="text-sm font-medium text-slate-300">
                Nombre del cliente
              </label>

              <input id="turno-cliente"
                {...fieldProps("turno-cliente")}
                type="text"
                value={clientName}
                onChange={(event) => {
                  setClientName(event.target.value);
                  setShowSummary(false);
                  setSavedMessage("");
                }}
                placeholder="Ej: María López"
                maxLength={MAX_PERSON_NAME}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="turno-servicio" className="text-sm font-medium text-slate-300">
                Servicio
              </label>

              <select id="turno-servicio"
                {...fieldProps("turno-servicio")}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none"
                onChange={(event) => {
                  const value = event.target.value;

                  setSelectedServiceId(value ? Number(value) : null);
                  setSelectedEmployeeId(null);
                  setSelectedTime(null);
                  setShowSummary(false);
                  setSavedMessage("");
                }}
              >
                <option value="">Seleccionar servicio</option>

                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} - {formatPrice(service.price)} - {service.duration} min
                  </option>
                ))}
              </select>

              {selectedService && (
                <div className="mt-3 rounded-xl bg-slate-800 p-4">
                  <p className="text-sm text-slate-400">
                    Duración del servicio
                  </p>

                  <p className="mt-1 font-semibold text-emerald-300">
                    {selectedService.duration} minutos
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="turno-personal" className="text-sm font-medium text-slate-300">
                Personal
              </label>

              <select id="turno-personal"
                {...fieldProps("turno-personal")}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none"
                value={selectedEmployeeId ?? ""}
                onChange={(event) => {
                  const value = event.target.value;

                  setSelectedEmployeeId(value ? Number(value) : null);
                  setSelectedTime(null);
                  setShowSummary(false);
                  setSavedMessage("");
                }}
              >
                <option value="">Seleccionar personal</option>

                {availableEmployees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} ({formatTime(employee.workingHours.start)} -{" "}
                    {formatTime(employee.workingHours.end)})
                  </option>
                ))}
              </select>

              {occupiedBlocks.length > 0 && (
                <div className="mt-4 rounded-xl bg-slate-800 p-4">
                  <p className="font-medium text-amber-300">
                    Horarios ocupados
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {occupiedBlocks.map((block) => (
                      <span
                        key={block.label}
                        className="rounded-full bg-red-400/10 px-3 py-1 text-sm text-red-300"
                      >
                        {block.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {availableTimes.length > 0 && (
                <div className="mt-4 rounded-xl bg-slate-800 p-4">
                  <p className="font-medium text-emerald-300">
                    Horarios disponibles
                  </p>

                  <div
                    id="turno-horarios"
                    role="group"
                    aria-label="Horarios disponibles"
                    tabIndex={-1}
                    {...(error && errorField === "turno-horarios" ? { "aria-describedby": "turno-error" } : {})}
                    className="mt-3 flex flex-wrap gap-2"
                  >
                    {availableTimes.map((time) => {
                      const isSelected = selectedTime === time;

                      return (
                        <button
                          key={time}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedTime(time);
                            setShowSummary(false);
                            setSavedMessage("");
                          }}
                          className={`rounded-full px-3 py-1 text-sm ${
                            isSelected
                              ? "bg-emerald-400 text-slate-950"
                              : "bg-emerald-400/10 text-emerald-300"
                          }`}
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="turno-fecha" className="text-sm font-medium text-slate-300">
                Fecha
              </label>

              <input id="turno-fecha"
                type="date"
                value={selectedDate}
                onChange={(event) => {
                  setSelectedDate(event.target.value);
                  setSelectedTime(null);
                  setShowSummary(false);
                  setSavedMessage("");
                }}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none"
              />

              {selectedDate && (
                <p className="mt-2 text-sm text-slate-400">{formatDateLong(selectedDate)}</p>
              )}
            </div>

            {selectedTime && (
              <div className="rounded-xl bg-emerald-400/10 p-4">
                <p className="text-sm text-slate-400">
                  Horario seleccionado
                </p>

                <p className="mt-1 font-semibold text-emerald-300">
                  {selectedTime}
                </p>
              </div>
            )}

            {error && (
              <div role="alert" id="turno-error" className="ui-appear rounded-xl bg-red-400/10 p-4 text-red-300">
                {error}
              </div>
            )}

            {savedMessage && (
              <div className="rounded-xl bg-emerald-400/10 p-4 text-emerald-300">
                {savedMessage}
              </div>
            )}

            {showSummary &&
              selectedService &&
              selectedEmployee &&
              selectedTime && (
                <div className="rounded-xl bg-slate-800 p-4">
                  <p className="font-semibold text-emerald-300">
                    Turno listo para crear
                  </p>

                  <div className="mt-3 space-y-1 text-sm text-slate-300">
                    <p>Cliente: {clientName}</p>
                    <p>Servicio: {selectedService.name}</p>
                    <p>Personal: {selectedEmployee.name}</p>
                    <p>Fecha: {formatDateLong(selectedDate)}</p>
                    <p>Horario: {selectedTime}</p>
                    <p>Precio: {formatPrice(selectedService.price)}</p>
                  </div>
                </div>
              )}

            <button
              type="button"
              onClick={handleCreateAppointment}
              disabled={isSaving}
              className="w-full rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60"
            >
              {isSaving && <Spinner />}
              {isSaving ? "Creando..." : "Crear turno"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}