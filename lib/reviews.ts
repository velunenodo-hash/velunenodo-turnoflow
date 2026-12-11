// Reseñas (docs/resenas.md). Quien reseña ingresa con email y código, en una sesión aparte:
// así no se pisa la sesión del dueño de un negocio abierta en el mismo navegador.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { withTimeout } from "./storage";
import { isSupabaseConfigured, supabase } from "./supabase";

export const CODE_LENGTH = 8;
export const MAX_COMMENT = 600;

let client: SupabaseClient | null = null;

export function reviewClient(): SupabaseClient {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://sin-configurar.invalid",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sin-configurar",
    { auth: { storageKey: "tf-resena", detectSessionInUrl: false } }
  );
  return client;
}

type Result = { ok: true } | { ok: false; message: string };

const UNAVAILABLE = "Las reseñas no están disponibles en este momento.";
const NO_ANSWER = "No pudimos conectar con el servidor. Probá de nuevo en un momento.";

export async function reviewerEmail(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data } = await withTimeout(reviewClient().auth.getSession(), 8000);
    return data.session?.user.email ?? null;
  } catch {
    return null;
  }
}

export async function sendCode(email: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: false, message: UNAVAILABLE };
  try {
    const { error } = await withTimeout(reviewClient().auth.signInWithOtp({ email: email.trim() }), 10000);
    if (!error) return { ok: true };
    if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
      return { ok: false, message: "Pediste varios códigos seguidos. Esperá unos minutos y probá de nuevo." };
    }
    if (error.code === "otp_disabled" || error.code === "signup_disabled" || error.code === "email_provider_disabled") {
      return { ok: false, message: "El ingreso con código por email todavía no está activado. Probá más adelante." };
    }
    return { ok: false, message: "No pudimos mandar el código. Revisá el email y probá de nuevo." };
  } catch {
    return { ok: false, message: NO_ANSWER };
  }
}

export async function verifyCode(email: string, code: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: false, message: UNAVAILABLE };
  try {
    const { error } = await withTimeout(
      reviewClient().auth.verifyOtp({ email: email.trim(), token: code, type: "email" }),
      10000
    );
    return error ? { ok: false, message: "El código no es correcto o venció. Revisalo o pedí uno nuevo." } : { ok: true };
  } catch {
    return { ok: false, message: NO_ANSWER };
  }
}

export type CreateReviewResult =
  | { status: "ok" | "already" | "expired" | "not-allowed" | "session" }
  | { status: "error"; message: string };

export async function createReview(token: string, rating: number, comment: string): Promise<CreateReviewResult> {
  if (!isSupabaseConfigured) return { status: "error", message: UNAVAILABLE };
  // Un código mal copiado no es un identificador válido: ni se consulta.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) return { status: "not-allowed" };
  try {
    const { error } = await withTimeout(
      Promise.resolve(reviewClient().rpc("create_review", { p_token: token, p_rating: rating, p_comment: comment.trim() })),
      10000
    );
    if (!error) return { status: "ok" };
    if (error.code === "23505" || /ya (tiene|enviaste|existe)/i.test(error.message)) return { status: "already" };
    if (/venci/i.test(error.message)) return { status: "expired" };
    if (/no se puede rese/i.test(error.message)) return { status: "not-allowed" };
    if (/ingresar/i.test(error.message) || error.code === "PGRST301") return { status: "session" };
    return { status: "error", message: "No pudimos publicar tu reseña. Probá de nuevo en un momento." };
  } catch {
    return { status: "error", message: "El servidor no respondió. Probá de nuevo en un momento." };
  }
}

/** "Camila Pérez" → "Camila P." (igual que la base). */
export function shortName(full: string): string {
  const [first = "", second] = full.trim().split(/\s+/);
  return second ? `${first} ${second[0]}.` : first;
}

export type Review = {
  id: number;
  displayName: string;
  serviceName: string | null;
  rating: number;
  comment: string | null;
  reply: string | null;
  createdAt: string;
  /** Foto de perfil de quien opinó (todavía no se pide: las cuentas de clientes vienen después). */
  fotoUrl?: string | null;
};

export type BusinessReviews = { reviews: Review[]; rating: { average: number; total: number } | null };

type ReviewRow = Record<"id" | "display_name" | "service_name" | "rating" | "comment" | "reply" | "created_at", unknown>;

