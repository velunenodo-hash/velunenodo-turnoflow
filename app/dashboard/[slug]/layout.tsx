import { notFound } from "next/navigation";
import { getBusinessBySlug } from "../../../data/businesses";
import AuthGate from "./AuthGate";

// Valida el negocio una sola vez para todas las pantallas del panel (/dashboard/<negocio>/...).
export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (!getBusinessBySlug(slug)) {
    notFound();
  }

  return <AuthGate slug={slug}>{children}</AuthGate>;
}
