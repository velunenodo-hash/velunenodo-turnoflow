"use client";

import { useRouter } from "next/navigation";
import { isSupabaseConfigured } from "../../lib/supabase";
import { signOutOwner } from "../../lib/auth";

export default function SignOutButton() {
  const router = useRouter();

  // En modo ejemplo (sin Supabase) no hay sesión que cerrar.
  if (!isSupabaseConfigured) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await signOutOwner();
        router.push("/");
      }}
      className="rounded-xl border border-white/10 px-5 py-3 text-center font-semibold text-slate-300 transition hover:bg-white/10"
    >
      Cerrar sesión
    </button>
  );
}
