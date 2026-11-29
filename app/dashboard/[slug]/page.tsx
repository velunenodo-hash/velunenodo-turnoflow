import { notFound, redirect } from "next/navigation";
import DemoDashboard from "../../components/DemoDashboard";
import { getBusinessBySlug } from "../../../data/businesses";

type BusinessDashboardPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function BusinessDashboardPage({ params }: BusinessDashboardPageProps) {
  const { slug } = await params;
  const business = getBusinessBySlug(slug);

  if (!business) {
    notFound();
  }

  // Glow Esthetic sigue usando el panel real conectado a Supabase.
  if (business.slug === "glowesthetic") {
    redirect("/dashboard");
  }

  return <DemoDashboard business={business} />;
}
