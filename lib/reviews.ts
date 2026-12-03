// Reseñas (docs/resenas.md). Quien reseña ingresa con email y código, en una sesión aparte:
// así no se pisa la sesión del dueño de un negocio abierta en el mismo navegador.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { withTimeout } from "./storage";
import { isSupabaseConfigured } from "./supabase";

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
