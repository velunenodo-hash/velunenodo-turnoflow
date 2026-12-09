"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { businessDbId } from "../../../lib/dbIds";
import { logWarning } from "../../../lib/log";
import { readPref, writePref } from "../../../lib/panelPrefs";
import { getServicesFromSupabase, getStaffFromSupabase, withTimeout } from "../../../lib/storage";
import { armadoVistoKey, leerProgreso } from "./armar/progreso";

// Asistente de armado (tarea 271): un negocio recién creado (sin servicios ni personal) va solo
// al asistente la primera vez que entra al panel. Si salió a mitad, un aviso le ofrece retomarlo.
export default function ArmadoAuto({ slug }: { slug: string }) {
  const router = useRouter();
  const [pendiente, setPendiente] = useState<number | null>(null);

  useEffect(() => {
    const progreso = leerProgreso(slug);
    if (progreso && !progreso.terminado) {
      queueMicrotask(() => setPendiente(progreso.paso));
      return;
    }
    if (progreso || readPref(armadoVistoKey(slug)) === "1") return;
    const businessId = businessDbId(slug);
    if (!businessId) return;
    let alive = true;
    void (async () => {
      try {
        const [services, staff] = await withTimeout(Promise.all([getServicesFromSupabase(businessId), getStaffFromSupabase(businessId)]));
        if (!alive || services.length > 0 || staff.length > 0) return;
        writePref(armadoVistoKey(slug), "1");
        router.replace(`/dashboard/${slug}/armar`);
      } catch (error) {
        // Sin base (modo ejemplo) no se manda a nadie al asistente.
        logWarning("No se pudo revisar si el negocio es nuevo", error);
      }
    })();
    return () => {
      alive = false;
    };
  }, [router, slug]);

  if (pendiente === null) return null;

  return (
    <div className="theme-dark panel-page px-4 pt-4 sm:px-6">
      <Link
        href={`/dashboard/${slug}/armar`}
        data-testid="armar-retomar"
        className="panel-card mx-auto flex max-w-5xl items-center justify-between gap-3 p-4 font-semibold transition hover:bg-[var(--tf-tile)]"
      >
        <span>Seguí armando tu negocio · paso {pendiente} de 5</span>
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
