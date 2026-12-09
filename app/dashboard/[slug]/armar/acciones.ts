// Lo que lee y guarda el asistente de armado. Usa solo tablas y permisos que ya existen
// (docs/supabase-schema.md: el dueño edita su fila de `businesses` y escribe sus `services` y `staff`).
import { isSupabaseConfigured, supabase } from "../../../../lib/supabase";
import { getServicesFromSupabase, getStaffFromSupabase, withTimeout } from "../../../../lib/storage";

export type EstadoDelNegocio = {
  name: string | null;
  rubro: string | null;
  whatsapp: string | null;
  services: { id: number; name: string; duration: number; price: number }[];
  staff: { id: number; name: string; workingHours: { start: string | null; end: string | null } }[];
};

function falta() {
  return new Error("Faltan las claves de Supabase en este entorno");
}

export async function leerNegocio(businessId: number): Promise<EstadoDelNegocio> {
  if (!isSupabaseConfigured) throw falta();
  const [row, services, staff] = await withTimeout(
    Promise.all([
      Promise.resolve(supabase.from("businesses").select("*").eq("id", businessId).limit(1)),
      getServicesFromSupabase(businessId),
      getStaffFromSupabase(businessId),
    ]),
  );
  if (row.error) throw new Error(`Supabase respondió con error en "businesses": ${row.error.message}`);
  const negocio = (row.data?.[0] ?? {}) as { name?: string | null; rubro?: string | null; whatsapp?: string | null };
  return { name: negocio.name ?? null, rubro: negocio.rubro ?? null, whatsapp: negocio.whatsapp ?? null, services, staff };
}

// Sin permiso la base no da error al cambiar: simplemente no cambia ninguna fila.
async function cambiarNegocio(businessId: number, fields: Record<string, string>) {
  if (!isSupabaseConfigured) throw falta();
  const { data, error } = await withTimeout(Promise.resolve(supabase.from("businesses").update(fields).eq("id", businessId).select("id")));
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("La base no guardó el cambio (¿sesión de otro negocio?)");
}

export const guardarNombreYRubro = (businessId: number, name: string, rubro: string) => cambiarNegocio(businessId, { name, rubro });

export const guardarWhatsApp = (businessId: number, whatsapp: string) => cambiarNegocio(businessId, { whatsapp });

export async function crearServicios(businessId: number, services: { name: string; duration: number; price: number }[]) {
  if (!isSupabaseConfigured) throw falta();
  const { error } = await withTimeout(
    Promise.resolve(supabase.from("services").insert(services.map((service) => ({ ...service, business_id: businessId })))),
  );
  if (error) throw new Error(error.message);
}

export async function crearHorario(businessId: number, name: string, start: string, end: string) {
  if (!isSupabaseConfigured) throw falta();
  const { error } = await withTimeout(
    Promise.resolve(supabase.from("staff").insert({ business_id: businessId, name, start_hour: start, end_hour: end })),
  );
  if (error) throw new Error(error.message);
}
