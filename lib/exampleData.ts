// Datos de ejemplo del panel de cada negocio. Se usan mientras Supabase carga y cuando no se puede
// usar la base (faltan claves, no responde o da error): ahí el panel avisa "MODO EJEMPLO".
import { business as glowDefaults } from "../data/business";
import { appointments as glowAppointments, type Appointment } from "../data/appointments";
import { getAllServices, getBusinessBySlug } from "../data/businesses";
import { getDemoAppointments } from "../data/demoAppointments";
import { serviceDbId, staffDbId } from "./dbIds";

export type PanelService = (typeof glowDefaults.services)[number];
export type PanelStaff = (typeof glowDefaults.staff)[number];

export type ExampleDashboardData = {
  appointments: Appointment[];
  services: PanelService[];
  staff: PanelStaff[];
};

function durationToMinutes(duration: string) {
  const hours = Number(duration.match(/(\d+)\s*h/)?.[1] ?? 0);
  const minutes = Number(duration.match(/(\d+)\s*min/)?.[1] ?? 0);
  return hours * 60 + minutes;
}

export function getExampleDashboardData(slug: string): ExampleDashboardData {
  const site = getBusinessBySlug(slug);

  if (!site || slug === "glowesthetic") {
    return {
      appointments: glowAppointments,
      services: glowDefaults.services,
      staff: glowDefaults.staff,
    };
  }

  const services = getAllServices(site);

  return {
    services: services.map((service) => ({
      id: serviceDbId(slug, service.id),
      name: service.name,
      duration: durationToMinutes(service.duration),
      price: service.price,
    })),
    staff: site.staff.map((member) => ({
      id: staffDbId(slug, member.id),
      name: member.name,
      services: services
        .filter((service) => service.staffIds.includes(member.id))
        .map((service) => serviceDbId(slug, service.id)),
      workingHours: member.workingHours,
    })),
    appointments: getDemoAppointments(site).map((appointment) => ({
      id: appointment.id,
      customer: appointment.customer,
      serviceId: serviceDbId(slug, appointment.serviceId),
      staffId: staffDbId(slug, appointment.staffId),
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
    })),
  };
}
