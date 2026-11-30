import { redirect } from "next/navigation";

// Atajo: cada negocio tiene su panel en /dashboard/<negocio>; para llegar hay que ingresar.
export default function DashboardIndex() {
  redirect("/ingresar");
}
