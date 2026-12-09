import type { ReactNode } from "react";
import { pageTitle } from "../../../../lib/pageTitle";

export const generateMetadata = pageTitle("Armá tu negocio");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
