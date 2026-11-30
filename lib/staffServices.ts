// Qué servicios hace cada profesional. La base no guarda esa relación: la fuente de verdad es
// data/businesses.ts (la misma que usa la reserva del sitio), traducida a los ids de Supabase.
import { getAllServices, getBusinessBySlug } from "../data/businesses";
import { BUSINESS_DB_ID, serviceDbId, staffDbId } from "./dbIds";

// Lista vacía = no sabemos qué hace (por ejemplo, alguien cargado solo en la base).
export function staffServiceIds(businessId: number, staffId: number): number[] {
  const slug = Object.keys(BUSINESS_DB_ID).find((key) => BUSINESS_DB_ID[key] === businessId);
  const site = slug ? getBusinessBySlug(slug) : undefined;
  const member = slug && site?.staff.find((m) => staffDbId(slug, m.id) === staffId);

  if (!slug || !site || !member) {
    return [];
  }

  return getAllServices(site)
    .filter((service) => service.staffIds.includes(member.id))
    .map((service) => serviceDbId(slug, service.id));
}

// Profesionales que se ofrecen para un servicio. Si nadie coincide (servicios viejos o cargados
// solo en la base), se ofrecen todos: nunca queda la lista vacía y sin poder crear el turno.
export function staffForService<T extends { services: number[] }>(staff: T[], serviceId: number | null): T[] {
  if (!serviceId) {
    return staff;
  }

  const matching = staff.filter(
    (employee) => employee.services.length === 0 || employee.services.includes(serviceId)
  );

  return matching.length > 0 ? matching : staff;
}
