"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, isSupabaseConfigured } from "../../../lib/supabase";
import { getOwnedSlugs, signOutOwner } from "../../../lib/auth";
import { PanelSkeleton } from "../../components/Loading";

// Protege el panel: sin sesión manda a /ingresar, y si la cuenta no es dueña de este negocio, lo avisa.
// (La protección de verdad de los datos la hace la base con RLS; esto es la parte visible.)
export default function AuthGate({ slug, children }: { slug: string; children: ReactNode }) {
  const router = useRouter();
  // Sin Supabase configurado (vista previa sin variables) el panel funciona en modo ejemplo, sin login.
  const [state, setState] = useState<"checking" | "ok" | "denied">(isSupabaseConfigured ? "checking" : "ok");

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      if (!data.session) {
        router.replace(`/ingresar?negocio=${slug}`);
        return;
      }

      setState("ok");

      // Si no se puede verificar (red caída), no bloqueamos: el panel muestra su propio aviso.
      const owned = await getOwnedSlugs(data.session.user.id);
      if (active && owned && !owned.includes(slug)) setState("denied");
    })();

    return () => {
      active = false;
    };
  }, [slug, router]);

  if (state === "checking") {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 sm:py-8">
        <PanelSkeleton label="Verificando sesión..." />
      </main>
    );
  }

  if (state === "denied") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-white">
        <div className="max-w-md rounded-2xl bg-slate-900 p-6 text-center">
          <h1 className="text-2xl font-bold">No tenés acceso a este negocio</h1>
          <p className="mt-3 text-slate-300">Tu cuenta no es la dueña de este panel.</p>
          <button
            type="button"
            onClick={async () => {
              await signOutOwner();
              router.replace(`/ingresar?negocio=${slug}`);
            }}
            className="mt-5 w-full rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950"
          >
            Ingresar con otra cuenta
          </button>
          <Link href="/" className="mt-3 block text-sm text-slate-400">Volver al inicio</Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
