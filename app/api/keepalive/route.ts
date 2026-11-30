import { supabase, isSupabaseConfigured } from "../../../lib/supabase";
import { withTimeout } from "../../../lib/storage";

// Mantiene despierto el proyecto gratis de Supabase (se pausa tras 7 días sin actividad).
// La llama una vez por día el cron de Vercel (ver vercel.json). Solo lee un negocio.
export const dynamic = "force-dynamic"; // siempre consulta la base: nunca una respuesta guardada

function fallo(reason: string) {
  return Response.json({ ok: false, reason }, { status: 503, headers: { "cache-control": "no-store" } });
}

export async function GET() {
  if (!isSupabaseConfigured) return fallo("Supabase no está configurado (faltan las variables de entorno).");

  try {
    const { error } = await withTimeout(Promise.resolve(supabase.from("businesses").select("slug").limit(1)));
    if (error) return fallo(`Supabase respondió con un error: ${error.message}`);
    return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return fallo(`No se pudo consultar Supabase: ${e instanceof Error ? e.message : "error desconocido"}`);
  }
}
