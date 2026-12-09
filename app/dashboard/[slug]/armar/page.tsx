import Asistente from "./Asistente";

export default async function ArmarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Igual que el panel: el link para compartir usa la dirección principal (no la de una vista previa).
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return <Asistente slug={slug} siteOrigin={productionHost ? `https://${productionHost}` : undefined} />;
}
