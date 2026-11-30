import { supabase, isSupabaseConfigured } from "./supabase";
import { withTimeout } from "./storage";

// Ingreso real de dueños con Supabase Auth (email + clave).
// Cada negocio tiene un dueño (businesses.owner_id = id del usuario).

export type SignInResult = { ok: true; slugs: string[] } | { ok: false; message: string };

// Negocios que tiene asignados un usuario. Devuelve null si no se pudo consultar.
export async function getOwnedSlugs(userId: string): Promise<string[] | null> {
  try {
    const { data, error } = await withTimeout(
      Promise.resolve(supabase.from("businesses").select("slug").eq("owner_id", userId))
    );
    if (error || !data) return null;
    return data.map((row) => row.slug as string);
  } catch {
    return null;
  }
}

export async function signInOwner(email: string, password: string): Promise<SignInResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "El ingreso no está disponible en este momento (falta conectar la base de datos)." };
  }

  try {
    const { data, error } = await withTimeout(
      supabase.auth.signInWithPassword({ email: email.trim(), password }),
      10000
    );

    if (error || !data.user) {
      return { ok: false, message: "Email o clave incorrectos." };
    }

    const slugs = await getOwnedSlugs(data.user.id);

    if (!slugs || slugs.length === 0) {
      await supabase.auth.signOut();
      return {
        ok: false,
        message: slugs === null
          ? "No pudimos verificar tu negocio. Probá de nuevo en un momento."
          : "Esta cuenta todavía no tiene un negocio asignado.",
      };
    }

    return { ok: true, slugs };
  } catch {
    return { ok: false, message: "No pudimos conectar con el servidor. Probá de nuevo en un momento." };
  }
}

export async function signOutOwner() {
  try {
    await withTimeout(supabase.auth.signOut(), 5000);
  } catch {
    // Aunque falle la red, la sesión local se borra igual.
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }
}

export const MIN_PASSWORD_LENGTH = 8;

export type ChangePasswordResult = { ok: true } | { ok: false; message: string };

const PASSWORD_ERRORS: Record<string, string> = {
  same_password: "La clave nueva tiene que ser distinta de la actual.",
  weak_password: "Esa clave es demasiado fácil de adivinar. Probá con una más larga o más variada.",
  reauthentication_needed: "Por seguridad, cerrá sesión, volvé a ingresar y probá de nuevo.",
  session_not_found: "Tu sesión venció. Cerrá sesión y volvé a ingresar.",
};

// Comprueba la clave actual volviendo a ingresar con el email de la sesión.
async function checkCurrentPassword(currentPassword: string): Promise<ChangePasswordResult> {
  const unchanged = "La clave no cambió; probá de nuevo en un momento.";

  try {
    const { data } = await withTimeout(supabase.auth.getSession(), 10000);
    const email = data.session?.user.email;
    if (!email) return { ok: false, message: PASSWORD_ERRORS.session_not_found };

    const { error } = await withTimeout(
      supabase.auth.signInWithPassword({ email, password: currentPassword }),
      10000
    );
    if (!error) return { ok: true };
    if (error.code === "invalid_credentials") return { ok: false, message: "La clave actual no es correcta." };
    if (error.code === "over_request_rate_limit") {
      return { ok: false, message: "Hubo demasiados intentos seguidos. Esperá unos minutos y probá de nuevo." };
    }
    return { ok: false, message: `No pudimos verificar tu clave actual. ${unchanged}` };
  } catch {
    return { ok: false, message: `El servidor no respondió y no pudimos verificar tu clave actual. ${unchanged}` };
  }
}

// Cambia la clave del dueño que tiene la sesión iniciada, solo si escribe bien la actual.
export async function changeOwnerPassword(currentPassword: string, password: string): Promise<ChangePasswordResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "No se puede cambiar la clave en este momento (falta conectar la base de datos)." };
  }

  const current = await checkCurrentPassword(currentPassword);
  if (!current.ok) return current;

  try {
    const { error } = await withTimeout(supabase.auth.updateUser({ password }), 10000);
    if (!error) return { ok: true };
    return {
      ok: false,
      message: PASSWORD_ERRORS[error.code ?? ""] ?? "No se pudo cambiar la clave. Probá de nuevo en un momento.",
    };
  } catch {
    return {
      ok: false,
      message: "El servidor no respondió y no sabemos si la clave cambió. Probá ingresar con la nueva antes de intentar otra vez.",
    };
  }
}
