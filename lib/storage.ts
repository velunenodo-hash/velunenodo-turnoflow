import { Appointment, appointments } from "../data/appointments";
import { business } from "../data/business";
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

// El panel real todavía es solo de Glow Esthetic (negocio 1 en Supabase). La tarea 10 lo hace multi-negocio.
const GLOW_BUSINESS_ID = 1;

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

export async function createAppointmentInSupabase(appointment: Appointment) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase.from("appointments").insert({
    id: appointment.id,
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
    .eq("id", appointment.id);

  console.log("SUPABASE APPOINTMENT UPDATE:", data);
  console.log("SUPABASE APPOINTMENT UPDATE ERROR:", error);

  return { data, error };
}

export async function getAppointmentsFromSupabase(): Promise<Appointment[]> {
  if (!isSupabaseConfigured) {
    return getAppointments();
  }

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("business_id", GLOW_BUSINESS_ID);

  if (error) {
    console.log("SUPABASE SELECT ERROR:", error);
    return getAppointments();
  }

  return data.map((appointment) => ({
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

export async function getServicesFromSupabase() {
  if (!isSupabaseConfigured) {
    return getServices();
  }

  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("business_id", GLOW_BUSINESS_ID);

  if (error) {
    console.log("SUPABASE SERVICES SELECT ERROR:", error);
    return getServices();
  }

  return data.map((service) => ({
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

export async function getStaffFromSupabase() {
  if (!isSupabaseConfigured) {
    return getStaff();
  }

  const { data, error } = await supabase
    .from("staff")
    .select("*")
    .eq("business_id", GLOW_BUSINESS_ID);

  if (error) {
    console.log("SUPABASE STAFF SELECT ERROR:", error);
    return getStaff();
  }

  return data.map((employee) => ({
    id: employee.id,
    name: employee.name,
    workingHours: {
      start: employee.start_hour,
      end: employee.end_hour,
    },
    services: [1, 2, 3],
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
    .eq("id", id);

  console.log("SUPABASE STAFF UPDATE:", data);
  console.log("SUPABASE STAFF ERROR:", error);

  return { data, error };
}

export async function deleteAppointmentInSupabase(appointmentId: number) {
  if (!isSupabaseConfigured) {
    return { data: null, error: NOT_CONFIGURED };
  }

  const { data, error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", appointmentId);

  console.log("SUPABASE APPOINTMENT DELETE:", data);
  console.log("SUPABASE APPOINTMENT DELETE ERROR:", error);

  return { data, error };
}

// Carga para el panel: a diferencia de los getters de arriba, NO cae en datos de ejemplo
// en silencio. Si algo falla, lanza un error con el motivo para que el panel lo muestre.
export async function loadDashboardDataFromSupabase() {
  if (!isSupabaseConfigured) {
    throw new Error("Faltan las claves de Supabase en este entorno");
  }

  const [appointments, services, staff] = await Promise.all([
    supabase.from("appointments").select("*").eq("business_id", GLOW_BUSINESS_ID),
    supabase.from("services").select("*").eq("business_id", GLOW_BUSINESS_ID),
    supabase.from("staff").select("*").eq("business_id", GLOW_BUSINESS_ID),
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
      services: [1, 2, 3],
    })),
  };
}
