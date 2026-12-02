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
      className="inline-flex items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-center font-semibold text-slate-300 transition hover:bg-white/10"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2 sm:hidden" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 4H6a2 2 0 00-2 2v12a2 2 0 002 2h3M16 8l4 4-4 4M20 12H9" />
      </svg>
      <span className="max-sm:sr-only">Cerrar sesión</span>
    </button>
  );
}
