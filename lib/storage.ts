import { Appointment, appointments } from "../data/appointments";
import { business } from "../data/business";
import { staffServiceIds } from "./staffServices";
import { isSupabaseConfigured, supabase } from "./supabase";

export const SUPABASE_TIMEOUT_MS = 6000;

// Si Supabase no responde (por ejemplo, proyecto pausado), no esperamos para siempre.
export function withTimeout<T>(promise: Promise<T>, ms = SUPABASE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Supabase tardó demasiado en responder")), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); }
    );
  });
}

const NOT_CONFIGURED = new Error("Supabase no está configurado");

type SaveError = { message: string; code?: string };

// Si la base no deja tocar un turno (permisos, sesión vencida o turno borrado) no devuelve error:
// simplemente no cambia ninguna fila. Por eso se pide la fila afectada y se trata como falla.
const NO_ROWS: SaveError = { code: "no_rows", message: "No se modificó ningún turno" };

function saveFailureReason(error: SaveError) {
  if (error.code === "23505") return "ese profesional ya tiene otro turno en ese horario.";
  if (error.code === "42501" || error.code === NO_ROWS.code) {
    return "la base no aceptó el cambio. Recargá la página; si sigue igual, cerrá sesión y volvé a ingresar.";
  }
  // Sesión vencida: la base la rechaza con "JWT expired" (PGRST301/PGRST303).
  if (error.code === "PGRST301" || error.code === "PGRST303" || /jwt/i.test(error.message)) {
    return "tu sesión venció. Cerrá sesión y volvé a ingresar.";
  }
  if (/fetch|network|load failed/i.test(error.message)) {
    return "no hay conexión con el servidor. Revisá tu internet y probá de nuevo.";
  }
  return error.message;
}

// Espera el resultado de un cambio: devuelve null si se guardó, o el mensaje para mostrar si no.
export async function getSaveFailure(request: Promise<{ error: SaveError | null }>): Promise<string | null> {
  try {
    const { error } = await withTimeout(request);
    return error ? `No se pudo guardar: ${saveFailureReason(error)}` : null;
  } catch {
    return "No se pudo guardar: el servidor no respondió a tiempo. Recargá la página para ver cómo quedó antes de probar otra vez.";
  }
}


const APPOINTMENTS_KEY = "turnoflow-appointments";
const SERVICES_KEY = "turnoflow-services";
const STAFF_KEY = "turnoflow-staff";

export function getAppointments(): Appointment[] {
  if (typeof window === "undefined") {
    return appointments;
  }

  const savedAppointments = localStorage.getItem(APPOINTMENTS_KEY);

  return savedAppointments ? JSON.parse(savedAppointments) : appointments;
}

export function saveAppointments(updatedAppointments: Appointment[]) {
  localStorage.setItem(
    APPOINTMENTS_KEY,
    JSON.stringify(updatedAppointments)
  );
}

export function getServices() {
  if (typeof window === "undefined") {
    return business.services;
  }

  const savedServices = localStorage.getItem(SERVICES_KEY);

  return savedServices ? JSON.parse(savedServices) : business.services;
}

export function saveServices(updatedServices: typeof business.services) {
  localStorage.setItem(SERVICES_KEY, JSON.stringify(updatedServices));
}

export function getStaff() {
  if (typeof window === "undefined") {
    return business.staff;
  }

  const savedStaff = localStorage.getItem(STAFF_KEY);

  return savedStaff ? JSON.parse(savedStaff) : business.staff;
}

export function saveStaff(updatedStaff: typeof business.staff) {
  localStorage.setItem(STAFF_KEY, JSON.stringify(updatedStaff));
}

export async function testSupabaseConnection() {
  const { data, error } = await supabase.from("appointments").select("*");

  console.log("DATA:", data);
  console.log("ERROR:", error);
}

export async function createAppointmentInSupabase(appointment: Appointment, businessId: number) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  // El id lo genera la base solo.
  const { data, error } = await supabase.from("appointments").insert({
    business_id: businessId,
    customer: appointment.customer,
    date: appointment.date,
    time: appointment.time,
    status: appointment.status,
    service_id: appointment.serviceId,
    staff_id: appointment.staffId,
  });

  console.log("SUPABASE INSERT DATA:", data);
  console.log("SUPABASE INSERT ERROR:", error);

  return { data, error };
}

export async function updateAppointmentInSupabase(appointment: Appointment) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({
      customer: appointment.customer,
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
      service_id: appointment.serviceId,
      staff_id: appointment.staffId,
    })
    .eq("id", appointment.id)
    .select("id");

  console.log("SUPABASE APPOINTMENT UPDATE:", data);
  console.log("SUPABASE APPOINTMENT UPDATE ERROR:", error);

  return { data, error: error ?? (data?.length ? null : NO_ROWS) };
}

export async function getAppointmentsFromSupabase(businessId: number): Promise<Appointment[]> {
  if (!isSupabaseConfigured) {
    throw NOT_CONFIGURED;
  }

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("business_id", businessId);

  if (error) {
    throw new Error(`Supabase respondió con error en "appointments": ${error.message}`);
  }

  return (data ?? []).map((appointment) => ({
    id: appointment.id,
    customer: appointment.customer,
    customerPhone: appointment.customer_phone ?? undefined,
    date: appointment.date,
    time: appointment.time,
    status: appointment.status,
    serviceId: appointment.service_id,
    staffId: appointment.staff_id,
  }));
}

