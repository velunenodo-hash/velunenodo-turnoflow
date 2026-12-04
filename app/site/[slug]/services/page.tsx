import { getSiteBusiness } from "../../../../lib/siteBusiness";
import { buildWhatsAppLink } from "../../../../lib/whatsapp";
import Catalog from "./Catalog";

export default async function ServicesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = await getSiteBusiness(slug);
  // El número de un negocio de ejemplo es inventado: no se publica.
  const whatsapp =
    business && !business.example ? buildWhatsAppLink(business.whatsapp ?? "", `Hola ${business.name}, quiero consultar por sus servicios.`) : null;

  return <Catalog slug={slug} business={business} whatsapp={whatsapp} />;
}
