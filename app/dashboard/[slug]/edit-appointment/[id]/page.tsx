"use client";

import Link from "next/link";
import { MAX_PERSON_NAME, cleanText, validatePersonName } from "../../../../../lib/validation";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Appointment } from "../../../../../data/appointments";
import { businessDbId } from "../../../../../lib/dbIds";
import { formatDateLong, formatPrice } from "../../../../../lib/format";
import { getExampleDashboardData } from "../../../../../lib/exampleData";
import { staffForService } from "../../../../../lib/staffServices";

import { FormSkeleton, Spinner } from "../../../../components/Loading";
import {
  getAppointmentsFromSupabase,
  getServicesFromSupabase,
  getStaffFromSupabase,
  getSaveFailure,
  withTimeout,
  updateAppointmentInSupabase,
} from "../../../../../lib/storage";
import { logWarning } from "../../../../../lib/log";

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

export default function EditAppointment() {
  const params = useParams();
  const router = useRouter();

  const slug = String(params.slug);
  const businessId = businessDbId(slug) ?? 1;
  const appointmentId = Number(params.id);
  const [example] = useState(() => getExampleDashboardData(slug));

  const [appointments, setAppointments] =
    useState<Appointment[]>(example.appointments);

  const [services, setServices] =
  useState(example.services);

  const [staff, setStaff] =
  useState(example.staff);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const [customer, setCustomer] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [status, setStatus] = useState<
    "confirmed" | "pending" | "cancelled"
  >("confirmed");

  const [serviceId, setServiceId] = useState<number | null>(null);
  const [staffId, setStaffId] = useState<number | null>(null);

  const [error, setError] = useState("");
  // El aviso queda asociado al campo que hay que corregir.
  const fieldProps = (about: "servicio" | "horario") =>
    error.includes(about) ? { "aria-invalid": true, "aria-describedby": "turno-error" } : {};
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
  queueMicrotask(async () => {
    try {
      const [loadedAppointments, loadedServices, loadedStaff] = await withTimeout(
        Promise.all([
          getAppointmentsFromSupabase(businessId),
          getServicesFromSupabase(businessId),
          getStaffFromSupabase(businessId),
        ])
      );
      setAppointments(loadedAppointments);
      setServices(loadedServices);
      setStaff(loadedStaff);
    } catch (error) {
      logWarning("No se pudieron cargar los datos del turno", error);
      setLoadFailed(true);
    } finally {
      setIsLoaded(true);
    }
  });
}, [businessId]);

  const appointment = appointments.find(
    (appointment) => appointment.id === appointmentId
  );

  useEffect(() => {
    queueMicrotask(() => {
      if (!appointment) {
        return;
      }

      setCustomer(appointment.customer);
      setDate(appointment.date);
      setTime(appointment.time);
      setStatus(appointment.status);
      setServiceId(appointment.serviceId);
      setStaffId(appointment.staffId);
    });
  }, [appointment]);

  async function handleSave() {
    const nameError = validatePersonName(customer, "el nombre del cliente");
    if (nameError) {
      setError(nameError);
      document.getElementById("turno-cliente")?.focus();
      return;
    }

    setIsSaving(true);

    const selectedService = services.find(
      (service) => service.id === serviceId
    );

    if (!selectedService) {
      setError("Seleccioná un servicio válido");
      document.getElementById("turno-servicio")?.focus();
      setIsSaving(false);
      return;      
    }

    const newStart = timeToMinutes(time);
    const newEnd = newStart + selectedService.duration;

    const conflictingAppointment = appointments.find((appointment) => {
      if (
        appointment.id === appointmentId ||
        appointment.staffId !== staffId ||
        appointment.date !== date ||
        appointment.status === "cancelled"
      ) {
        return false;
      }

      const appointmentService = services.find(
        (service) => service.id === appointment.serviceId
      );

      const existingStart = timeToMinutes(appointment.time);
      const existingEnd = existingStart + (appointmentService?.duration ?? 0);

      return newStart < existingEnd && newEnd > existingStart;
    });

    if (conflictingAppointment) {
      setError("Ese horario se superpone con otro turno de este empleado");
      document.getElementById("turno-hora")?.focus();
      setIsSaving(false);
      return;
    }

    const updatedAppointments = appointments.map((appointment) => {
      if (appointment.id !== appointmentId) {
        return appointment;
      }

      return {
        ...appointment,
        customer: cleanText(customer),
        date,
        time,
        status,
        serviceId: serviceId ?? appointment.serviceId,
        staffId: staffId ?? appointment.staffId,
      };
    });

    setError("");

    const updatedAppointment = updatedAppointments.find(
  (appointment) => appointment.id === appointmentId
);

    // Con datos de ejemplo no se escribe nada: podrían pisar un turno real.
    const failure = loadFailed
      ? "No se pudo guardar: no se pudieron cargar los datos reales de este turno. Volvé al panel e intentá de nuevo."
      : updatedAppointment
        ? await getSaveFailure(updateAppointmentInSupabase(updatedAppointment))
        : "No se pudo guardar: no encontramos el turno.";

    setIsSaving(false);

    // Si no se guardó, se queda en esta pantalla con lo escrito para poder reintentar.
    if (failure) {
      setError(failure);
      return;
    }

    router.push(`/dashboard/${slug}`);
  }

  const selectedService = services.find(
    (service) => service.id === serviceId
  );

  const endTime =
    selectedService && time
      ? minutesToTime(timeToMinutes(time) + selectedService.duration)
      : "";

  // Mientras no cambie el servicio, quien ya tiene el turno sigue en la lista.
  const matchingEmployees = staffForService(staff, serviceId);
  const availableEmployees = staff.filter(
    (employee) =>
      matchingEmployees.includes(employee) ||
      (employee.id === appointment?.staffId && serviceId === appointment.serviceId)
  );

  // Al cambiar de servicio, si la persona elegida no lo hace, pasa a la primera que sí:
  // así lo que se ve en la lista es lo que se guarda.
  function handleServiceChange(nextServiceId: number) {
    const options = staffForService(staff, nextServiceId);
    const keepsAppointment = nextServiceId === appointment?.serviceId && staffId === appointment.staffId;

    setServiceId(nextServiceId);

    if (!keepsAppointment && !options.some((employee) => employee.id === staffId)) {
      setStaffId(options[0]?.id ?? staffId);
    }
  }

  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
        <FormSkeleton label="Cargando turno..." />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-white">
      <section className="mx-auto max-w-3xl">
        <Link href={`/dashboard/${slug}`} className="text-sm text-emerald-300">
          ← Volver al dashboard
        </Link>

        <div className="mt-6 rounded-2xl bg-slate-900 p-6">
          <h1 className="text-3xl font-bold">Editar turno</h1>

          {!appointment ? (
            <p className="mt-6 text-red-300">Turno no encontrado.</p>
          ) : (
            <form className="mt-6 space-y-6">
              <div>
                <label htmlFor="turno-cliente" className="text-sm text-slate-300">Cliente</label>

                <input id="turno-cliente"
                  type="text"
                  value={customer}
                  onChange={(event) => setCustomer(event.target.value)}
                  maxLength={MAX_PERSON_NAME}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                />
              </div>

              <div>
                <label htmlFor="turno-servicio" className="text-sm text-slate-300">Servicio</label>

                <select id="turno-servicio"
                  {...fieldProps("servicio")}
                  value={serviceId ?? ""}
                  onChange={(event) => handleServiceChange(Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                >
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} - {formatPrice(service.price)} - {service.duration} min
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="turno-personal" className="text-sm text-slate-300">Empleado</label>

                <select id="turno-personal"
                  value={staffId ?? ""}
                  onChange={(event) => setStaffId(Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                >
                  {availableEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="turno-fecha" className="text-sm text-slate-300">Fecha</label>

                <input id="turno-fecha"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                />

                {date && <p className="mt-2 text-sm text-slate-400">{formatDateLong(date)}</p>}
              </div>

              <div>
                <label htmlFor="turno-hora" className="text-sm text-slate-300">Hora</label>

                {endTime && (
                  <div className="rounded-xl bg-emerald-400/10 p-4">
                    <p className="text-sm text-slate-400">
                      Este turno termina a
                    </p>

                    <p className="mt-1 font-semibold text-emerald-300">
                      {endTime}
                    </p>
                  </div>
                )}

                <input id="turno-hora"
                  {...fieldProps("horario")}
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                />
              </div>

              <div>
                <label htmlFor="turno-estado" className="text-sm text-slate-300">Estado</label>

                <select id="turno-estado"
                  value={status}
                  onChange={(event) =>
                    setStatus(
                      event.target.value as
                        | "confirmed"
                        | "pending"
                        | "cancelled"
                    )
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white"
                >
                  <option value="confirmed">Confirmado</option>
                  <option value="pending">Pendiente</option>
                  <option value="cancelled">Cancelado</option>
                </select>
              </div>

              {error && (
                <div
                  role="alert"
                  id="turno-error"
                  data-testid="save-error"
                  className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
                >
                  ❌ {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="w-full rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60"
              >
                {isSaving && <Spinner />}
                {isSaving ? "Guardando..." : "Guardar cambios"}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}