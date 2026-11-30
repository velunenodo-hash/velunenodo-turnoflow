// Turnos de ejemplo para los paneles de los negocios que todavía no usan Supabase.
// Son inventados y distintos para cada negocio. Las fechas se calculan a partir de hoy.
import { toLocalISODate } from "../lib/dates";
import { getAllServices, type Business } from "./businesses";

export type DemoAppointment = {
  id: number;
  customer: string;
  dayOffset: number; // 0 = hoy, 1 = mañana...
  date: string;
  time: string;
  status: "confirmed" | "pending" | "cancelled";
  serviceId: number; // id del sitio
  serviceName: string;
  price: number;
  staffId: number; // id del sitio
  staffName: string;
};

const customersBySlug: Record<string, string[]> = {
  "manos-de-seda": ["Valentina Ríos", "Agustina Mora", "Paula Benítez", "Julieta Sosa", "Noelia Paz"],
  "calma-masajes": ["Martín Duarte", "Carolina Vega", "Ezequiel Luna", "Romina Acuña", "Tomás Ibarra"],
  "piel-suave": ["Florencia Cabrera", "Daniela Ortiz", "Micaela Ferreyra", "Brenda Ledesma", "Rocío Pardo"],
  "brisa-spa": ["Antonella Gil", "Federico Salas", "Milagros Vera", "Lucas Herrera", "Pilar Domínguez"],
};

const times = ["10:00", "11:30", "13:00", "15:30", "17:00"];
const statuses: DemoAppointment["status"][] = ["confirmed", "pending", "confirmed", "cancelled", "confirmed"];
const dayOffsets = [0, 0, 0, 1, 2];

function isoDay(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toLocalISODate(d);
}

export function getDemoAppointments(business: Business): DemoAppointment[] {
  const customers = customersBySlug[business.slug] ?? [];
  const services = getAllServices(business);

  return customers.map((customer, index) => {
    const service = services[(index * 2 + 1) % services.length];
    const staff = business.staff[index % business.staff.length];

    return {
      id: index + 1,
      customer,
      dayOffset: dayOffsets[index],
      date: isoDay(dayOffsets[index]),
      time: times[index],
      status: statuses[index],
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      staffId: staff.id,
      staffName: staff.name,
    };
  });
}
