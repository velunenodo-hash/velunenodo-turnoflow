// Lo que hace el dueño con sus historias: listar, subir (achicando la foto antes) y borrar.
import { getSaveFailure, withTimeout } from "./storage";
import { MEDIA_BUCKET, toStory, type Story } from "./stories";
import { supabase } from "./supabase";

const MAX_SIDE = 1600;
const MAX_BYTES = 2 * 1024 * 1024;

// "…/object/public/media/1/stories/abc.jpg" → "1/stories/abc.jpg"
const pathOf = (url: string) => url.split(`/object/public/${MEDIA_BUCKET}/`)[1];

/** Dibuja la foto con el lado largo en 1600 px como mucho: pesa poco y pierde los datos de la cámara. */
export async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("sin canvas");
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
  if (!blob || blob.size > MAX_BYTES) throw new Error("foto demasiado pesada");
  return blob;
}

/** Las vigentes del negocio. De paso borra las vencidas (primero el archivo, después la fila). */
export async function loadOwnStories(businessId: number): Promise<Story[]> {
  const { data, error } = await withTimeout(
    Promise.resolve(
      supabase.from("stories").select("id, media_url, caption, expires_at").eq("business_id", businessId).order("id", { ascending: true }),
    ),
  );
  if (error) throw error;
  const all = (data ?? []).map(toStory);
  const expired = all.filter((story) => story.expiresAt <= Date.now());
  // La limpieza no traba la pantalla; si falla, se intenta la próxima vez.
  if (expired.length) void Promise.all(expired.map(deleteStory)).catch(() => {});
  return all.filter((story) => story.expiresAt > Date.now());
}

/** Devuelve null si se publicó, o el mensaje para mostrar. */
export async function publishStory(businessId: number, photo: Blob, caption: string): Promise<string | null> {
  const path = `${businessId}/stories/${crypto.randomUUID()}.jpg`;
  const bucket = supabase.storage.from(MEDIA_BUCKET);
  try {
    const upload = await withTimeout(bucket.upload(path, photo, { contentType: "image/jpeg" }), 20000);
    if (upload.error) return "No se pudo subir la foto. Probá de nuevo.";
  } catch {
    return "No se pudo subir la foto: el servidor no respondió a tiempo.";
  }
  const failure = await getSaveFailure(
    Promise.resolve(
      supabase.from("stories").insert({
        business_id: businessId,
        media_url: bucket.getPublicUrl(path).data.publicUrl,
        media_type: "image",
        caption: caption.trim() || null,
      }),
    ),
  );
  if (!failure) return null;
  await bucket.remove([path]).catch(() => {});
  return failure.includes("limite_historias") ? "Llegaste al máximo de tu plan. Borrá una para subir otra." : failure;
}

/** Primero la fila (deja de verse) y después el archivo. */
export async function deleteStory(story: Story): Promise<string | null> {
  const failure = await getSaveFailure(Promise.resolve(supabase.from("stories").delete().eq("id", Number(story.id))));
  const path = pathOf(story.url);
  if (!failure && path) await supabase.storage.from(MEDIA_BUCKET).remove([path]).catch(() => {});
  return failure;
}
