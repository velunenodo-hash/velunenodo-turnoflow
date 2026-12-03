import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LandingPage, { landingMetadata } from "../../components/LandingPage";
import { getRubroLanding } from "../../../lib/landing";

type Props = { params: Promise<{ rubro: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { rubro } = await params;
  return landingMetadata(getRubroLanding(rubro));
}

export default async function Page({ params }: Props) {
  const { rubro } = await params;
  const page = getRubroLanding(rubro);
  if (!page) notFound();
  return <LandingPage page={page} />;
}