export async function getServicesFromSupabase(businessId: number) {
  if (!isSupabaseConfigured) {
    throw NOT_CONFIGURED;
  }

  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("business_id", businessId);

  if (error) {
    throw new Error(`Supabase respondió con error en "services": ${error.message}`);
  }

  return (data ?? []).map((service) => ({
    id: service.id,
    name: service.name,
    duration: service.duration,
    price: service.price,
  }));
}

export async function updateServiceInSupabase(
  id: number,
  duration: number,
  price: number
) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase
    .from("services")
    .update({
      duration,
      price,
    })
    .eq("id", id);

  console.log("SUPABASE SERVICE UPDATE:", data);
  console.log("SUPABASE SERVICE ERROR:", error);

  return { data, error };
}

export async function getStaffFromSupabase(businessId: number) {
  if (!isSupabaseConfigured) {
    throw NOT_CONFIGURED;
  }

  const { data, error } = await supabase
    .from("staff")
    .select("*")
    .eq("business_id", businessId);

  if (error) {
    throw new Error(`Supabase respondió con error en "staff": ${error.message}`);
  }

  return (data ?? []).map((employee) => ({
    id: employee.id,
    name: employee.name,
    workingHours: {
      start: employee.start_hour,
      end: employee.end_hour,
    },
    services: staffServiceIds(businessId, employee.id),
  }));
}

export async function updateStaffInSupabase(
  id: number,
  name: string,
  startHour: string,
  endHour: string
) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase
    .from("staff")
    .update({
      name,
      start_hour: startHour,
      end_hour: endHour,
    })
    .eq("id", id)
    .select("id");

  console.log("SUPABASE STAFF UPDATE:", data);
  console.log("SUPABASE STAFF ERROR:", error);

  // Sin permiso la base no da error: simplemente no cambia ninguna fila.
  return { data, error: error ?? (data?.length ? null : NO_ROWS) };
}

// Lo que el dueño cargó para su página pública (docs/editar-pagina.md). Vacío (null) = se usa el archivo.
export type BusinessPageRow = {
  description: string | null;
  whatsapp: string | null;
  address: string | null;
  accent: string | null;
};

// Devuelve null si el negocio no está en la base. Lanza si no se pudo leer.
export async function getBusinessPageFromSupabase(businessId: number): Promise<BusinessPageRow | null> {
  if (!isSupabaseConfigured) {
    throw NOT_CONFIGURED;
  }

  const { data, error } = await supabase
    .from("businesses")
    .select("description, whatsapp, address, accent")
    .eq("id", businessId)
    .limit(1);

  if (error) {
    throw new Error(`Supabase respondió con error en "businesses": ${error.message}`);
  }

  return (data?.[0] as BusinessPageRow | undefined) ?? null;
}

export async function updateBusinessPageInSupabase(businessId: number, fields: BusinessPageRow) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase.from("businesses").update(fields).eq("id", businessId).select("id");

  return { data, error: error ?? (data?.length ? null : NO_ROWS) };
}

export async function deleteAppointmentInSupabase(appointmentId: number) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", appointmentId)
    .select("id");

  console.log("SUPABASE APPOINTMENT DELETE:", data);
  console.log("SUPABASE APPOINTMENT DELETE ERROR:", error);

  return { data, error: error ?? (data?.length ? null : NO_ROWS) };
}

// Carga para el panel: a diferencia de los getters de arriba, NO cae en datos de ejemplo
// en silencio. Si algo falla, lanza un error con el motivo para que el panel lo muestre.
export async function loadDashboardDataFromSupabase(businessId: number) {
  if (!isSupabaseConfigured) {
    throw new Error("Faltan las claves de Supabase en este entorno");
  }

  const [appointments, services, staff] = await Promise.all([
    supabase.from("appointments").select("*").eq("business_id", businessId),
    supabase.from("services").select("*").eq("business_id", businessId),
    supabase.from("staff").select("*").eq("business_id", businessId),
  ]);

  const failed = [
    ["appointments", appointments.error],
    ["services", services.error],
    ["staff", staff.error],
  ].find(([, error]) => error) as [string, { message: string }] | undefined;

  if (failed) {
    throw new Error(`Supabase respondió con error en "${failed[0]}": ${failed[1].message}`);
  }

  return {
    appointments: (appointments.data ?? []).map((appointment) => ({
      id: appointment.id,
      customer: appointment.customer,
      customerPhone: appointment.customer_phone ?? undefined,
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
      serviceId: appointment.service_id,
      staffId: appointment.staff_id,
    })) as Appointment[],
    services: (services.data ?? []).map((service) => ({
      id: service.id,
      name: service.name,
      duration: service.duration,
      price: service.price,
    })),
    staff: (staff.data ?? []).map((employee) => ({
      id: employee.id,
      name: employee.name,
      workingHours: { start: employee.start_hour, end: employee.end_hour },
      // Solo los servicios que existen en la base, para mostrar sus nombres en el panel.
      services: staffServiceIds(businessId, employee.id).filter((id) =>
        (services.data ?? []).some((service) => service.id === id)
      ),
    })),
  };
}
