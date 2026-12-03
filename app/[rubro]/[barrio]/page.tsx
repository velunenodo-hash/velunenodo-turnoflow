import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LandingPage, { landingMetadata } from "../../components/LandingPage";
import { getComboLanding } from "../../../lib/landing";

type Props = { params: Promise<{ rubro: string; barrio: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { rubro, barrio } = await params;
  return landingMetadata(getComboLanding(rubro, barrio));
}

export default async function Page({ params }: Props) {
  const { rubro, barrio } = await params;
  const page = getComboLanding(rubro, barrio);
  if (!page) notFound();
  return <LandingPage page={page} />;
}
