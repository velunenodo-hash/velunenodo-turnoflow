// Promedio de reseñas por negocio (vista business_ratings: solo desde 3 reseñas).
// Una sola consulta para todos; si la base no responde, se sigue sin calificaciones.
import { BUSINESS_DB_ID } from "./dbIds";
import { withTimeout } from "./storage";
import { isSupabaseConfigured, supabase } from "./supabase";

export type Rating = { average: number; total: number };
export type Ratings = Record<string, Rating>;

export const MIN_REVIEWS_FOR_AVERAGE = 3;

export const formatAverage = (value: number) => value.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export async function getRatings(): Promise<Ratings> {
  if (!isSupabaseConfigured) return {};
  try {
    const { data, error } = await withTimeout(
      Promise.resolve(supabase.from("business_ratings").select("business_id, total, average")),
      2000
    );
    if (error || !Array.isArray(data)) return {};
    const slugs = new Map(Object.entries(BUSINESS_DB_ID).map(([slug, id]) => [id, slug]));
    return Object.fromEntries(
      data.flatMap((row) => {
        const slug = slugs.get(Number(row.business_id));
        const total = Number(row.total);
        const average = Number(row.average);
        return slug && total >= MIN_REVIEWS_FOR_AVERAGE && average >= 1 ? [[slug, { total, average }]] : [];
      })
    );
  } catch {
    return {};
  }
}
