import BusinessDashboard from "../../components/BusinessDashboard";

type BusinessDashboardPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function BusinessDashboardPage({ params }: BusinessDashboardPageProps) {
  const { slug } = await params;

  return <BusinessDashboard slug={slug} />;
}
