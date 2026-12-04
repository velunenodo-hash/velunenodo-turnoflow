// Reseñas que flotan sobre la foto en el Explorar (tarea 190). Una sola consulta para todos los negocios:
// solo las publicadas (las ocultas no salen) y, si la base no responde, no se muestra nada.
import { BUSINESS_DB_ID } from "./dbIds";
import { withTimeout } from "./storage";
import { isSupabaseConfigured, supabase } from "./supabase";

export type ExploreReview = { id: number; name: string; rating: number; text: string };
export type ExploreReviews = Record<string, ExploreReview[]>;

const MAX_TEXT = 120;
const PER_BUSINESS = 6;
const MIN_RATING = 4;

function shortText(comment: string): string {
  const letters = Array.from(comment.trim().replace(/\s+/g, " "));
  return letters.length <= MAX_TEXT ? letters.join("") : `${letters.slice(0, MAX_TEXT - 1).join("").trimEnd()}…`;
}

export async function getExploreReviews(): Promise<ExploreReviews> {
  if (!isSupabaseConfigured) return {};
  try {
    const { data, error } = await withTimeout(
      Promise.resolve(
        supabase
          .from("reviews")
          .select("id, business_id, display_name, rating, comment, created_at")
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(300)
      ),
      2000
    );
    if (error || !Array.isArray(data)) return {};
    const slugs = new Map(Object.entries(BUSINESS_DB_ID).map(([slug, id]) => [id, slug]));
    // Las mejores primero y, con las mismas estrellas, las más recientes (así vienen de la base).
    const best = data
      .filter((row) => Number(row.rating) >= MIN_RATING && String(row.comment ?? "").trim())
      .sort((a, b) => Number(b.rating) - Number(a.rating));
    const result: ExploreReviews = {};
    for (const row of best) {
      const slug = slugs.get(Number(row.business_id));
      if (!slug) continue;
      const list = (result[slug] ??= []);
      if (list.length >= PER_BUSINESS) continue;
      list.push({
        id: Number(row.id),
        name: String(row.display_name ?? "").trim().split(/\s+/)[0],
        rating: Math.min(5, Math.round(Number(row.rating))),
        text: shortText(String(row.comment)),
      });
    }
    return result;
  } catch {
    return {};
  }
}
