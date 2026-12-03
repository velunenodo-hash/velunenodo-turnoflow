// Historias de 24 horas (tabla `stories` y bucket `media`, ver docs/fotos-historias-antes-despues.md).
// El público lee las vigentes; los negocios de ejemplo tienen historias dibujadas, definidas acá.
import type { Business } from "../data/businesses";
import { BUSINESS_DB_ID } from "./dbIds";
import { withTimeout } from "./storage";
import { isSupabaseConfigured, supabase } from "./supabase";

export type Story = { id: string; url: string; caption: string; expiresAt: number };
export type Stories = Record<string, Story[]>;

export const MAX_CAPTION = 120;
export const FREE_ACTIVE_STORIES = 3;
export const MEDIA_BUCKET = "media";

const HOUR = 3_600_000;

// Solo en negocios de ejemplo (en uno real no se inventa nada).
const EXAMPLES: Record<string, { image: string; caption: string }[]> = {
  "manos-de-seda": [
    { image: "gallery-1.svg", caption: "Así quedó el trabajo de hoy" },
    { image: "gallery-2.svg", caption: "Nuevos tonos de la semana" },
  ],
  "barberia-don-ciro": [{ image: "gallery-1.svg", caption: "Quedan turnos para esta tarde" }],
};

type Row = { id: number | string; business_id?: number | string; media_url: string; caption: string | null; expires_at: string };

export const toStory = (row: Row): Story => ({
  id: String(row.id),
  url: row.media_url,
  caption: row.caption ?? "",
  expiresAt: Date.parse(row.expires_at),
});

/** Historias vigentes por negocio, de la más vieja a la más nueva. Si la base falla, solo las de ejemplo. */
export async function getStories(list: Business[]): Promise<Stories> {
  const now = Date.now();
  const result: Stories = {};
  for (const business of list) {
    const examples = business.example ? EXAMPLES[business.slug] : undefined;
    if (examples) {
      result[business.slug] = examples.map((item, index) => ({
        id: `ejemplo-${business.slug}-${index}`,
        url: `/demo/${business.slug}/${item.image}`,
        caption: item.caption,
        expiresAt: now + 24 * HOUR,
      }));
    }
  }
  if (!isSupabaseConfigured) return result;

  try {
    const { data, error } = await withTimeout(
      Promise.resolve(
        supabase
          .from("stories")
          .select("id, business_id, media_url, caption, expires_at")
          .gt("expires_at", new Date(now).toISOString())
          .order("id", { ascending: true }),
      ),
      2000,
    );
    if (error || !Array.isArray(data)) return result;
    const slugs = new Map(Object.entries(BUSINESS_DB_ID).map(([slug, id]) => [id, slug]));
    for (const row of data as Row[]) {
      const slug = slugs.get(Number(row.business_id));
      const story = toStory(row);
      if (slug && story.expiresAt > now) result[slug] = [...(result[slug] ?? []), story];
    }
  } catch {
    // Sin base no hay historias reales: lo demás sigue igual.
  }
  return result;
}

export const hoursLeft = (story: Story, now = Date.now()) => {
  const left = story.expiresAt - now;
  return left >= HOUR ? `quedan ${Math.floor(left / HOUR)} h` : `quedan ${Math.max(1, Math.ceil(left / 60_000))} min`;
};
