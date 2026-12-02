import type { Metadata } from "next";
import { connection } from "next/server";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { withTimeout } from "../../lib/storage";

// Chequeo de salud para uso interno: sin datos personales y fuera de los buscadores.
export const metadata: Metadata = {
  title: "Estado del sitio",
  robots: { index: false, follow: false },
};

async function checkSupabase(): Promise<{ ok: boolean; text: string }> {
  if (!isSupabaseConfigured) return { ok: false, text: "No configurado (faltan las variables de entorno)" };
  const started = Date.now();
  try {
    const { error } = await withTimeout(Promise.resolve(supabase.from("businesses").select("slug").limit(1)));
    const ms = Date.now() - started;
    if (error) return { ok: false, text: `Respondió con un error (${ms} ms)` };
    return { ok: true, text: `Responde (${ms} ms)` };
  } catch {
    return { ok: false, text: "No respondió a tiempo" };
  }
}

export default async function EstadoPage() {
  await connection(); // se mide en cada visita
  const db = await checkSupabase();
  const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "no disponible";
  const hora = new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date());

  return (
    <main className="ui-container py-12">
      <h1 className="text-2xl font-bold">Estado del sitio</h1>
      <dl data-testid="estado" className="mt-6 space-y-3">
        <div>
          <dt className="text-sm text-[var(--ui-muted)]">Versión</dt>
          <dd data-testid="estado-version">{version}</dd>
        </div>
        <div>
          <dt className="text-sm text-[var(--ui-muted)]">Base de datos (Supabase)</dt>
          <dd data-testid="estado-supabase">
            {db.ok ? "OK" : "Con problemas"}: {db.text}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-[var(--ui-muted)]">Hora (Buenos Aires)</dt>
          <dd data-testid="estado-hora">{hora}</dd>
        </div>
      </dl>
    </main>
  );
}
