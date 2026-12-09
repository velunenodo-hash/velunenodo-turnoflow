// Única fuente de los límites y funciones de cada plan (propuesta de docs/planes-y-precios.md y
// docs/planes-sql.md). El tope que de verdad se aplica vive en la base (tabla plan_limits).
import { isSupabaseConfigured, supabase } from "./supabase";
import { withTimeout } from "./storage";

import { NOMBRE_PLATAFORMA } from "./marca";
export const FREE_MONTHLY_BOOKINGS = 50;

export const PLAN_WHATSAPP_URL = "https://wa.me/5491157501801?text=Hola%2C%20quiero%20consultar%20por%20el%20plan%20pago%20de%20Velune%20Nodo";

/** Uso del plan gratis. `limit` null: sin tope. */
export type FreePlanUsage = { used: number; limit: number | null };

// Para el sitio público: true solo si la base dice que el negocio está en el plan gratis. Si la
// columna no existe o la base no responde, false (no se muestra la marca).
export async function isFreePlan(slug: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { data, error } = await withTimeout(Promise.resolve(supabase.from("businesses").select("plan").eq("slug", slug).limit(1)), 3000);
    return !error && (data?.[0] as { plan?: string } | undefined)?.plan === "gratis";
  } catch {
    return false;
  }
}

// Para el panel del dueño. Devuelve null en el plan pago y también si no se puede saber (la función
// no existe o la base falla): así nunca se bloquea nada por error.
export async function loadFreePlanUsage(businessId: number): Promise<FreePlanUsage | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await withTimeout(Promise.resolve(supabase.rpc("booking_usage", { p_business_id: businessId })));
    const row = (Array.isArray(data) ? data[0] : data) as { plan?: string; used?: number; monthly_limit?: number | null } | undefined;
    if (error || row?.plan !== "gratis") return null;
    return { used: Number(row.used) || 0, limit: typeof row.monthly_limit === "number" ? row.monthly_limit : null };
  } catch {
    return null;
  }
}

export type PlanRow = { feature: string; free: string; paid: string };

export const PLAN_ROWS: PlanRow[] = [
  { feature: "Turnos por mes", free: `Hasta ${FREE_MONTHLY_BOOKINGS}`, paid: "Sin límite" },
  { feature: "Profesionales", free: "A definir", paid: "A definir" },
  { feature: "Estadísticas", free: "No incluidas", paid: "Incluidas" },
  { feature: "Descargar turnos (CSV)", free: "No incluido", paid: "Incluido" },
  { feature: "Vista de la semana", free: "No incluida", paid: "Incluida" },
  { feature: "Marca en tu sitio", free: `Dice «Hecho con ${NOMBRE_PLATAFORMA}»`, paid: "Sin la marca" },
  { feature: "Recordatorios automáticos", free: "No incluidos", paid: "Próximamente" },
];