function toReview(row: ReviewRow): Review {
  return {
    id: Number(row.id),
    displayName: String(row.display_name ?? ""),
    serviceName: (row.service_name as string | null) ?? null,
    rating: Math.min(5, Math.max(1, Math.round(Number(row.rating) || 1))),
    comment: (row.comment as string | null) ?? null,
    reply: (row.reply as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

// Reseñas publicadas de un negocio. null si la base falla o no está: la sección no se muestra.
export async function getBusinessReviews(businessId: number): Promise<BusinessReviews | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const [list, ratings] = await withTimeout(
      Promise.all([
        Promise.resolve(
          supabase
            .from("reviews")
            .select("id, display_name, service_name, rating, comment, reply, created_at")
            .eq("business_id", businessId)
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(50)
        ),
        Promise.resolve(supabase.from("business_ratings").select("total, average").eq("business_id", businessId)),
      ]),
      5000
    );
    if (list.error || !Array.isArray(list.data)) return null;
    const summary = ratings.error ? undefined : ratings.data?.[0];
    return {
      reviews: list.data.map(toReview),
      rating: summary ? { total: Number(summary.total), average: Number(summary.average) } : null,
    };
  } catch {
    return null;
  }
}

export const MIN_REASON = 3;
export const MAX_REASON = 300;

export async function reportReview(reviewId: number, reason: string): Promise<Result> {
  const failed = "No pudimos enviar el reporte. Probá de nuevo en un momento.";
  if (!isSupabaseConfigured) return { ok: false, message: failed };
  try {
    const { error } = await withTimeout(
      Promise.resolve(reviewClient().rpc("report_review", { p_review_id: reviewId, p_reason: reason.trim() })),
      10000
    );
    return error ? { ok: false, message: failed } : { ok: true };
  } catch {
    return { ok: false, message: failed };
  }
}

const DAY_MS = 86_400_000;

/** "hoy", "hace 3 días", "hace 2 meses" */
export function relativeDate(iso: string, now = Date.now()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  const days = Math.max(0, Math.floor((now - time) / DAY_MS));
  const format = new Intl.RelativeTimeFormat("es-AR", { numeric: "auto" });
  if (days < 30) return format.format(-days, "day");
  if (days < 365) return format.format(-Math.floor(days / 30), "month");
  return format.format(-Math.floor(days / 365), "year");
}

// ---- Panel del dueño: leer y responder (con la sesión del negocio, no la de quien reseña) ----

export const MAX_REPLY = 600;

// Las reseñas publicadas de su negocio. null si no se pudieron leer.
export async function getOwnerReviews(businessId: number): Promise<Review[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await withTimeout(
      Promise.resolve(
        supabase
          .from("reviews")
          .select("id, display_name, service_name, rating, comment, reply, created_at")
          .eq("business_id", businessId)
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(200)
      ),
      8000
    );
    return error || !Array.isArray(data) ? null : data.map(toReview);
  } catch {
    return null;
  }
}

async function ownerCall(name: string, args: Record<string, unknown>, failed: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: false, message: failed };
  try {
    const { data, error } = await withTimeout(Promise.resolve(supabase.rpc(name, args)), 10000);
    // La función devuelve false si la reseña no es de un negocio propio.
    return error || data === false ? { ok: false, message: failed } : { ok: true };
  } catch {
    return { ok: false, message: failed };
  }
}

export const replyToReview = (reviewId: number, reply: string) =>
  ownerCall("reply_to_review", { p_review_id: reviewId, p_reply: reply.trim() }, "No pudimos guardar tu respuesta. Probá de nuevo en un momento.");

export const reportReviewAsOwner = (reviewId: number, reason: string) =>
  ownerCall("report_review", { p_review_id: reviewId, p_reason: reason.trim() }, "No pudimos enviar el reporte. Probá de nuevo en un momento.");

// Turnos de su negocio que ya tienen una reseña (cualquier estado): el panel no deja cambiarlos ni borrarlos.
// null si no se pudo leer (entonces no se bloquea nada por reseña recibida).
export async function getReviewedAppointmentIds(businessId: number): Promise<number[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await withTimeout(
      Promise.resolve(supabase.from("reviews").select("appointment_id").eq("business_id", businessId).limit(1000)),
      8000
    );
    if (error || !Array.isArray(data)) return null;
    return data.map((row) => Number((row as { appointment_id: unknown }).appointment_id)).filter((id) => Number.isFinite(id) && id > 0);
  } catch {
    return null;
  }
}
