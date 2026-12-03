import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LandingPage, { landingMetadata } from "../../components/LandingPage";
import { getZoneLanding } from "../../../lib/landing";

type Props = { params: Promise<{ barrio: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { barrio } = await params;
  return landingMetadata(getZoneLanding(barrio));
}

export default async function Page({ params }: Props) {
  const { barrio } = await params;
  const page = getZoneLanding(barrio);
  if (!page) notFound();
  return <LandingPage page={page} />;
}
