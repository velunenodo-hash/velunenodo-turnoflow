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
