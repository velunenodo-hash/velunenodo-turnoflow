// Antes y después (tabla `before_after`, bucket `media`; ver docs/fotos-historias-antes-despues.md).
// Los negocios de ejemplo tienen un par dibujado; en uno real no se inventa nada.
import type { Business } from "../data/businesses";
import { BUSINESS_DB_ID } from "./dbIds";
import { shrinkImage } from "./ownerStories";
import { getSaveFailure, withTimeout } from "./storage";
import { MEDIA_BUCKET } from "./stories";
import { isSupabaseConfigured, supabase } from "./supabase";

export type BeforeAfterPair = { id: string; before: string; after: string; title: string };
export type BeforeAfterPairs = Record<string, BeforeAfterPair[]>;

export const MAX_TITLE = 60;
export const FREE_PAIRS = 6;

type Row = { id: number | string; business_id?: number | string; before_url: string; after_url: string; title: string };

const toPair = (row: Row): BeforeAfterPair => ({ id: String(row.id), before: row.before_url, after: row.after_url, title: row.title });

const COLUMNS = "id, business_id, before_url, after_url, title";

/** Pares por negocio, los más nuevos primero. Si la base falla, solo los de ejemplo. */
export async function getBeforeAfter(list: Business[]): Promise<BeforeAfterPairs> {
  const real: BeforeAfterPairs = {};
  if (isSupabaseConfigured) {
    try {
      const ids = list.flatMap((business) => BUSINESS_DB_ID[business.slug] ?? []);
      const { data, error } = await withTimeout(
        Promise.resolve(supabase.from("before_after").select(COLUMNS).in("business_id", ids).order("id", { ascending: false }).limit(200)),
        2000,
      );
      if (!error && Array.isArray(data)) {
        const slugs = new Map(Object.entries(BUSINESS_DB_ID).map(([slug, id]) => [id, slug]));
        for (const row of data as Row[]) {
          const slug = slugs.get(Number(row.business_id));
          if (slug) (real[slug] ??= []).push(toPair(row));
        }
      }
    } catch {
      // Sin base no hay pares reales: lo demás sigue igual.
    }
  }
  const result: BeforeAfterPairs = {};
  for (const business of list) {
    if (real[business.slug]) result[business.slug] = real[business.slug];
    else if (business.example) {
      result[business.slug] = [{ id: `ejemplo-${business.slug}`, before: "/demo/antes.svg", after: "/demo/despues.svg", title: "Trabajo de ejemplo (dibujo)" }];
    }
  }
  return result;
}

// ---- Panel del dueño ----

export async function loadOwnPairs(businessId: number): Promise<BeforeAfterPair[]> {
  const { data, error } = await withTimeout(
    Promise.resolve(supabase.from("before_after").select(COLUMNS).eq("business_id", businessId).order("id", { ascending: true })),
  );
  if (error) throw error;
  return ((data ?? []) as Row[]).map(toPair);
}

const pathOf = (url: string) => url.split(`/object/public/${MEDIA_BUCKET}/`)[1];

/** Devuelve null si se publicó, o el mensaje para mostrar. */
export async function publishPair(businessId: number, before: File, after: File, title: string, serviceId: number | null): Promise<string | null> {
  const bucket = supabase.storage.from(MEDIA_BUCKET);
  let photos: Blob[];
  try {
    photos = await Promise.all([shrinkImage(before), shrinkImage(after)]);
  } catch {
    return "No pudimos usar esas fotos. Probá con JPG, PNG o WebP.";
  }
  const paths = photos.map(() => `${businessId}/before-after/${crypto.randomUUID()}.jpg`);
  const clean = () => bucket.remove(paths).catch(() => {});
  try {
    const uploads = await withTimeout(Promise.all(photos.map((photo, i) => bucket.upload(paths[i], photo, { contentType: "image/jpeg" }))), 30000);
    if (uploads.some((upload) => upload.error)) {
      await clean();
      return "No se pudieron subir las fotos. Probá de nuevo.";
    }
  } catch {
    return "No se pudieron subir las fotos: el servidor no respondió a tiempo.";
  }
  const [beforeUrl, afterUrl] = paths.map((path) => bucket.getPublicUrl(path).data.publicUrl);
  const failure = await getSaveFailure(
    Promise.resolve(
      supabase.from("before_after").insert({ business_id: businessId, service_id: serviceId, before_url: beforeUrl, after_url: afterUrl, title: title.trim() }),
    ),
  );
  if (!failure) return null;
  await clean();
  return failure.includes("limite_antes_despues") ? "Llegaste al máximo de tu plan. Borrá una para subir otra." : failure;
}

/** Primero la fila (deja de verse) y después los archivos. */
export async function deletePair(pair: BeforeAfterPair): Promise<string | null> {
  const failure = await getSaveFailure(Promise.resolve(supabase.from("before_after").delete().eq("id", Number(pair.id))));
  const paths = [pathOf(pair.before), pathOf(pair.after)].filter(Boolean);
  if (!failure && paths.length) await supabase.storage.from(MEDIA_BUCKET).remove(paths).catch(() => {});
  return failure;
}
