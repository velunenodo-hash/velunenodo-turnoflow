import { redirect } from "next/navigation";

// Atajo: el panel de cada negocio vive en /dashboard/<negocio>. Por defecto, Glow Esthetic.
export default function DashboardIndex() {
  redirect("/dashboard/glowesthetic");
}
