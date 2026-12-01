import BusinessDashboard from "../../components/BusinessDashboard";

type BusinessDashboardPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function BusinessDashboardPage({ params }: BusinessDashboardPageProps) {
  const { slug } = await params;

  // En Vercel, el link para compartir usa siempre la dirección principal (no la de una vista previa).
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return <BusinessDashboard slug={slug} siteOrigin={productionHost ? `https://${productionHost}` : undefined} />;
}
